import type { TriviaQuestion } from "@/data/videoGameQuestions";
import type { AiQuestion } from "./aiQuiz";
import { pickArt } from "./pickArt";

/** An AI round that didn't work: a friendly message and the HTTP status code. */
export class AiQuizError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
  }
}

/**
 * Ask our server route for 5 AI questions on `topic`. Never throws anything
 * but AiQuizError (or an AbortError when the player cancels).
 */
export async function fetchAiQuestions(topic: string, signal?: AbortSignal): Promise<TriviaQuestion[]> {
  let res: Response;
  try {
    res = await fetch("/api/ai-quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic }),
      signal,
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new AiQuizError("Couldn't reach the game server. Check your connection.", null);
  }

  const data = (await res.json().catch(() => null)) as { questions?: AiQuestion[]; error?: string } | null;
  if (!res.ok || !Array.isArray(data?.questions)) {
    throw new AiQuizError(data?.error || "Something went wrong while writing your questions.", res.status);
  }

  const art = pickArt(data.questions.map((q) => q.question));
  return data.questions.map((q, i) => ({ ...q, art: art[i] }));
}
