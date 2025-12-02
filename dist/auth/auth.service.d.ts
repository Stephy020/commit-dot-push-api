import { JwtService } from '@nestjs/jwt';
import { MongodbService } from '../database/mongodb.service';
import { AuthResponse, DbUser } from './types/auth.types';
interface GithubUserData {
    githubId: string;
    email: string;
    name: string;
    avatarUrl?: string;
    accessToken: string;
}
export declare class AuthService {
    private mongodb;
    private jwtService;
    constructor(mongodb: MongodbService, jwtService: JwtService);
    validateGithubUser(data: GithubUserData): Promise<import("mongodb").WithId<DbUser>>;
    login(user: DbUser): AuthResponse;
    validateUser(userId: string): Promise<import("mongodb").WithId<DbUser> | null>;
    listGithubRepos(userId: string): Promise<{
        id: number;
        name: string;
        full_name: string;
        private: boolean;
        html_url: string;
        default_branch: string;
    }[]>;
}
export {};
