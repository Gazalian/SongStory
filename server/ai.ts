// AI provider layer. OpenAI is primary; Gemini is the fallback.
// Both run server-side only, so API keys never reach the browser bundle.

import type { Source } from "../src/types.js";

export interface JSONRequest {
  /** Short identifier used as the JSON schema name. */
  name: string;
  system: string;
  prompt: string;
  /** JSON Schema (strict-mode compatible) describing the expected output. */
  schema: Record<string, unknown>;
  /** Let the model research on the live web. Default true. */
  webSearch?: boolean;
}

export interface JSONResult<T> {
  data: T;
  sources: Source[];
  provider: string;
}

export class AIError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

const env = (k: string) => (process.env[k] || "").trim();

// ── schema helpers (OpenAI strict mode: every key required, no extras) ──

type Schema = Record<string, unknown>;
export const str = (description?: string): Schema => ({ type: "string", ...(description ? { description } : {}) });
export const arr = (items: Schema, description?: string): Schema => ({ type: "array", items, ...(description ? { description } : {}) });
export const obj = (properties: Record<string, Schema>, description?: string): Schema => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
  ...(description ? { description } : {}),
});

// ── response cleaning ───────────────────────────────────────────────────

function cleanString(value: string): string {
  return value
    .replace(/\s*\(\[([^\]]+)\]\((https?:[^)]+)\)\)/g, "") // ([site](url)) inline citations
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1") // [text](url) → text
    .replace(/【[^】]*】/g, "")
    .replace(/\[\d+(?:,\s*\d+)*\]/g, "") // [1], [1, 2]
    .replace(/[ \t]+([,.;:])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function parseJSON<T>(text: string): T | null {
  let cleaned = text.replace(/```json/gi, "").replace(/```/g, "");
  const brace = cleaned.indexOf("{");
  const bracket = cleaned.indexOf("[");
  const start = brace === -1 ? bracket : bracket === -1 ? brace : Math.min(brace, bracket);
  if (start === -1) return null;
  const end = cleaned.lastIndexOf(cleaned[start] === "[" ? "]" : "}") + 1;
  if (end <= start) return null;
  cleaned = cleaned.slice(start, end);
  try {
    return JSON.parse(cleaned, (_k, v) => (typeof v === "string" ? cleanString(v) : v)) as T;
  } catch {
    return null;
  }
}

function addSource(list: Source[], url?: string, title?: string) {
  if (!url || !/^https?:\/\//.test(url)) return;
  const clean = url.replace(/([?&])utm_source=openai(&|$)/, (_m, p, s) => (s ? p : "")).replace(/[?&]$/, "");
  if (list.some((s) => s.url === clean)) return;
  let host = "";
  try { host = new URL(clean).hostname.replace(/^www\./, ""); } catch { return; }
  list.push({ url: clean, title: (title || host).slice(0, 90) });
}

const jsonOnlyNote = (schema: Schema) =>
  `\n\nRespond with ONE JSON value only (no markdown, no commentary) that matches this JSON Schema exactly:\n${JSON.stringify(schema)}`;

// ── OpenAI (Responses API) ──────────────────────────────────────────────

async function callOpenAI<T>(req: JSONRequest): Promise<JSONResult<T>> {
  const key = env("OPENAI_API_KEY");
  if (!key) throw new AIError("OPENAI_API_KEY is not set", 500);
  const model = env("OPENAI_MODEL") || "gpt-6.2-sol";
  const effort = env("OPENAI_REASONING_EFFORT") || "low";
  const search = req.webSearch !== false;

  // Attempts, most capable first. We only step down on a 400 (unsupported combo).
  const attempts = [
    { search, format: true },
    ...(search ? [{ search: true, format: false }, { search: false, format: true }] : []),
  ];

  let lastError = "";
  for (const a of attempts) {
    const body: Record<string, unknown> = {
      model,
      instructions: req.system,
      input: a.format ? req.prompt : req.prompt + jsonOnlyNote(req.schema),
      reasoning: { effort },
      ...(a.search
        ? { tools: [{ type: "web_search", search_context_size: "medium" }], include: ["web_search_call.action.sources"] }
        : {}),
      ...(a.format ? { text: { format: { type: "json_schema", name: req.name, schema: req.schema, strict: true } } } : {}),
    };

    const base = (env("OPENAI_BASE_URL") || "https://api.openai.com/v1").replace(/\/$/, "");
    const res = await fetch(`${base}/responses`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json: any = await res.json().catch(() => ({}));

    if (!res.ok) {
      lastError = `OpenAI ${res.status}: ${json?.error?.message || res.statusText}`;
      if (res.status === 400) {
        console.warn(`[ai] ${lastError} — retrying with a simpler request`);
        continue;
      }
      throw new AIError(lastError, res.status === 429 ? 429 : 502);
    }

    const sources: Source[] = [];
    let text = "";
    for (const item of json.output ?? []) {
      if (item.type === "message") {
        for (const part of item.content ?? []) {
          if (part.type === "output_text") {
            text += part.text;
            for (const ann of part.annotations ?? []) if (ann.type === "url_citation") addSource(sources, ann.url, ann.title);
          } else if (part.type === "refusal") {
            throw new AIError(`OpenAI refused: ${part.refusal}`, 422);
          }
        }
      }
    }
    for (const item of json.output ?? []) {
      if (item.type === "web_search_call") for (const s of item.action?.sources ?? []) addSource(sources, s.url, s.title);
    }

    const data = parseJSON<T>(text);
    if (!data) {
      lastError = "OpenAI returned text that was not valid JSON";
      continue;
    }
    return { data, sources: sources.slice(0, 10), provider: `OpenAI · ${model}` };
  }
  throw new AIError(lastError || "OpenAI request failed");
}

// ── Gemini (REST generateContent + Google Search grounding) ─────────────

async function callGemini<T>(req: JSONRequest): Promise<JSONResult<T>> {
  const key = env("GEMINI_API_KEY") || env("VITE_GEMINI_API_KEY");
  if (!key) throw new AIError("GEMINI_API_KEY is not set", 500);
  const model = env("GEMINI_MODEL") || "gemini-flash-latest";
  const search = req.webSearch !== false;

  const attempts = search ? [true, false] : [false];
  let lastError = "";
  for (const grounded of attempts) {
    const body: Record<string, unknown> = {
      systemInstruction: { parts: [{ text: req.system }] },
      contents: [{ role: "user", parts: [{ text: req.prompt + jsonOnlyNote(req.schema) }] }],
      generationConfig: { temperature: 0.4, ...(grounded ? {} : { responseMimeType: "application/json" }) },
      ...(grounded ? { tools: [{ google_search: {} }] } : {}),
    };
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      lastError = `Gemini ${res.status}: ${json?.error?.message || res.statusText}`;
      if (res.status === 400) continue;
      throw new AIError(lastError, res.status === 429 ? 429 : 502);
    }
    const cand = json.candidates?.[0];
    const text = (cand?.content?.parts ?? []).map((p: any) => p.text || "").join("");
    const sources: Source[] = [];
    for (const c of cand?.groundingMetadata?.groundingChunks ?? []) addSource(sources, c.web?.uri, c.web?.title);
    const data = parseJSON<T>(text);
    if (!data) {
      lastError = "Gemini returned text that was not valid JSON";
      continue;
    }
    return { data, sources: sources.slice(0, 10), provider: `Gemini · ${model}` };
  }
  throw new AIError(lastError || "Gemini request failed");
}

// ── public entry point ──────────────────────────────────────────────────

/** Runs the request on OpenAI, falling back to Gemini if OpenAI is unavailable. */
export async function generateJSON<T>(req: JSONRequest): Promise<JSONResult<T>> {
  const providers: Array<[string, (r: JSONRequest) => Promise<JSONResult<T>>]> = [];
  if (env("OPENAI_API_KEY")) providers.push(["openai", callOpenAI]);
  if (env("GEMINI_API_KEY") || env("VITE_GEMINI_API_KEY")) providers.push(["gemini", callGemini]);
  if (!providers.length) throw new AIError("No AI provider configured. Set OPENAI_API_KEY (and optionally GEMINI_API_KEY).", 500);

  const errors: string[] = [];
  for (const [name, call] of providers) {
    try {
      return await call(req);
    } catch (e: any) {
      const msg = e?.message || String(e);
      errors.push(msg);
      console.error(`[ai] ${name} failed: ${msg}`);
    }
  }
  throw new AIError(`All AI providers failed — ${errors.join(" | ")}`);
}
