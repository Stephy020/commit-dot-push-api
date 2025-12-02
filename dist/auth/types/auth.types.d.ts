export interface JwtPayload {
    sub: string;
    email: string;
    githubId?: string;
}
export interface AuthResponse {
    access_token: string;
    user: {
        id: string;
        email: string;
        name: string;
        avatarUrl?: string;
    };
}
export interface DbUser {
    _id: ObjectId;
    githubId: string;
    email: string;
    name: string;
    avatarUrl?: string;
    githubAccessToken?: string;
    createdAt: Date;
    updatedAt: Date;
}
import { ObjectId } from 'mongodb';
