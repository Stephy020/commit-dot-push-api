import { ContextService } from './context.service';
export declare class ContextController {
    private ctx;
    constructor(ctx: ContextService);
    index(body: {
        projectId: string;
    }): Promise<{
        ok: boolean;
        filesCount: number;
    }>;
    retrieve(body: {
        projectId: string;
        prompt: string;
        topK?: number;
    }): Promise<{
        ok: boolean;
        chunks: {
            path: string;
            chunkIndex: number;
            content: string;
            score: number;
        }[];
    }>;
    addHistory(body: {
        projectId: string;
        type: string;
        message: string;
        links?: Array<{
            path: string;
            line?: number;
        }>;
        bundleId?: string;
    }): Promise<{
        ok: boolean;
    }>;
    history(projectId: string): Promise<{
        ok: boolean;
        items: {
            type: string;
            message: string;
            createdAt: Date;
        }[];
    }>;
    bundle(body: {
        projectId: string;
        title: string;
        changes?: Array<{
            path: string;
            content: string;
        }>;
        tests?: Array<{
            path: string;
            content: string;
        }>;
        planUpdate?: string;
    }): Promise<{
        ok: boolean;
        bundleId: import("bson").ObjectId;
    }>;
    remind(body: {
        projectId: string;
        n?: number;
    }): Promise<{
        ok: boolean;
        goal: string;
        architecture: string[];
        roadmap: string[];
        recent: {
            type: string;
            message: string;
            createdAt: Date;
        }[];
    }>;
}
