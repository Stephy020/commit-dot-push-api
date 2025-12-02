import { MongodbService } from '../database/mongodb.service';
export declare class GithubController {
    private mongo;
    constructor(mongo: MongodbService);
    dispatch(req: {
        user: {
            userId: string;
        };
    }, body: {
        repo: string;
        workflow: string;
        ref?: string;
        inputs?: Record<string, any>;
    }): Promise<{
        ok: boolean;
        error: string;
        status?: undefined;
    } | {
        ok: boolean;
        status: number;
        error: string;
    } | {
        ok: boolean;
        error?: undefined;
        status?: undefined;
    }>;
    prepare(req: {
        user: {
            userId: string;
        };
    }, body: {
        perPage?: number;
    }): Promise<{
        ok: boolean;
        error: string;
        status?: undefined;
        repos?: undefined;
    } | {
        ok: boolean;
        status: number;
        error: string;
        repos?: undefined;
    } | {
        ok: boolean;
        repos: {
            id: number;
            full_name: string;
            default_branch: string;
            private: boolean;
            workflows: Array<{
                id: number;
                name: string;
                path: string;
            }>;
        }[];
        error?: undefined;
        status?: undefined;
    }>;
    createPr(req: {
        user: {
            userId: string;
        };
    }, body: {
        repo: string;
        base: string;
        head: string;
        title: string;
        body?: string;
    }): Promise<{
        ok: boolean;
        error: string;
        status?: undefined;
        pr?: undefined;
    } | {
        ok: boolean;
        status: number;
        error: string;
        pr?: undefined;
    } | {
        ok: boolean;
        pr: unknown;
        error?: undefined;
        status?: undefined;
    }>;
}
