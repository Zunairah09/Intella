import { ZodSchema } from 'zod';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

export interface AiCompletionParams {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
}

export function isAiConfigured(): boolean {
  return env.AI_PROVIDER !== 'none' && Boolean(env.AI_API_KEY && env.AI_API_KEY.trim().length > 0);
}

export function getAiStatus() {
  return {
    configured: isAiConfigured(),
    provider: env.AI_PROVIDER,
    model: env.AI_MODEL,
  };
}

async function callOpenAiCompatible(params: AiCompletionParams): Promise<string> {
  const baseUrl = env.AI_BASE_URL || 'https://api.openai.com/v1';
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.AI_MODEL,
      temperature: params.temperature ?? 0.5,
      max_tokens: params.maxTokens ?? 2048,
      messages: [
        { role: 'system', content: params.systemPrompt },
        { role: 'user', content: params.userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new AppError(`AI provider request failed (${response.status}): ${errText.slice(0, 200)}`, 502, 'AI_PROVIDER_ERROR');
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new AppError('AI provider returned an empty response', 502, 'AI_EMPTY_RESPONSE');
  }
  return content;
}

async function callGemini(params: AiCompletionParams): Promise<string> {
  const model = env.AI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.AI_API_KEY)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: params.systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: params.userPrompt }] }],
      generationConfig: {
        temperature: params.temperature ?? 0.5,
        maxOutputTokens: params.maxTokens ?? 2048,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new AppError(`Gemini AI request failed (${response.status}): ${errText.slice(0, 200)}`, 502, 'AI_PROVIDER_ERROR');
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new AppError('Gemini returned an empty response', 502, 'AI_EMPTY_RESPONSE');
  }
  return text;
}

async function callAnthropic(params: AiCompletionParams): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.AI_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: env.AI_MODEL || 'claude-3-5-sonnet-latest',
      max_tokens: params.maxTokens ?? 2048,
      system: params.systemPrompt,
      messages: [{ role: 'user', content: params.userPrompt }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new AppError(`Anthropic AI request failed (${response.status}): ${errText.slice(0, 200)}`, 502, 'AI_PROVIDER_ERROR');
  }

  const data = (await response.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  const text = data.content?.find((c) => c.type === 'text')?.text;
  if (!text) {
    throw new AppError('Anthropic returned an empty response', 502, 'AI_EMPTY_RESPONSE');
  }
  return text;
}

export async function generateTextCompletion(params: AiCompletionParams): Promise<string> {
  if (!isAiConfigured()) {
    throw new AppError(
      'External AI provider is not configured. Set AI_PROVIDER and AI_API_KEY in the backend environment.',
      503,
      'AI_PROVIDER_UNAVAILABLE'
    );
  }

  switch (env.AI_PROVIDER) {
    case 'openai':
      return callOpenAiCompatible(params);
    case 'gemini':
      return callGemini(params);
    case 'anthropic':
      return callAnthropic(params);
    default:
      throw new AppError(`Unsupported AI_PROVIDER: ${env.AI_PROVIDER}`, 500, 'AI_CONFIG_ERROR');
  }
}

export async function generateValidatedJson<T>(
  params: AiCompletionParams,
  schema: ZodSchema<T>,
  maxRetries = 2
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const raw = await generateTextCompletion({
        ...params,
        userPrompt:
          attempt === 0
            ? params.userPrompt
            : `${params.userPrompt}\n\nIMPORTANT: Return ONLY valid JSON matching the requested schema without markdown fences.`,
      });

      const cleaned = raw
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const parsed = JSON.parse(cleaned);
      const validated = schema.safeParse(parsed);
      if (validated.success) {
        return validated.data;
      }
      lastError = validated.error;
    } catch (error) {
      lastError = error;
    }
  }

  throw new AppError('Failed to obtain valid structured JSON from AI provider after retries', 502, 'AI_INVALID_JSON', lastError);
}
