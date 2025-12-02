import { Controller, Get, Post, Body } from '@nestjs/common';
import { promises as fs } from 'fs';
import path from 'path';
import { AiService } from '../ai/ai.service';
import { QueueService } from '../queue/queue.service';

@Controller('plan')
export class PlanController {
  constructor(
    private ai: AiService,
    private queue: QueueService,
  ) {}
  private planPath = path.resolve(process.cwd(), '../../plan.md');

  @Get()
  async getPlan() {
    const content = await fs.readFile(this.planPath, 'utf8');
    return { content };
  }

  @Post()
  async updatePlan(@Body() body: { content: string }) {
    await fs.writeFile(this.planPath, body.content ?? '', 'utf8');
    return { ok: true };
  }

  @Post('debate')
  async debateFromPlan(): Promise<any> {
    const content = await fs.readFile(this.planPath, 'utf8');
    return this.ai.runDebate(content);
  }

  @Post('orchestrate')
  async orchestrate(@Body() body: { projectId?: string }): Promise<any> {
    const content = await fs.readFile(this.planPath, 'utf8');
    const debate = await this.ai.runDebate(content);
    const jobs: Array<{ name: string; id?: string | number }> = [];
    if (debate.critic_ready && body.projectId) {
      const job = await this.queue.enqueue('index_repo', {
        projectId: body.projectId,
      });
      jobs.push({ name: 'index_repo', id: job.id });
    }
    return { debate, jobs };
  }
}
