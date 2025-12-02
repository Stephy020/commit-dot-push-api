import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker, Job } from 'bullmq';
import { AiService } from '../ai/ai.service';
import IORedis from 'ioredis';
import { promises as fs } from 'fs';
import path from 'path';
import { MongodbService } from '../database/mongodb.service';

type JobName =
  | 'debate_round'
  | 'index_repo'
  | 'index_vectors'
  | 'generate_diff'
  | 'apply_changes'
  | 'trigger_deployment'
  | 'pull_latest_from_github';

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private conn: IORedis;
  private queues: Map<JobName, Queue> = new Map();
  private workers: Worker[] = [];

  constructor(
    private ai: AiService,
    private mongo: MongodbService,
  ) {}

  onModuleInit() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    this.conn = new IORedis(url, { maxRetriesPerRequest: null });
    const names: JobName[] = [
      'debate_round',
      'index_repo',
      'index_vectors',
      'generate_diff',
      'apply_changes',
      'trigger_deployment',
      'pull_latest_from_github',
    ];
    for (const n of names) {
      const q = new Queue(n, { connection: this.conn });
      this.queues.set(n, q);
      const w = new Worker(
        n,
        async (job: Job) => {
          if (job.name === 'debate_round') {
            const payload = job.data as unknown as { prompt?: string };
            const prompt = String(payload?.prompt || '');
            const res = await this.ai.runDebate(prompt);
            return res;
          } else if (job.name === 'index_repo') {
            const payload = job.data as unknown as { projectId: string };
            const root = path.resolve(
              process.cwd(),
              '../../workspaces',
              payload.projectId,
              'repo',
            );
            const files: string[] = [];
            const walk = async (dir: string) => {
              const entries = await fs.readdir(dir, { withFileTypes: true });
              for (const e of entries) {
                if (e.name === '.git' || e.name === 'node_modules') continue;
                const full = path.join(dir, e.name);
                const rel = path.relative(root, full).replace(/\\/g, '/');
                if (e.isDirectory()) await walk(full);
                else files.push(rel);
              }
            };
            await walk(root);
            const db = this.mongo.getDb();
            await db.collection('indexes').updateOne(
              { projectId: payload.projectId },
              {
                $set: {
                  projectId: payload.projectId,
                  files,
                  updatedAt: new Date(),
                },
              },
              { upsert: true },
            );
            return { ok: true, files };
          } else if (job.name === 'index_vectors') {
            const payload = job.data as unknown as { projectId: string };
            const db = this.mongo.getDb();
            const vectors = db.collection('vectors');
            const root = path.resolve(
              process.cwd(),
              '../../workspaces',
              payload.projectId,
              'repo',
            );
            const files: string[] = [];
            const walk = async (dir: string) => {
              const entries = await fs.readdir(dir, { withFileTypes: true });
              for (const e of entries) {
                if (e.name === '.git' || e.name === 'node_modules') continue;
                const full = path.join(dir, e.name);
                const rel = path.relative(root, full).replace(/\\/g, '/');
                if (e.isDirectory()) await walk(full);
                else files.push(rel);
              }
            };
            try {
              await walk(root);
            } catch {
              void 0;
            }
            const tokenize = (text: string) =>
              text
                .toLowerCase()
                .replace(/[^a-z0-9\s]/g, ' ')
                .split(/\s+/)
                .filter(Boolean);
            const addDoc = async (p: string, content: string) => {
              const chunkSize = 800;
              for (let i = 0; i < content.length; i += chunkSize) {
                const chunk = content.slice(i, i + chunkSize);
                const tokens = tokenize(chunk);
                await vectors.insertOne({
                  projectId: payload.projectId,
                  path: p,
                  chunkIndex: Math.floor(i / chunkSize),
                  content: chunk,
                  tokens,
                  createdAt: new Date(),
                });
              }
            };
            for (const f of files) {
              const fp = path.join(root, f);
              try {
                const c = await fs.readFile(fp, 'utf8');
                await addDoc(f, c);
              } catch {
                void 0;
              }
            }
            const planPath = path.resolve(process.cwd(), '../../plan.md');
            try {
              const plan = await fs.readFile(planPath, 'utf8');
              await addDoc('plan.md', plan);
            } catch {
              void 0;
            }
            return { ok: true, filesCount: files.length };
          } else if (job.name === 'generate_diff') {
            const payload = job.data as unknown as {
              projectId: string;
              changes: Array<{ path: string; content: string }>;
            };
            const root = path.resolve(
              process.cwd(),
              '../../workspaces',
              payload.projectId,
              'repo',
            );
            const diffs: Array<{ path: string; diff: string }> = [];
            const diffText = (oldStr: string, newStr: string) => {
              const o = oldStr.split('\n');
              const n = newStr.split('\n');
              const max = Math.max(o.length, n.length);
              const lines: string[] = [];
              for (let i = 0; i < max; i++) {
                const ol = o[i];
                const nl = n[i];
                if (ol === nl) lines.push(` ${ol ?? ''}`);
                else {
                  if (ol !== undefined) lines.push(`-${ol}`);
                  if (nl !== undefined) lines.push(`+${nl}`);
                }
              }
              return lines.join('\n');
            };
            for (const ch of payload.changes) {
              const safe = ch.path.replace(/\\/g, '/').replace(/^\/+/, '');
              const fp = path.join(root, safe);
              let before = '';
              try {
                before = await fs.readFile(fp, 'utf8');
              } catch {
                before = '';
              }
              const after = ch.content ?? '';
              diffs.push({ path: safe, diff: diffText(before, after) });
            }
            return { ok: true, diffs };
          } else if (job.name === 'apply_changes') {
            const payload = job.data as unknown as {
              projectId: string;
              changes: Array<{ path: string; content: string }>;
            };
            const root = path.resolve(
              process.cwd(),
              '../../workspaces',
              payload.projectId,
              'repo',
            );
            for (const ch of payload.changes) {
              const safe = ch.path.replace(/\\/g, '/').replace(/^\/+/, '');
              const fp = path.join(root, safe);
              await fs.mkdir(path.dirname(fp), { recursive: true });
              await fs.writeFile(fp, ch.content ?? '', 'utf8');
            }
            return { ok: true, count: payload.changes.length };
          }
          return { ok: true, job: job.name };
        },
        { connection: this.conn },
      );
      this.workers.push(w);
    }
  }

  onModuleDestroy() {
    for (const w of this.workers) void w.close();
    for (const q of this.queues.values()) void q.close();
    if (this.conn) void this.conn.quit();
  }

  enqueue(name: JobName, data: any) {
    const q = this.queues.get(name);
    if (!q) throw new Error(`Queue ${name} not found`);
    return q.add(name, data);
  }
}
