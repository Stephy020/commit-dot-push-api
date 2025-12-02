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
exports.ContextController = void 0;
const common_1 = require("@nestjs/common");
const auth_guards_1 = require("../auth/guards/auth.guards");
const context_service_1 = require("./context.service");
let ContextController = class ContextController {
    ctx;
    constructor(ctx) {
        this.ctx = ctx;
    }
    async index(body) {
        return this.ctx.indexProject(body.projectId);
    }
    async retrieve(body) {
        return this.ctx.retrieve(body.projectId, body.prompt, body.topK ?? 8);
    }
    async addHistory(body) {
        return this.ctx.addHistory(body);
    }
    async history(projectId) {
        return this.ctx.getHistory(projectId);
    }
    async bundle(body) {
        return this.ctx.createBundle(body);
    }
    async remind(body) {
        return this.ctx.remind(body.projectId, body.n ?? 10);
    }
};
exports.ContextController = ContextController;
__decorate([
    (0, common_1.Post)('index'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ContextController.prototype, "index", null);
__decorate([
    (0, common_1.Post)('retrieve'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ContextController.prototype, "retrieve", null);
__decorate([
    (0, common_1.Post)('history/add'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ContextController.prototype, "addHistory", null);
__decorate([
    (0, common_1.Get)('history/:projectId'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Param)('projectId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ContextController.prototype, "history", null);
__decorate([
    (0, common_1.Post)('bundle'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ContextController.prototype, "bundle", null);
__decorate([
    (0, common_1.Post)('remind'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ContextController.prototype, "remind", null);
exports.ContextController = ContextController = __decorate([
    (0, common_1.Controller)('context'),
    __metadata("design:paramtypes", [context_service_1.ContextService])
], ContextController);
//# sourceMappingURL=context.controller.js.map