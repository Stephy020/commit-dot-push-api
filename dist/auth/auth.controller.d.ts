import { AuthService } from './auth.service';
import type { Response, Request } from 'express';
import { DbUser } from './types/auth.types';
export declare class AuthController {
    private authService;
    constructor(authService: AuthService);
    githubAuth(): Promise<void>;
    githubCallback(req: Request & {
        user: DbUser;
    }, res: Response): void;
    getProfile(req: Request & {
        user: {
            userId: string;
        };
    }): Promise<import("mongodb").WithId<DbUser> | null>;
    listRepos(req: Request & {
        user: {
            userId: string;
        };
    }): Promise<{
        id: number;
        name: string;
        full_name: string;
        private: boolean;
        html_url: string;
        default_branch: string;
    }[]>;
}
