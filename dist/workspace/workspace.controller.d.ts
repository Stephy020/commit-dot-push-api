import { MongodbService } from '../database/mongodb.service';
import { ContextService } from '../context/context.service';
export declare class WorkspaceController {
    private mongo;
    private ctx;
    constructor(mongo: MongodbService, ctx: ContextService);
    private base;
    clone(req: {
        user: {
            userId: string;
        };
    }, body: {
        projectId: string;
        repoUrl: string;
    }): Promise<{
        path: string;
        ok: boolean;
        error?: string;
    }>;
    list(body: {
        projectId: string;
    }): Promise<{
        files: string[];
    }>;
    read(body: {
        projectId: string;
        file: string;
    }): Promise<{
        content: string;
    }>;
    write(body: {
        projectId: string;
        file: string;
        content: string;
    }): Promise<{
        ok: boolean;
    }>;
    commitPush(req: {
        user: {
            userId: string;
        };
    }, body: {
        projectId: string;
        branch: string;
        message: string;
        changes?: Array<{
            path: string;
            content: string;
        }>;
    }): Promise<{
        ok: boolean;
        error: string | undefined;
    } | {
        ok: boolean;
        error?: undefined;
    }>;
    branchPr(req: {
        user: {
            userId: string;
        };
    }, body: {
        projectId: string;
        repoFullName: string;
        base: string;
        branch: string;
        title: string;
        message: string;
        changes?: Array<{
            path: string;
            content: string;
        }>;
    }): Promise<{
        ok: boolean;
        error: string | undefined;
    } | {
        ok: boolean;
        error?: undefined;
    } | {
        ok: boolean;
        status: number;
        error: string;
        pr?: undefined;
    } | {
        ok: boolean;
        pr: unknown;
        status?: undefined;
        error?: undefined;
    }>;
    execute(req: {
        user: {
            userId: string;
        };
    }, body: {
        projectId: string;
        repoFullName: string;
        base: string;
        branch: string;
        title: string;
        message: string;
        changes: Array<{
            path: string;
            content: string;
        }>;
    }): Promise<{
        ok: boolean;
        error: string | undefined;
    } | {
        ok: boolean;
        error?: undefined;
    } | {
        ok: boolean;
        status: number;
        error: string;
        pr?: undefined;
    } | {
        ok: boolean;
        pr: unknown;
        status?: undefined;
        error?: undefined;
    }>;
}
