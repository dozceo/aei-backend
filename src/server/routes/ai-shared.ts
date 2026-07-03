import { AppError } from '../middleware/error-handler';

export function parseGeminiKeys(): string[] {
  const raw = process.env.GEMINI_KEYS || '';
  return raw
    .split(/[,;\n]/)
    .map((k) => k.trim())
    .filter(Boolean);
}

function stubInferResponse(mode: string, prompt: string) {
  return {
    ok: true,
    stub: true,
    mode,
    text: `[stub] Received prompt (${prompt.length} chars). Configure GEMINI_KEYS to enable live inference.`,
    provider: 'stub',
    model: 'stub-gemini',
    cached: false,
  };
}

export async function callGemini(prompt: string, mode: string): Promise<Record<string, unknown>> {
  const keys = parseGeminiKeys();
  if (!keys.length) return stubInferResponse(mode, prompt);

  const key = keys[0];
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new AppError('unavailable', `Gemini inference failed: ${errText.slice(0, 200)}`, 503);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text =
    data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') ||
    'No response generated.';

  return {
    ok: true,
    stub: false,
    mode,
    text,
    provider: 'gemini',
    model: 'gemini-2.0-flash',
    cached: false,
  };
}
