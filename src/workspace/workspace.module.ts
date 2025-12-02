import { Module } from '@nestjs/common';
import { WorkspaceController } from './workspace.controller';
import { ContextModule } from '../context/context.module';

@Module({
  imports: [ContextModule],
  controllers: [WorkspaceController],
})
export class WorkspaceModule {}
