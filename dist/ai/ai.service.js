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
exports.AiService = void 0;
const common_1 = require("@nestjs/common");
const mongodb_service_1 = require("../database/mongodb.service");
const llm_service_1 = require("../llm/llm.service");
const context_service_1 = require("../context/context.service");
let AiService = class AiService {
    mongo;
    llm;
    ctx;
    constructor(mongo, llm, ctx) {
        this.mongo = mongo;
        this.llm = llm;
        this.ctx = ctx;
    }
    async runDebate(prompt) {
        const paPrompt = `Role: Product Architect\nTask: Clarify functional requirements, constraints, acceptance criteria for the following request.\nOutput: 3–5 sentences, concise.\n\nRequest:\n${prompt}`;
        const saPrompt = `Role: System/Code Architect\nTask: Outline modules/services, data models, and code areas impacted.\nOutput: 3–5 sentences, concise.\n\nRequest:\n${prompt}`;
        const secPrompt = `Role: Security & Reliability\nTask: Identify auth, token handling, data privacy, error handling, and reliability risks; propose safeguards.\nOutput: 3–5 sentences, concise.\n\nRequest:\n${prompt}`;
        const perfPrompt = `Role: Performance & Developer Experience\nTask: Note performance implications, scalability, and developer ergonomics; propose improvements.\nOutput: 3–5 sentences, concise.\n\nRequest:\n${prompt}`;
        const [pa, sa, sec, perf] = await Promise.all([
            this.llm.callOpenAI(paPrompt),
            this.llm.callAnthropic(saPrompt),
            this.llm.callDeepSeek(secPrompt),
            this.llm.callGemini(perfPrompt),
        ]);
        const agents = [
            { name: 'Product Architect', summary: String(pa || '').trim() },
            { name: 'System/Code Architect', summary: String(sa || '').trim() },
            { name: 'Security & Reliability', summary: String(sec || '').trim() },
            { name: 'Performance & DX', summary: String(perf || '').trim() },
        ];
        const criticInput = `You are the Critic. Given these agent summaries, determine readiness for execution.\n\nProduct Architect:\n${agents[0].summary}\n\nSystem/Code Architect:\n${agents[1].summary}\n\nSecurity & Reliability:\n${agents[2].summary}\n\nPerformance & DX:\n${agents[3].summary}\n\nRespond with:\n- First line: READY or NOT READY\n- One short sentence summarizing next execution step.`;
        const criticRaw = await this.llm.callOpenAI(criticInput);
        const criticText = String(criticRaw || '').trim();
        const firstLine = criticText.split(/\r?\n/)[0] || '';
        const critic_ready = /^\s*READY\s*$/i.test(firstLine);
        const execution_summary = critic_ready
            ? criticText.split(/\r?\n/).slice(1).join(' ').trim() ||
                'Proceed to implement and open PR.'
            : 'Needs another round to resolve contradictions.';
        const db = this.mongo.getDb();
        await db.collection('agent_runs').insertOne({
            createdAt: new Date(),
            prompt,
            result: { agents, critic_ready, execution_summary },
        });
        await this.ctx
            .addHistory({
            projectId: 'commit-push',
            type: 'agent_debate',
            message: execution_summary,
            links: [{ path: 'plan.md' }],
        })
            .catch(() => undefined);
        return { agents, critic_ready, execution_summary };
    }
    async runAgenticFlow(prompt, projectId) {
        const base = await this.runDebate(prompt);
        const proposed_changes = [
            {
                path: 'plan.md',
                content: `# Agentic System\n\n${base.execution_summary}\n\n- Integrate multi-agent debate before changes.\n- Record debate in history.\n- Gate execution by critic readiness.\n`,
            },
        ];
        await this.ctx
            .createBundle({
            projectId,
            title: 'Agentic Plan Update',
            changes: proposed_changes,
            planUpdate: undefined,
            tests: undefined,
        })
            .catch(() => undefined);
        return { ...base, proposed_changes };
    }
};
exports.AiService = AiService;
exports.AiService = AiService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [mongodb_service_1.MongodbService,
        llm_service_1.LlmService,
        context_service_1.ContextService])
], AiService);
//# sourceMappingURL=ai.service.js.map