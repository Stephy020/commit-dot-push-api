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
exports.ContextService = void 0;
const common_1 = require("@nestjs/common");
const mongodb_service_1 = require("../database/mongodb.service");
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(Boolean);
}
let ContextService = class ContextService {
    mongo;
    constructor(mongo) {
        this.mongo = mongo;
    }
    async indexProject(projectId) {
        const db = this.mongo.getDb();
        const vectors = db.collection('vectors');
        const root = path_1.default.resolve(process.cwd(), '../../workspaces', projectId, 'repo');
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
        const planPath = path_1.default.resolve(process.cwd(), '../../plan.md');
        const addDoc = async (p, content) => {
            const chunkSize = 800;
            for (let i = 0; i < content.length; i += chunkSize) {
                const chunk = content.slice(i, i + chunkSize);
                const tokens = tokenize(chunk);
                await vectors.insertOne({
                    projectId,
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
        try {
            const plan = await fs_1.promises.readFile(planPath, 'utf8');
            await addDoc('plan.md', plan);
        }
        catch {
            void 0;
        }
        return { ok: true, filesCount: files.length };
    }
    async retrieve(projectId, query, topK = 8) {
        const db = this.mongo.getDb();
        const vectors = db.collection('vectors');
        const docs = (await vectors.find({ projectId }).toArray());
        const q = tokenize(query);
        const scores = docs.map((d) => {
            const set = new Set(d.tokens || []);
            let score = 0;
            for (const t of q)
                if (set.has(t))
                    score += 1;
            return { doc: d, score };
        });
        scores.sort((a, b) => b.score - a.score);
        return {
            ok: true,
            chunks: scores.slice(0, topK).map((s) => ({
                path: s.doc.path,
                chunkIndex: s.doc.chunkIndex,
                content: s.doc.content,
                score: s.score,
            })),
        };
    }
    async addHistory(entry) {
        const db = this.mongo.getDb();
        await db
            .collection('history')
            .insertOne({ ...entry, createdAt: new Date() });
        return { ok: true };
    }
    async getHistory(projectId, limit = 50) {
        const db = this.mongo.getDb();
        const items = (await db
            .collection('history')
            .find({ projectId })
            .sort({ createdAt: -1 })
            .limit(limit)
            .toArray());
        return { ok: true, items };
    }
    async createBundle(bundle) {
        const db = this.mongo.getDb();
        const res = await db
            .collection('bundles')
            .insertOne({ ...bundle, createdAt: new Date() });
        return { ok: true, bundleId: res.insertedId };
    }
    async remind(projectId, n = 10) {
        const db = this.mongo.getDb();
        const planPath = path_1.default.resolve(process.cwd(), '../../plan.md');
        let plan = '';
        try {
            plan = await fs_1.promises.readFile(planPath, 'utf8');
        }
        catch {
            void 0;
        }
        const items = (await db
            .collection('history')
            .find({ projectId })
            .sort({ createdAt: -1 })
            .limit(n)
            .toArray());
        const goalLine = plan.split('\n').find((l) => /^#\s+/.test(l)) || 'Project Plan';
        const headings = plan
            .split('\n')
            .filter((l) => /^##\s+/.test(l))
            .slice(0, 5);
        return {
            ok: true,
            goal: goalLine.replace(/^#+\s+/, ''),
            architecture: headings.map((h) => h.replace(/^#+\s+/, '')),
            roadmap: headings,
            recent: items.map((i) => ({
                type: i.type,
                message: i.message,
                createdAt: i.createdAt,
            })),
        };
    }
};
exports.ContextService = ContextService;
exports.ContextService = ContextService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [mongodb_service_1.MongodbService])
], ContextService);
//# sourceMappingURL=context.service.js.map