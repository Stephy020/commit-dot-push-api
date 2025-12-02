import { Module } from '@nestjs/common';
import { PlanController } from './plan.controller';
import { AiModule } from '../ai/ai.module';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [AiModule, QueueModule],
  controllers: [PlanController],
})
export class PlanModule {}
