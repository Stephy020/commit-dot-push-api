import { Controller, Post, Body } from '@nestjs/common';
import { AiService } from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private ai: AiService) {}

  @Post('debate')
  async debate(@Body() body: { prompt: string }): Promise<any> {
    const res = await this.ai.runDebate(body?.prompt || '');
    return res;
  }

  @Post('agentic')
  async agentic(
    @Body() body: { prompt: string; projectId: string },
  ): Promise<any> {
    const res = await this.ai.runAgenticFlow(
      body?.prompt || '',
      body?.projectId || 'commit-push',
    );
    return res;
  }
}
