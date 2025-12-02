import { ConfigService } from '@nestjs/config';
export declare class LlmService {
    private config;
    constructor(config: ConfigService);
    callOpenAI(prompt: string): Promise<string>;
    callAnthropic(prompt: string): Promise<string>;
    callGemini(prompt: string): Promise<string>;
    callDeepSeek(prompt: string): Promise<string>;
}
