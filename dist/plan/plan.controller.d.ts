import { AiService } from '../ai/ai.service';
import { QueueService } from '../queue/queue.service';
export declare class PlanController {
    private ai;
    private queue;
    constructor(ai: AiService, queue: QueueService);
    private planPath;
    getPlan(): Promise<{
        content: string;
    }>;
    updatePlan(body: {
        content: string;
    }): Promise<{
        ok: boolean;
    }>;
    debateFromPlan(): Promise<any>;
    orchestrate(body: {
        projectId?: string;
    }): Promise<any>;
}
