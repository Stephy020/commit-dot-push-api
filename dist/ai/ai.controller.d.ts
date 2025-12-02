import { AiService } from './ai.service';
export declare class AiController {
    private ai;
    constructor(ai: AiService);
    debate(body: {
        prompt: string;
    }): Promise<any>;
    agentic(body: {
        prompt: string;
        projectId: string;
    }): Promise<any>;
}
