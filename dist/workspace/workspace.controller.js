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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkspaceController = void 0;
const common_1 = require("@nestjs/common");
const auth_guards_1 = require("../auth/guards/auth.guards");
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
const child_process_1 = require("child_process");
const mongodb_service_1 = require("../database/mongodb.service");
const context_service_1 = require("../context/context.service");
const mongodb_1 = require("mongodb");
let WorkspaceController = class WorkspaceController {
    mongo;
    ctx;
    constructor(mongo, ctx) {
        this.mongo = mongo;
        this.ctx = ctx;
    }
    base = path_1.default.resolve(process.cwd(), '../../workspaces');
    async clone(req, body) {
        const projDir = path_1.default.join(this.base, body.projectId, 'repo');
        await fs_1.promises.mkdir(projDir, { recursive: true });
        const result = await new Promise((resolve) => {
            const child = (0, child_process_1.spawn)('git', ['clone', body.repoUrl, projDir], {
                shell: true,
            });
            child.on('error', (err) => resolve({ ok: false, error: String(err) }));
            child.on('exit', (code) => resolve(code === 0 ? { ok: true } : { ok: false, error: `exit ${code}` }));
        });
        return { ...result, path: projDir };
    }
    async list(body) {
        const root = path_1.default.join(this.base, body.projectId, 'repo');
        const out = [];
        const walk = async (dir) => {
            const entries = await fs_1.promises.readdir(dir, { withFileTypes: true });
            for (const e of entries) {
                if (e.name === '.git' || e.name === 'node_modules')
                    continue;
                const full = path_1.default.join(dir, e.name);
                const rel = path_1.default.relative(root, full).replace(/\\/g, '/');
                if (e.isDirectory())
                    await walk(full);
                else
                    out.push(rel);
            }
        };
        await walk(root);
        return { files: out };
    }
    async read(body) {
        const root = path_1.default.join(this.base, body.projectId, 'repo');
        const safe = body.file.replace(/\\/g, '/').replace(/^\/+/, '');
        const fp = path_1.default.join(root, safe);
        const content = await fs_1.promises.readFile(fp, 'utf8');
        return { content };
    }
    async write(body) {
        const root = path_1.default.join(this.base, body.projectId, 'repo');
        const safe = body.file.replace(/\\/g, '/').replace(/^\/+/, '');
        const fp = path_1.default.join(root, safe);
        await fs_1.promises.mkdir(path_1.default.dirname(fp), { recursive: true });
        await fs_1.promises.writeFile(fp, body.content ?? '', 'utf8');
        return { ok: true };
    }
    async commitPush(req, body) {
        const repoDir = path_1.default.join(this.base, body.projectId, 'repo');
        const run = (cmd, args) => new Promise((resolve) => {
            const child = (0, child_process_1.spawn)(cmd, args, { cwd: repoDir, shell: true });
            let err = '';
            child.stderr?.on('data', (d) => (err += String(d)));
            child.on('exit', (code) => resolve({ code: code ?? 0, stderr: err }));
            child.on('error', (e) => resolve({ code: 1, stderr: String(e) }));
        });
        if (body.changes && body.changes.length > 0) {
            for (const ch of body.changes) {
                const safe = ch.path.replace(/\\/g, '/').replace(/^\/+/, '');
                const filePath = path_1.default.join(repoDir, safe);
                await fs_1.promises.mkdir(path_1.default.dirname(filePath), { recursive: true });
                await fs_1.promises.writeFile(filePath, ch.content ?? '', 'utf8');
            }
        }
        const checkout = await run('git', ['checkout', '-B', body.branch]);
        if (checkout.code !== 0)
            return { ok: false, error: checkout.stderr };
        const add = await run('git', ['add', '.']);
        if (add.code !== 0)
            return { ok: false, error: add.stderr };
        const commit = await run('git', [
            'commit',
            '-m',
            body.message,
            '--allow-empty',
        ]);
        if (commit.code !== 0)
            return { ok: false, error: commit.stderr };
        const push = await run('git', [
            'push',
            '--set-upstream',
            'origin',
            body.branch,
        ]);
        if (push.code !== 0)
            return { ok: false, error: push.stderr };
        return { ok: true };
    }
    async branchPr(req, body) {
        const pushed = await this.commitPush(req, {
            projectId: body.projectId,
            branch: body.branch,
            message: body.message,
            changes: body.changes || [],
        });
        const pushedRes = pushed;
        if (pushedRes.ok !== true)
            return pushed;
        const db = this.mongo.getDb();
        const users = db.collection('users');
        const user = await users.findOne({ _id: new mongodb_1.ObjectId(req.user.userId) });
        if (!user || !user.githubAccessToken)
            return { ok: false, error: 'Missing GitHub token' };
        const [owner, repo] = String(body.repoFullName).split('/');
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
                head: body.branch,
                base: body.base,
                body: body.message,
            }),
        });
        if (!res.ok)
            return { ok: false, status: res.status, error: await res.text() };
        return { ok: true, pr: (await res.json()) };
    }
    async execute(req, body) {
        const pushRes = await this.commitPush(req, {
            projectId: body.projectId,
            branch: body.branch,
            message: body.message,
            changes: body.changes || [],
        });
        const okPush = pushRes.ok === true;
        if (!okPush)
            return pushRes;
        const db = this.mongo.getDb();
        const users = db.collection('users');
        const user = await users.findOne({ _id: new mongodb_1.ObjectId(req.user.userId) });
        if (!user || !user.githubAccessToken)
            return { ok: false, error: 'Missing GitHub token' };
        const [owner, repo] = String(body.repoFullName).split('/');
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
                head: body.branch,
                base: body.base,
                body: body.message,
            }),
        });
        if (!res.ok)
            return { ok: false, status: res.status, error: await res.text() };
        const pr = (await res.json());
        const bundle = await this.ctx.createBundle({
            projectId: body.projectId,
            title: body.title,
            changes: body.changes,
            planUpdate: undefined,
            tests: undefined,
        });
        const idUnknown = bundle.bundleId;
        let bundleId = '';
        if (idUnknown instanceof mongodb_1.ObjectId)
            bundleId = idUnknown.toHexString();
        else if (typeof idUnknown === 'string')
            bundleId = idUnknown;
        else if (typeof idUnknown === 'number')
            bundleId = String(idUnknown);
        await this.ctx.addHistory({
            projectId: body.projectId,
            type: 'change_bundle',
            message: body.message,
            links: [{ path: 'plan.md' }],
            bundleId,
        });
        return { ok: true, pr };
    }
};
exports.WorkspaceController = WorkspaceController;
__decorate([
    (0, common_1.Post)('clone'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], WorkspaceController.prototype, "clone", null);
__decorate([
    (0, common_1.Post)('list'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], WorkspaceController.prototype, "list", null);
__decorate([
    (0, common_1.Post)('read'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], WorkspaceController.prototype, "read", null);
__decorate([
    (0, common_1.Post)('write'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], WorkspaceController.prototype, "write", null);
__decorate([
    (0, common_1.Post)('commit-push'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], WorkspaceController.prototype, "commitPush", null);
__decorate([
    (0, common_1.Post)('branch-pr'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], WorkspaceController.prototype, "branchPr", null);
__decorate([
    (0, common_1.Post)('execute'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], WorkspaceController.prototype, "execute", null);
exports.WorkspaceController = WorkspaceController = __decorate([
    (0, common_1.Controller)('workspace'),
    __metadata("design:paramtypes", [mongodb_service_1.MongodbService,
        context_service_1.ContextService])
], WorkspaceController);
//# sourceMappingURL=workspace.controller.js.map