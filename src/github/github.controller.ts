import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { MongodbService } from '../database/mongodb.service';
import { ObjectId } from 'mongodb';

@Controller('github')
export class GithubController {
  constructor(private mongo: MongodbService) {}

  @Post('dispatch')
  @UseGuards(JwtAuthGuard)
  async dispatch(
    @Req() req: { user: { userId: string } },
    @Body()
    body: {
      repo: string;
      workflow: string;
      ref?: string;
      inputs?: Record<string, any>;
    },
  ) {
    const db = this.mongo.getDb();
    const users = db.collection('users');
    const user = await users.findOne({ _id: new ObjectId(req.user.userId) });
    if (!user || !user.githubAccessToken) {
      return { ok: false, error: 'Missing GitHub token' };
    }

    const [owner, repo] = String(body.repo).split('/');
    const ref = body.ref || 'main';
    const url = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(body.workflow)}/dispatches`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${user.githubAccessToken}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref, inputs: body.inputs || {} }),
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, status: res.status, error: text };
    }
    return { ok: true };
  }

  @Post('prepare')
  @UseGuards(JwtAuthGuard)
  async prepare(
    @Req() req: { user: { userId: string } },
    @Body() body: { perPage?: number },
  ) {
    const db = this.mongo.getDb();
    const users = db.collection('users');
    const user = await users.findOne({ _id: new ObjectId(req.user.userId) });
    if (!user || !user.githubAccessToken) {
      return { ok: false, error: 'Missing GitHub token' };
    }

    const perPage = Math.min(Math.max(Number(body.perPage) || 20, 1), 50);
    const reposRes = await fetch(
      `https://api.github.com/user/repos?per_page=${perPage}`,
      {
        headers: {
          Authorization: `Bearer ${user.githubAccessToken}`,
          Accept: 'application/vnd.github+json',
        },
      },
    );
    if (!reposRes.ok) {
      return {
        ok: false,
        status: reposRes.status,
        error: await reposRes.text(),
      };
    }
    const repos = (await reposRes.json()) as Array<{
      id: number;
      full_name: string;
      default_branch: string;
      private: boolean;
    }>;

    const details: Array<{
      id: number;
      full_name: string;
      default_branch: string;
      private: boolean;
      workflows: Array<{ id: number; name: string; path: string }>;
    }> = [];

    for (const r of repos) {
      const [owner, repo] = r.full_name.split('/');
      const wfUrl = `https://api.github.com/repos/${owner}/${repo}/actions/workflows`;
      const wfRes = await fetch(wfUrl, {
        headers: {
          Authorization: `Bearer ${user.githubAccessToken}`,
          Accept: 'application/vnd.github+json',
        },
      });
      let workflows: Array<{ id: number; name: string; path: string }> = [];
      if (wfRes.ok) {
        const wjson = (await wfRes.json()) as {
          workflows?: Array<{ id: number; name: string; path: string }>;
        };
        workflows = wjson.workflows || [];
      }
      details.push({
        id: r.id,
        full_name: r.full_name,
        default_branch: r.default_branch,
        private: r.private,
        workflows,
      });
    }

    return { ok: true, repos: details };
  }

  @Post('pr')
  @UseGuards(JwtAuthGuard)
  async createPr(
    @Req() req: { user: { userId: string } },
    @Body()
    body: {
      repo: string;
      base: string;
      head: string;
      title: string;
      body?: string;
    },
  ) {
    const db = this.mongo.getDb();
    const users = db.collection('users');
    const user = await users.findOne({ _id: new ObjectId(req.user.userId) });
    if (!user || !user.githubAccessToken) {
      return { ok: false, error: 'Missing GitHub token' };
    }

    const [owner, repo] = body.repo.split('/');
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
        head: body.head,
        base: body.base,
        body: body.body || '',
        maintainer_can_modify: true,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, status: res.status, error: text };
    }
    return { ok: true, pr: (await res.json()) as unknown };
  }
}
