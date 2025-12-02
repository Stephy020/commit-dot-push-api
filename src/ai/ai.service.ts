import { Injectable } from '@nestjs/common';
import { MongodbService } from '../database/mongodb.service';
import { LlmService } from '../llm/llm.service';
import { ContextService } from '../context/context.service';

interface DebateAgentOutput {
  name: string;
  summary: string;
}

@Injectable()
export class AiService {
  constructor(
    private mongo: MongodbService,
    private llm: LlmService,
    private ctx: ContextService,
  ) {}

  async runDebate(prompt: string): Promise<{
    agents: DebateAgentOutput[];
    critic_ready: boolean;
    execution_summary: string;
  }> {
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

    const agents: DebateAgentOutput[] = [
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

  async runAgenticFlow(
    prompt: string,
    projectId: string,
  ): Promise<{
    agents: DebateAgentOutput[];
    critic_ready: boolean;
    execution_summary: string;
    proposed_changes: Array<{ path: string; content: string }>;
  }> {
    const base = await this.runDebate(prompt);
    const proposed_changes: Array<{ path: string; content: string }> = [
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
}
