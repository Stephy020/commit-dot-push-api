import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { LlmService } from '../llm/llm.service';
import { ContextModule } from '../context/context.module';

@Module({
  imports: [ContextModule],
  providers: [AiService, LlmService],
  controllers: [AiController],
  exports: [AiService],
})
export class AiModule {}
