import { MongodbService } from '../database/mongodb.service';
import { LlmService } from '../llm/llm.service';
import { ContextService } from '../context/context.service';
interface DebateAgentOutput {
    name: string;
    summary: string;
}
export declare class AiService {
    private mongo;
    private llm;
    private ctx;
    constructor(mongo: MongodbService, llm: LlmService, ctx: ContextService);
    runDebate(prompt: string): Promise<{
        agents: DebateAgentOutput[];
        critic_ready: boolean;
        execution_summary: string;
    }>;
    runAgenticFlow(prompt: string, projectId: string): Promise<{
        agents: DebateAgentOutput[];
        critic_ready: boolean;
        execution_summary: string;
        proposed_changes: Array<{
            path: string;
            content: string;
        }>;
    }>;
}
export {};
