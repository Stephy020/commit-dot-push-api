"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const mongodb_service_1 = require("../database/mongodb.service");
const mongodb_1 = require("mongodb");
let AuthService = class AuthService {
    mongodb;
    jwtService;
    constructor(mongodb, jwtService) {
        this.mongodb = mongodb;
        this.jwtService = jwtService;
    }
    async validateGithubUser(data) {
        const { githubId, email, name, avatarUrl } = data;
        const db = this.mongodb.getDb();
        const usersCollection = db.collection('users');
        let user = await usersCollection.findOne({ githubId });
        if (!user) {
            const newDoc = {
                _id: new mongodb_1.ObjectId(),
                githubId,
                email,
                name,
                avatarUrl,
                githubAccessToken: data.accessToken,
                createdAt: new Date(),
                updatedAt: new Date(),
            };
            const result = await usersCollection.insertOne(newDoc);
            user = (await usersCollection.findOne({ _id: result.insertedId }));
        }
        else {
            await usersCollection.updateOne({ _id: user._id }, {
                $set: {
                    name,
                    avatarUrl,
                    email,
                    githubAccessToken: data.accessToken ?? user.githubAccessToken,
                    updatedAt: new Date(),
                },
            });
            user = (await usersCollection.findOne({ _id: user._id }));
        }
        return user;
    }
    login(user) {
        const payload = {
            sub: user._id.toString(),
            email: user.email,
            githubId: user.githubId,
        };
        return {
            access_token: this.jwtService.sign(payload),
            user: {
                id: user._id.toString(),
                email: user.email,
                name: user.name,
                avatarUrl: user.avatarUrl,
            },
        };
    }
    async validateUser(userId) {
        const db = this.mongodb.getDb();
        const usersCollection = db.collection('users');
        return usersCollection.findOne({ _id: new mongodb_1.ObjectId(userId) });
    }
    async listGithubRepos(userId) {
        const db = this.mongodb.getDb();
        const usersCollection = db.collection('users');
        const user = await usersCollection.findOne({ _id: new mongodb_1.ObjectId(userId) });
        if (!user || !user.githubAccessToken) {
            throw new Error('GitHub token not found for user');
        }
        const res = await fetch('https://api.github.com/user/repos?per_page=50', {
            headers: {
                Authorization: `Bearer ${user.githubAccessToken}`,
                Accept: 'application/vnd.github+json',
            },
        });
        if (!res.ok) {
            const text = await res.text();
            throw new Error(`GitHub API error: ${res.status} ${text}`);
        }
        const repos = (await res.json());
        return repos.map((r) => ({
            id: r.id,
            name: r.name,
            full_name: r.full_name,
            private: r.private,
            html_url: r.html_url,
            default_branch: r.default_branch,
        }));
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [mongodb_service_1.MongodbService,
        jwt_1.JwtService])
], AuthService);
//# sourceMappingURL=auth.service.js.map