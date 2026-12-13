/**
 * AI mode: the hidden instructions sent to the model, and the code that
 * reads its reply. Shared by the server route (app/api/ai-quiz/route.ts).
 */

export const AI_QUESTIONS_PER_GAME = 5;
export const MAX_TOPIC_LENGTH = 60;

/** One question as the model must send it: the same shape the game uses. */
export type AiQuestion = { question: string; answer: string; wrong: string[] };

/** The hidden instructions. The player never sees these. */
export const SYSTEM_PROMPT = `You write multiple-choice quiz questions for a trivia game.

Rules:
- Write exactly ${AI_QUESTIONS_PER_GAME} questions about the topic the user gives.
- Each question has exactly one right answer and exactly three wrong answers.
- The wrong answers must be clearly wrong but believable, and all four answers must be different.
- Only use facts you are sure are true. Keep questions short and answers under 8 words.
- If the topic is unusual, personal or very small, still write ${AI_QUESTIONS_PER_GAME} fair questions about it, or about the closest well-known subject.
- Reply with JSON only. No markdown, no code fences, no words before or after it.

The JSON must be an array in exactly this shape:
[
  {"question": "…", "answer": "the right answer", "wrong": ["wrong 1", "wrong 2", "wrong 3"]}
]`;

export const userPrompt = (topic: string) => `Topic: ${topic}`;

/** Clean the player's topic: trim, collapse spaces, cap the length. */
export function cleanTopic(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_TOPIC_LENGTH);
}

const text = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");

/** Check one item and return it in the game's shape, or null if it's unusable. */
function toQuestion(item: unknown): AiQuestion | null {
  if (!item || typeof item !== "object") return null;
  const o = item as Record<string, unknown>;
  const question = text(o.question);
  const answer = text(o.answer ?? o.correct_answer ?? o.correct);
  const rawWrong = o.wrong ?? o.wrong_answers ?? o.incorrect_answers ?? o.incorrect;
  const wrong = Array.isArray(rawWrong) ? rawWrong.map(text).filter(Boolean) : [];
  if (!question || !answer || wrong.length < 3) return null;
  const three = [...new Set(wrong.filter((w) => w.toLowerCase() !== answer.toLowerCase()))].slice(0, 3);
  if (three.length < 3) return null;
  return { question, answer, wrong: three };
}

/** Pull the questions array out of whatever JSON value the model sent. */
function findArray(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) if (Array.isArray(v)) return v;
  }
  return null;
}

function tryParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}

/**
 * Read the model's reply. Tries, in order: the reply as it is, the reply
 * without ``` code fences, and the first [...] or {...} block inside it.
 * Returns exactly AI_QUESTIONS_PER_GAME questions, or null if it can't.
 */
export function parseAiReply(reply: string): AiQuestion[] | null {
  const unfenced = reply.replace(/```(?:json)?/gi, "").trim();
  const candidates = [reply, unfenced];
  const start = unfenced.search(/[[{]/);
  if (start >= 0) {
    const close = unfenced[start] === "[" ? "]" : "}";
    const end = unfenced.lastIndexOf(close);
    if (end > start) candidates.push(unfenced.slice(start, end + 1));
  }

  for (const c of candidates) {
    const arr = findArray(tryParse(c));
    if (!arr) continue;
    const questions = arr.map(toQuestion).filter((q): q is AiQuestion => q !== null);
    if (questions.length >= AI_QUESTIONS_PER_GAME) return questions.slice(0, AI_QUESTIONS_PER_GAME);
  }
  return null;
}
