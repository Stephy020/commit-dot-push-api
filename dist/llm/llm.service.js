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
exports.LlmService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
let LlmService = class LlmService {
    config;
    constructor(config) {
        this.config = config;
    }
    async callOpenAI(prompt) {
        const key = this.config.get('OPENAI_API_KEY');
        const model = this.config.get('OPENAI_MODEL') || 'gpt-4o-mini';
        if (!key)
            return 'OpenAI unavailable: missing OPENAI_API_KEY';
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${key}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model,
                messages: [
                    { role: 'system', content: 'You are a senior product architect.' },
                    { role: 'user', content: prompt },
                ],
            }),
        });
        if (!res.ok)
            return `OpenAI error: ${res.status}`;
        const data = (await res.json());
        return String(data?.choices?.[0]?.message?.content || '');
    }
    async callAnthropic(prompt) {
        const key = this.config.get('ANTHROPIC_API_KEY');
        const model = this.config.get('ANTHROPIC_MODEL') || 'claude-3-5-sonnet-latest';
        if (!key)
            return 'Anthropic unavailable: missing ANTHROPIC_API_KEY';
        const res = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': key,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                model,
                max_tokens: 1024,
                messages: [{ role: 'user', content: prompt }],
            }),
        });
        if (!res.ok)
            return `Anthropic error: ${res.status}`;
        const data = (await res.json());
        return String(data?.content?.[0]?.text || '');
    }
    async callGemini(prompt) {
        const key = this.config.get('GEMINI_API_KEY') ||
            this.config.get('GOOGLE_API_KEY');
        const model = this.config.get('GEMINI_MODEL') || 'gemini-1.5-flash';
        if (!key)
            return 'Gemini unavailable: missing GEMINI_API_KEY';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [
                    {
                        role: 'user',
                        parts: [{ text: prompt }],
                    },
                ],
            }),
        });
        if (!res.ok)
            return `Gemini error: ${res.status}`;
        const data = (await res.json());
        return String(data?.candidates?.[0]?.content?.parts?.[0]?.text || '');
    }
    async callDeepSeek(prompt) {
        const key = this.config.get('DEEPSEEK_API_KEY');
        const model = this.config.get('DEEPSEEK_MODEL') || 'deepseek-chat';
        if (!key)
            return 'DeepSeek unavailable: missing DEEPSEEK_API_KEY';
        const res = await fetch('https://api.deepseek.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${key}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model,
                messages: [
                    {
                        role: 'system',
                        content: 'You are a security & reliability engineer.',
                    },
                    { role: 'user', content: prompt },
                ],
            }),
        });
        if (!res.ok)
            return `DeepSeek error: ${res.status}`;
        const data = (await res.json());
        return String(data?.choices?.[0]?.message?.content || '');
    }
};
exports.LlmService = LlmService;
exports.LlmService = LlmService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], LlmService);
//# sourceMappingURL=llm.service.js.map