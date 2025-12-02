import { QueueService } from './queue.service';
export declare class QueueController {
    private queue;
    constructor(queue: QueueService);
    indexRepo(body: {
        projectId: string;
    }): Promise<{
        ok: boolean;
        jobId: string | undefined;
    }>;
    generateDiff(body: {
        projectId: string;
        changes: Array<{
            path: string;
            content: string;
        }>;
    }): Promise<{
        ok: boolean;
        jobId: string | undefined;
    }>;
    applyChanges(body: {
        projectId: string;
        changes: Array<{
            path: string;
            content: string;
        }>;
    }): Promise<{
        ok: boolean;
        jobId: string | undefined;
    }>;
}
