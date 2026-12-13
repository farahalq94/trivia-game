import { AI_QUESTIONS_PER_GAME, SYSTEM_PROMPT, cleanTopic, parseAiReply, userPrompt } from "@/lib/aiQuiz";

/**
 * POST /api/ai-quiz  { topic: "..." }
 * Asks OpenRouter for 5 questions on the topic. Runs on the server, so the
 * OpenRouter key (OPENROUTER_API_KEY in .env.local) never reaches the browser.
 *
 * Success: 200 { questions: [{ question, answer, wrong: [3] }] }
 * Failure: an error status with { error: "friendly message" }
 */

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
/**
 * Free models to try, in order. Free models are often busy (HTTP 429), so
 * a busy, failing or messy one hands over to the next. Set OPENROUTER_MODEL
 * in .env.local to put your own choice first.
 */
const FREE_MODELS = [
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "google/gemma-4-31b-it:free",
];
const TIMEOUT_MS = 45_000;

const fail = (status: number, error: string) => Response.json({ error }, { status });

type Attempt = { ok: true; reply: string } | { ok: false; status: number; error: string };

async function askModel(key: string, model: string, topic: string): Promise<Attempt> {
  let res: Response;
  try {
    res = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-Title": "Arcade Quiz" },
      body: JSON.stringify({
        model,
        temperature: 0.9,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt(topic) },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    return timedOut
      ? { ok: false, status: 504, error: "The AI took too long to answer." }
      : { ok: false, status: 503, error: "Couldn't reach the AI service." };
  }

  if (!res.ok) {
    const messages: Record<number, string> = {
      401: "The AI key isn't valid. Check OPENROUTER_API_KEY in .env.local.",
      402: "The AI account has run out of credit.",
      429: "The free AI is busy right now.",
    };
    return { ok: false, status: res.status, error: messages[res.status] ?? "The AI service had a problem." };
  }

  const data = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: string } }[];
    error?: { code?: number };
  } | null;
  // OpenRouter sometimes reports a provider error inside a 200 reply.
  if (data?.error) return { ok: false, status: data.error.code || 502, error: "The AI service had a problem." };
  return { ok: true, reply: data?.choices?.[0]?.message?.content ?? "" };
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { topic?: unknown } | null;
  const topic = cleanTopic(body?.topic);
  if (!topic) return fail(400, "Type a topic first.");

  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) return fail(500, "The AI key is missing. Add OPENROUTER_API_KEY to .env.local.");
  const own = process.env.OPENROUTER_MODEL?.trim();
  const models = own ? [own, ...FREE_MODELS.filter((m) => m !== own)] : FREE_MODELS;

  let last: { status: number; error: string } = { status: 502, error: "The AI's answer couldn't be read." };
  for (const model of models) {
    const started = Date.now();
    const result = await askModel(key, model, topic);
    const took = `${((Date.now() - started) / 1000).toFixed(1)}s`;
    if (result.ok) {
      const questions = parseAiReply(result.reply);
      console.log(`[ai-quiz] ${model}: ${questions ? "ok" : "messy reply"} in ${took}`);
      if (questions?.length === AI_QUESTIONS_PER_GAME) return Response.json({ questions });
      last = { status: 502, error: "The AI's answer came back jumbled." };
      continue; // a messy reply: ask the next model
    }
    console.log(`[ai-quiz] ${model}: HTTP ${result.status} in ${took}`);
    last = result;
    // A bad key or no credit won't get better with another model.
    if (result.status === 401 || result.status === 402) break;
  }
  return fail(last.status, last.error);
}
