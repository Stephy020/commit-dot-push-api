import { MongodbService } from '../database/mongodb.service';
export declare class ContextService {
    private mongo;
    constructor(mongo: MongodbService);
    indexProject(projectId: string): Promise<{
        ok: boolean;
        filesCount: number;
    }>;
    retrieve(projectId: string, query: string, topK?: number): Promise<{
        ok: boolean;
        chunks: {
            path: string;
            chunkIndex: number;
            content: string;
            score: number;
        }[];
    }>;
    addHistory(entry: {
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
    getHistory(projectId: string, limit?: number): Promise<{
        ok: boolean;
        items: {
            type: string;
            message: string;
            createdAt: Date;
        }[];
    }>;
    createBundle(bundle: {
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
    remind(projectId: string, n?: number): Promise<{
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
