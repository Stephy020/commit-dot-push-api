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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueueService = void 0;
const common_1 = require("@nestjs/common");
const bullmq_1 = require("bullmq");
const ai_service_1 = require("../ai/ai.service");
const ioredis_1 = __importDefault(require("ioredis"));
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
const mongodb_service_1 = require("../database/mongodb.service");
let QueueService = class QueueService {
    ai;
    mongo;
    conn;
    queues = new Map();
    workers = [];
    constructor(ai, mongo) {
        this.ai = ai;
        this.mongo = mongo;
    }
    onModuleInit() {
        const url = process.env.REDIS_URL || 'redis://localhost:6379';
        this.conn = new ioredis_1.default(url, { maxRetriesPerRequest: null });
        const names = [
            'debate_round',
            'index_repo',
            'index_vectors',
            'generate_diff',
            'apply_changes',
            'trigger_deployment',
            'pull_latest_from_github',
        ];
        for (const n of names) {
            const q = new bullmq_1.Queue(n, { connection: this.conn });
            this.queues.set(n, q);
            const w = new bullmq_1.Worker(n, async (job) => {
                if (job.name === 'debate_round') {
                    const payload = job.data;
                    const prompt = String(payload?.prompt || '');
                    const res = await this.ai.runDebate(prompt);
                    return res;
                }
                else if (job.name === 'index_repo') {
                    const payload = job.data;
                    const root = path_1.default.resolve(process.cwd(), '../../workspaces', payload.projectId, 'repo');
                    const files = [];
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
                                files.push(rel);
                        }
                    };
                    await walk(root);
                    const db = this.mongo.getDb();
                    await db.collection('indexes').updateOne({ projectId: payload.projectId }, {
                        $set: {
                            projectId: payload.projectId,
                            files,
                            updatedAt: new Date(),
                        },
                    }, { upsert: true });
                    return { ok: true, files };
                }
                else if (job.name === 'index_vectors') {
                    const payload = job.data;
                    const db = this.mongo.getDb();
                    const vectors = db.collection('vectors');
                    const root = path_1.default.resolve(process.cwd(), '../../workspaces', payload.projectId, 'repo');
                    const files = [];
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
                                files.push(rel);
                        }
                    };
                    try {
                        await walk(root);
                    }
                    catch {
                        void 0;
                    }
                    const tokenize = (text) => text
                        .toLowerCase()
                        .replace(/[^a-z0-9\s]/g, ' ')
                        .split(/\s+/)
                        .filter(Boolean);
                    const addDoc = async (p, content) => {
                        const chunkSize = 800;
                        for (let i = 0; i < content.length; i += chunkSize) {
                            const chunk = content.slice(i, i + chunkSize);
                            const tokens = tokenize(chunk);
                            await vectors.insertOne({
                                projectId: payload.projectId,
                                path: p,
                                chunkIndex: Math.floor(i / chunkSize),
                                content: chunk,
                                tokens,
                                createdAt: new Date(),
                            });
                        }
                    };
                    for (const f of files) {
                        const fp = path_1.default.join(root, f);
                        try {
                            const c = await fs_1.promises.readFile(fp, 'utf8');
                            await addDoc(f, c);
                        }
                        catch {
                            void 0;
                        }
                    }
                    const planPath = path_1.default.resolve(process.cwd(), '../../plan.md');
                    try {
                        const plan = await fs_1.promises.readFile(planPath, 'utf8');
                        await addDoc('plan.md', plan);
                    }
                    catch {
                        void 0;
                    }
                    return { ok: true, filesCount: files.length };
                }
                else if (job.name === 'generate_diff') {
                    const payload = job.data;
                    const root = path_1.default.resolve(process.cwd(), '../../workspaces', payload.projectId, 'repo');
                    const diffs = [];
                    const diffText = (oldStr, newStr) => {
                        const o = oldStr.split('\n');
                        const n = newStr.split('\n');
                        const max = Math.max(o.length, n.length);
                        const lines = [];
                        for (let i = 0; i < max; i++) {
                            const ol = o[i];
                            const nl = n[i];
                            if (ol === nl)
                                lines.push(` ${ol ?? ''}`);
                            else {
                                if (ol !== undefined)
                                    lines.push(`-${ol}`);
                                if (nl !== undefined)
                                    lines.push(`+${nl}`);
                            }
                        }
                        return lines.join('\n');
                    };
                    for (const ch of payload.changes) {
                        const safe = ch.path.replace(/\\/g, '/').replace(/^\/+/, '');
                        const fp = path_1.default.join(root, safe);
                        let before = '';
                        try {
                            before = await fs_1.promises.readFile(fp, 'utf8');
                        }
                        catch {
                            before = '';
                        }
                        const after = ch.content ?? '';
                        diffs.push({ path: safe, diff: diffText(before, after) });
                    }
                    return { ok: true, diffs };
                }
                else if (job.name === 'apply_changes') {
                    const payload = job.data;
                    const root = path_1.default.resolve(process.cwd(), '../../workspaces', payload.projectId, 'repo');
                    for (const ch of payload.changes) {
                        const safe = ch.path.replace(/\\/g, '/').replace(/^\/+/, '');
                        const fp = path_1.default.join(root, safe);
                        await fs_1.promises.mkdir(path_1.default.dirname(fp), { recursive: true });
                        await fs_1.promises.writeFile(fp, ch.content ?? '', 'utf8');
                    }
                    return { ok: true, count: payload.changes.length };
                }
                return { ok: true, job: job.name };
            }, { connection: this.conn });
            this.workers.push(w);
        }
    }
    onModuleDestroy() {
        for (const w of this.workers)
            void w.close();
        for (const q of this.queues.values())
            void q.close();
        if (this.conn)
            void this.conn.quit();
    }
    enqueue(name, data) {
        const q = this.queues.get(name);
        if (!q)
            throw new Error(`Queue ${name} not found`);
        return q.add(name, data);
    }
};
exports.QueueService = QueueService;
exports.QueueService = QueueService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_service_1.AiService,
        mongodb_service_1.MongodbService])
], QueueService);
//# sourceMappingURL=queue.service.js.map