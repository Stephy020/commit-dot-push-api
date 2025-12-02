import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Job } from 'bullmq';
import { AiService } from '../ai/ai.service';
import { MongodbService } from '../database/mongodb.service';
type JobName = 'debate_round' | 'index_repo' | 'index_vectors' | 'generate_diff' | 'apply_changes' | 'trigger_deployment' | 'pull_latest_from_github';
export declare class QueueService implements OnModuleInit, OnModuleDestroy {
    private ai;
    private mongo;
    private conn;
    private queues;
    private workers;
    constructor(ai: AiService, mongo: MongodbService);
    onModuleInit(): void;
    onModuleDestroy(): void;
    enqueue(name: JobName, data: any): Promise<Job<any, any, string>>;
}
export {};
