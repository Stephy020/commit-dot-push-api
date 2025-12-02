import { Injectable } from '@nestjs/common';
import { MongodbService } from '../database/mongodb.service';
import { promises as fs } from 'fs';
import path from 'path';

function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

@Injectable()
export class ContextService {
  constructor(private mongo: MongodbService) {}

  async indexProject(projectId: string) {
    const db = this.mongo.getDb();
    const vectors = db.collection('vectors');
    const root = path.resolve(
      process.cwd(),
      '../../workspaces',
      projectId,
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

    const planPath = path.resolve(process.cwd(), '../../plan.md');
    const addDoc = async (p: string, content: string) => {
      const chunkSize = 800;
      for (let i = 0; i < content.length; i += chunkSize) {
        const chunk = content.slice(i, i + chunkSize);
        const tokens = tokenize(chunk);
        await vectors.insertOne({
          projectId,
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
    try {
      const plan = await fs.readFile(planPath, 'utf8');
      await addDoc('plan.md', plan);
    } catch {
      void 0;
    }
    return { ok: true, filesCount: files.length };
  }

  async retrieve(projectId: string, query: string, topK = 8) {
    const db = this.mongo.getDb();
    const vectors = db.collection('vectors');
    type VectorDoc = {
      path: string;
      chunkIndex: number;
      content: string;
      tokens: string[];
    };
    const docs = (await vectors.find({ projectId }).toArray()) as VectorDoc[];
    const q = tokenize(query);
    const scores = docs.map((d) => {
      const set = new Set<string>(d.tokens || []);
      let score = 0;
      for (const t of q) if (set.has(t)) score += 1;
      return { doc: d, score };
    });
    scores.sort((a, b) => b.score - a.score);
    return {
      ok: true,
      chunks: scores.slice(0, topK).map((s) => ({
        path: s.doc.path,
        chunkIndex: s.doc.chunkIndex,
        content: s.doc.content,
        score: s.score,
      })),
    };
  }

  async addHistory(entry: {
    projectId: string;
    type: string;
    message: string;
    links?: Array<{ path: string; line?: number }>;
    bundleId?: string;
  }) {
    const db = this.mongo.getDb();
    await db
      .collection('history')
      .insertOne({ ...entry, createdAt: new Date() });
    return { ok: true };
  }

  async getHistory(projectId: string, limit = 50) {
    const db = this.mongo.getDb();
    const items = (await db
      .collection('history')
      .find({ projectId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray()) as Array<{ type: string; message: string; createdAt: Date }>;
    return { ok: true, items };
  }

  async createBundle(bundle: {
    projectId: string;
    title: string;
    changes?: Array<{ path: string; content: string }>;
    tests?: Array<{ path: string; content: string }>;
    planUpdate?: string;
  }) {
    const db = this.mongo.getDb();
    const res = await db
      .collection('bundles')
      .insertOne({ ...bundle, createdAt: new Date() });
    return { ok: true, bundleId: res.insertedId };
  }

  async remind(projectId: string, n = 10) {
    const db = this.mongo.getDb();
    const planPath = path.resolve(process.cwd(), '../../plan.md');
    let plan = '';
    try {
      plan = await fs.readFile(planPath, 'utf8');
    } catch {
      void 0;
    }
    const items = (await db
      .collection('history')
      .find({ projectId })
      .sort({ createdAt: -1 })
      .limit(n)
      .toArray()) as Array<{ type: string; message: string; createdAt: Date }>;
    const goalLine =
      plan.split('\n').find((l) => /^#\s+/.test(l)) || 'Project Plan';
    const headings = plan
      .split('\n')
      .filter((l) => /^##\s+/.test(l))
      .slice(0, 5);
    return {
      ok: true,
      goal: goalLine.replace(/^#+\s+/, ''),
      architecture: headings.map((h) => h.replace(/^#+\s+/, '')),
      roadmap: headings,
      recent: items.map((i) => ({
        type: i.type,
        message: i.message,
        createdAt: i.createdAt,
      })),
    };
  }
}
