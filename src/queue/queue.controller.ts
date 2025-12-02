import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { QueueService } from './queue.service';

@Controller('queue')
export class QueueController {
  constructor(private queue: QueueService) {}

  @Post('index_repo')
  @UseGuards(JwtAuthGuard)
  async indexRepo(@Body() body: { projectId: string }) {
    const job = await this.queue.enqueue('index_repo', {
      projectId: body.projectId,
    });
    return { ok: true, jobId: job.id };
  }

  @Post('generate_diff')
  @UseGuards(JwtAuthGuard)
  async generateDiff(
    @Body()
    body: {
      projectId: string;
      changes: Array<{ path: string; content: string }>;
    },
  ) {
    const job = await this.queue.enqueue('generate_diff', body);
    return { ok: true, jobId: job.id };
  }

  @Post('apply_changes')
  @UseGuards(JwtAuthGuard)
  async applyChanges(
    @Body()
    body: {
      projectId: string;
      changes: Array<{ path: string; content: string }>;
    },
  ) {
    const job = await this.queue.enqueue('apply_changes', body);
    return { ok: true, jobId: job.id };
  }
}
