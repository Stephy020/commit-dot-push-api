import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class LlmService {
  constructor(private config: ConfigService) {}

  async callOpenAI(prompt: string): Promise<string> {
    const key = this.config.get<string>('OPENAI_API_KEY');
    const model = this.config.get<string>('OPENAI_MODEL') || 'gpt-4o-mini';
    if (!key) return 'OpenAI unavailable: missing OPENAI_API_KEY';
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
    if (!res.ok) return `OpenAI error: ${res.status}`;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return String(data?.choices?.[0]?.message?.content || '');
  }

  async callAnthropic(prompt: string): Promise<string> {
    const key = this.config.get<string>('ANTHROPIC_API_KEY');
    const model =
      this.config.get<string>('ANTHROPIC_MODEL') || 'claude-3-5-sonnet-latest';
    if (!key) return 'Anthropic unavailable: missing ANTHROPIC_API_KEY';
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
    if (!res.ok) return `Anthropic error: ${res.status}`;
    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    return String(data?.content?.[0]?.text || '');
  }

  async callGemini(prompt: string): Promise<string> {
    const key =
      this.config.get<string>('GEMINI_API_KEY') ||
      this.config.get<string>('GOOGLE_API_KEY');
    const model = this.config.get<string>('GEMINI_MODEL') || 'gemini-1.5-flash';
    if (!key) return 'Gemini unavailable: missing GEMINI_API_KEY';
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
    if (!res.ok) return `Gemini error: ${res.status}`;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return String(data?.candidates?.[0]?.content?.parts?.[0]?.text || '');
  }

  async callDeepSeek(prompt: string): Promise<string> {
    const key = this.config.get<string>('DEEPSEEK_API_KEY');
    const model = this.config.get<string>('DEEPSEEK_MODEL') || 'deepseek-chat';
    if (!key) return 'DeepSeek unavailable: missing DEEPSEEK_API_KEY';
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
    if (!res.ok) return `DeepSeek error: ${res.status}`;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return String(data?.choices?.[0]?.message?.content || '');
  }
}
