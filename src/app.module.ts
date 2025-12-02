import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MongodbModule } from './database/mongodb.module';
import { AuthModule } from './auth/auth.module';
import { AiModule } from './ai/ai.module';
import { PlanModule } from './plan/plan.module';
import { GithubModule } from './github/github.module';
import { QueueModule } from './queue/queue.module';
import { WorkspaceModule } from './workspace/workspace.module';
import { ContextModule } from './context/context.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MongodbModule,
    AuthModule,
    AiModule,
    PlanModule,
    GithubModule,
    QueueModule,
    WorkspaceModule,
    ContextModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
