import { Global, Module } from '@nestjs/common';
import { QueueService } from './queue.service';
import { AiModule } from '../ai/ai.module';
import { QueueController } from './queue.controller';

@Global()
@Module({
  imports: [AiModule],
  providers: [QueueService],
  controllers: [QueueController],
  exports: [QueueService],
})
export class QueueModule {}
