import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { promises as fs } from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { MongodbService } from '../database/mongodb.service';
import { ContextService } from '../context/context.service';
import { ObjectId } from 'mongodb';

@Controller('workspace')
export class WorkspaceController {
  constructor(
    private mongo: MongodbService,
    private ctx: ContextService,
  ) {}
  private base = path.resolve(process.cwd(), '../../workspaces');

  @Post('clone')
  @UseGuards(JwtAuthGuard)
  async clone(
    @Req() req: { user: { userId: string } },
    @Body() body: { projectId: string; repoUrl: string },
  ) {
    const projDir = path.join(this.base, body.projectId, 'repo');
    await fs.mkdir(projDir, { recursive: true });
    const result = await new Promise<{ ok: boolean; error?: string }>(
      (resolve) => {
        const child = spawn('git', ['clone', body.repoUrl, projDir], {
          shell: true,
        });
        child.on('error', (err) => resolve({ ok: false, error: String(err) }));
        child.on('exit', (code) =>
          resolve(
            code === 0 ? { ok: true } : { ok: false, error: `exit ${code}` },
          ),
        );
      },
    );
    return { ...result, path: projDir };
  }

  @Post('list')
  @UseGuards(JwtAuthGuard)
  async list(@Body() body: { projectId: string }) {
    const root = path.join(this.base, body.projectId, 'repo');
    const out: string[] = [];
    const walk = async (dir: string) => {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const e of entries) {
        if (e.name === '.git' || e.name === 'node_modules') continue;
        const full = path.join(dir, e.name);
        const rel = path.relative(root, full).replace(/\\/g, '/');
        if (e.isDirectory()) await walk(full);
        else out.push(rel);
      }
    };
    await walk(root);
    return { files: out };
  }

  @Post('read')
  @UseGuards(JwtAuthGuard)
  async read(@Body() body: { projectId: string; file: string }) {
    const root = path.join(this.base, body.projectId, 'repo');
    const safe = body.file.replace(/\\/g, '/').replace(/^\/+/, '');
    const fp = path.join(root, safe);
    const content = await fs.readFile(fp, 'utf8');
    return { content };
  }

  @Post('write')
  @UseGuards(JwtAuthGuard)
  async write(
    @Body() body: { projectId: string; file: string; content: string },
  ) {
    const root = path.join(this.base, body.projectId, 'repo');
    const safe = body.file.replace(/\\/g, '/').replace(/^\/+/, '');
    const fp = path.join(root, safe);
    await fs.mkdir(path.dirname(fp), { recursive: true });
    await fs.writeFile(fp, body.content ?? '', 'utf8');
    return { ok: true };
  }

  @Post('commit-push')
  @UseGuards(JwtAuthGuard)
  async commitPush(
    @Req() req: { user: { userId: string } },
    @Body()
    body: {
      projectId: string;
      branch: string;
      message: string;
      changes?: Array<{ path: string; content: string }>;
    },
  ) {
    const repoDir = path.join(this.base, body.projectId, 'repo');
    const run = (cmd: string, args: string[]) =>
      new Promise<{ code: number; stderr?: string }>((resolve) => {
        const child = spawn(cmd, args, { cwd: repoDir, shell: true });
        let err = '';
        child.stderr?.on('data', (d) => (err += String(d)));
        child.on('exit', (code) => resolve({ code: code ?? 0, stderr: err }));
        child.on('error', (e) => resolve({ code: 1, stderr: String(e) }));
      });

    if (body.changes && body.changes.length > 0) {
      for (const ch of body.changes) {
        const safe = ch.path.replace(/\\/g, '/').replace(/^\/+/, '');
        const filePath = path.join(repoDir, safe);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, ch.content ?? '', 'utf8');
      }
    }

    const checkout = await run('git', ['checkout', '-B', body.branch]);
    if (checkout.code !== 0) return { ok: false, error: checkout.stderr };
    const add = await run('git', ['add', '.']);
    if (add.code !== 0) return { ok: false, error: add.stderr };
    const commit = await run('git', [
      'commit',
      '-m',
      body.message,
      '--allow-empty',
    ]);
    if (commit.code !== 0) return { ok: false, error: commit.stderr };
    const push = await run('git', [
      'push',
      '--set-upstream',
      'origin',
      body.branch,
    ]);
    if (push.code !== 0) return { ok: false, error: push.stderr };

    return { ok: true };
  }

  @Post('branch-pr')
  @UseGuards(JwtAuthGuard)
  async branchPr(
    @Req() req: { user: { userId: string } },
    @Body()
    body: {
      projectId: string;
      repoFullName: string;
      base: string;
      branch: string;
      title: string;
      message: string;
      changes?: Array<{ path: string; content: string }>;
    },
  ) {
    const pushed = await this.commitPush(req, {
      projectId: body.projectId,
      branch: body.branch,
      message: body.message,
      changes: body.changes || [],
    });
    const pushedRes = pushed as { ok?: boolean };
    if (pushedRes.ok !== true) return pushed;

    const db = this.mongo.getDb();
    const users = db.collection('users');
    const user = await users.findOne({ _id: new ObjectId(req.user.userId) });
    if (!user || !user.githubAccessToken)
      return { ok: false, error: 'Missing GitHub token' };

    const [owner, repo] = String(body.repoFullName).split('/');
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${user.githubAccessToken}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: body.title,
        head: body.branch,
        base: body.base,
        body: body.message,
      }),
    });
    if (!res.ok)
      return { ok: false, status: res.status, error: await res.text() };
    return { ok: true, pr: (await res.json()) as unknown };
  }

  @Post('execute')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Req() req: { user: { userId: string } },
    @Body()
    body: {
      projectId: string;
      repoFullName: string;
      base: string;
      branch: string;
      title: string;
      message: string;
      changes: Array<{ path: string; content: string }>;
    },
  ) {
    const pushRes = await this.commitPush(req, {
      projectId: body.projectId,
      branch: body.branch,
      message: body.message,
      changes: body.changes || [],
    });
    const okPush = (pushRes as { ok?: boolean }).ok === true;
    if (!okPush) return pushRes;

    const db = this.mongo.getDb();
    const users = db.collection('users');
    const user = await users.findOne({ _id: new ObjectId(req.user.userId) });
    if (!user || !user.githubAccessToken)
      return { ok: false, error: 'Missing GitHub token' };

    const [owner, repo] = String(body.repoFullName).split('/');
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${user.githubAccessToken}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: body.title,
        head: body.branch,
        base: body.base,
        body: body.message,
      }),
    });
    if (!res.ok)
      return { ok: false, status: res.status, error: await res.text() };
    const pr = (await res.json()) as unknown;

    const bundle = await this.ctx.createBundle({
      projectId: body.projectId,
      title: body.title,
      changes: body.changes,
      planUpdate: undefined,
      tests: undefined,
    });
    const idUnknown = (bundle as { bundleId?: unknown }).bundleId;
    let bundleId = '';
    if (idUnknown instanceof ObjectId) bundleId = idUnknown.toHexString();
    else if (typeof idUnknown === 'string') bundleId = idUnknown;
    else if (typeof idUnknown === 'number') bundleId = String(idUnknown);

    await this.ctx.addHistory({
      projectId: body.projectId,
      type: 'change_bundle',
      message: body.message,
      links: [{ path: 'plan.md' }],
      bundleId,
    });

    return { ok: true, pr };
  }
}
