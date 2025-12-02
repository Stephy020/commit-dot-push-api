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
exports.PlanController = void 0;
const common_1 = require("@nestjs/common");
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
const ai_service_1 = require("../ai/ai.service");
const queue_service_1 = require("../queue/queue.service");
let PlanController = class PlanController {
    ai;
    queue;
    constructor(ai, queue) {
        this.ai = ai;
        this.queue = queue;
    }
    planPath = path_1.default.resolve(process.cwd(), '../../plan.md');
    async getPlan() {
        const content = await fs_1.promises.readFile(this.planPath, 'utf8');
        return { content };
    }
    async updatePlan(body) {
        await fs_1.promises.writeFile(this.planPath, body.content ?? '', 'utf8');
        return { ok: true };
    }
    async debateFromPlan() {
        const content = await fs_1.promises.readFile(this.planPath, 'utf8');
        return this.ai.runDebate(content);
    }
    async orchestrate(body) {
        const content = await fs_1.promises.readFile(this.planPath, 'utf8');
        const debate = await this.ai.runDebate(content);
        const jobs = [];
        if (debate.critic_ready && body.projectId) {
            const job = await this.queue.enqueue('index_repo', {
                projectId: body.projectId,
            });
            jobs.push({ name: 'index_repo', id: job.id });
        }
        return { debate, jobs };
    }
};
exports.PlanController = PlanController;
__decorate([
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PlanController.prototype, "getPlan", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PlanController.prototype, "updatePlan", null);
__decorate([
    (0, common_1.Post)('debate'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PlanController.prototype, "debateFromPlan", null);
__decorate([
    (0, common_1.Post)('orchestrate'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PlanController.prototype, "orchestrate", null);
exports.PlanController = PlanController = __decorate([
    (0, common_1.Controller)('plan'),
    __metadata("design:paramtypes", [ai_service_1.AiService,
        queue_service_1.QueueService])
], PlanController);
//# sourceMappingURL=plan.controller.js.map