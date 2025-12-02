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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GithubController = void 0;
const common_1 = require("@nestjs/common");
const auth_guards_1 = require("../auth/guards/auth.guards");
const mongodb_service_1 = require("../database/mongodb.service");
const mongodb_1 = require("mongodb");
let GithubController = class GithubController {
    mongo;
    constructor(mongo) {
        this.mongo = mongo;
    }
    async dispatch(req, body) {
        const db = this.mongo.getDb();
        const users = db.collection('users');
        const user = await users.findOne({ _id: new mongodb_1.ObjectId(req.user.userId) });
        if (!user || !user.githubAccessToken) {
            return { ok: false, error: 'Missing GitHub token' };
        }
        const [owner, repo] = String(body.repo).split('/');
        const ref = body.ref || 'main';
        const url = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(body.workflow)}/dispatches`;
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${user.githubAccessToken}`,
                Accept: 'application/vnd.github+json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ ref, inputs: body.inputs || {} }),
        });
        if (!res.ok) {
            const text = await res.text();
            return { ok: false, status: res.status, error: text };
        }
        return { ok: true };
    }
    async prepare(req, body) {
        const db = this.mongo.getDb();
        const users = db.collection('users');
        const user = await users.findOne({ _id: new mongodb_1.ObjectId(req.user.userId) });
        if (!user || !user.githubAccessToken) {
            return { ok: false, error: 'Missing GitHub token' };
        }
        const perPage = Math.min(Math.max(Number(body.perPage) || 20, 1), 50);
        const reposRes = await fetch(`https://api.github.com/user/repos?per_page=${perPage}`, {
            headers: {
                Authorization: `Bearer ${user.githubAccessToken}`,
                Accept: 'application/vnd.github+json',
            },
        });
        if (!reposRes.ok) {
            return {
                ok: false,
                status: reposRes.status,
                error: await reposRes.text(),
            };
        }
        const repos = (await reposRes.json());
        const details = [];
        for (const r of repos) {
            const [owner, repo] = r.full_name.split('/');
            const wfUrl = `https://api.github.com/repos/${owner}/${repo}/actions/workflows`;
            const wfRes = await fetch(wfUrl, {
                headers: {
                    Authorization: `Bearer ${user.githubAccessToken}`,
                    Accept: 'application/vnd.github+json',
                },
            });
            let workflows = [];
            if (wfRes.ok) {
                const wjson = (await wfRes.json());
                workflows = wjson.workflows || [];
            }
            details.push({
                id: r.id,
                full_name: r.full_name,
                default_branch: r.default_branch,
                private: r.private,
                workflows,
            });
        }
        return { ok: true, repos: details };
    }
    async createPr(req, body) {
        const db = this.mongo.getDb();
        const users = db.collection('users');
        const user = await users.findOne({ _id: new mongodb_1.ObjectId(req.user.userId) });
        if (!user || !user.githubAccessToken) {
            return { ok: false, error: 'Missing GitHub token' };
        }
        const [owner, repo] = body.repo.split('/');
        const url = `https://api.github.com/repos/${owner}/${repo}/pulls`;
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${user.githubAccessToken}`,
                Accept: 'application/vnd.github+json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: body.title,
                head: body.head,
                base: body.base,
                body: body.body || '',
                maintainer_can_modify: true,
            }),
        });
        if (!res.ok) {
            const text = await res.text();
            return { ok: false, status: res.status, error: text };
        }
        return { ok: true, pr: (await res.json()) };
    }
};
exports.GithubController = GithubController;
__decorate([
    (0, common_1.Post)('dispatch'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], GithubController.prototype, "dispatch", null);
__decorate([
    (0, common_1.Post)('prepare'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], GithubController.prototype, "prepare", null);
__decorate([
    (0, common_1.Post)('pr'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], GithubController.prototype, "createPr", null);
exports.GithubController = GithubController = __decorate([
    (0, common_1.Controller)('github'),
    __metadata("design:paramtypes", [mongodb_service_1.MongodbService])
], GithubController);
//# sourceMappingURL=github.controller.js.map