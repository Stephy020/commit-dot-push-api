import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { ContextService } from './context.service';

@Controller('context')
export class ContextController {
  constructor(private ctx: ContextService) {}

  @Post('index')
  @UseGuards(JwtAuthGuard)
  async index(@Body() body: { projectId: string }) {
    return this.ctx.indexProject(body.projectId);
  }

  @Post('retrieve')
  @UseGuards(JwtAuthGuard)
  async retrieve(
    @Body() body: { projectId: string; prompt: string; topK?: number },
  ) {
    return this.ctx.retrieve(body.projectId, body.prompt, body.topK ?? 8);
  }

  @Post('history/add')
  @UseGuards(JwtAuthGuard)
  async addHistory(
    @Body()
    body: {
      projectId: string;
      type: string;
      message: string;
      links?: Array<{ path: string; line?: number }>;
      bundleId?: string;
    },
  ) {
    return this.ctx.addHistory(body);
  }

  @Get('history/:projectId')
  @UseGuards(JwtAuthGuard)
  async history(@Param('projectId') projectId: string) {
    return this.ctx.getHistory(projectId);
  }

  @Post('bundle')
  @UseGuards(JwtAuthGuard)
  async bundle(
    @Body()
    body: {
      projectId: string;
      title: string;
      changes?: Array<{ path: string; content: string }>;
      tests?: Array<{ path: string; content: string }>;
      planUpdate?: string;
    },
  ) {
    return this.ctx.createBundle(body);
  }

  @Post('remind')
  @UseGuards(JwtAuthGuard)
  async remind(@Body() body: { projectId: string; n?: number }) {
    return this.ctx.remind(body.projectId, body.n ?? 10);
  }
}
