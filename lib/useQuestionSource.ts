"use client";

import { useCallback, useEffect, useRef } from "react";
import { FALLBACK_QUESTIONS, QUESTION_DIFFICULTY, QUESTIONS_PER_GAME, type TriviaQuestion } from "@/data/videoGameQuestions";
import { fetchVideoGameQuestions } from "./opentdb";
import { pickArt } from "./pickArt";

export type QuestionBatch = {
  questions: TriviaQuestion[];
  /** "api": live from Open Trivia DB; "fallback": the built-in set. */
  source: "api" | "fallback";
};

async function loadBatch(signal: AbortSignal): Promise<QuestionBatch> {
  try {
    const api = await fetchVideoGameQuestions(QUESTIONS_PER_GAME, QUESTION_DIFFICULTY, signal);
    const art = pickArt(api.map((q) => q.question));
    return { source: "api", questions: api.map((q, i) => ({ ...q, art: art[i] })) };
  } catch (err) {
    if (signal.aborted) throw err;
    return { source: "fallback", questions: FALLBACK_QUESTIONS };
  }
}

/**
 * Keeps the next game's questions loading in the background, so Start
 * (and Play again) rarely has to wait. `takeBatch` hands over the ready
 * batch and immediately starts loading the one after it.
 */
export function useQuestionSource() {
  const pending = useRef<Promise<QuestionBatch> | null>(null);
  const controller = useRef<AbortController | null>(null);

  const prefetch = useCallback(() => {
    controller.current = new AbortController();
    pending.current = loadBatch(controller.current.signal);
    // Errors other than abort are already turned into the fallback batch.
    pending.current.catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!pending.current) prefetch();
    return () => {
      controller.current?.abort();
      pending.current = null;
    };
  }, [prefetch]);

  const takeBatch = useCallback(async (): Promise<QuestionBatch> => {
    if (!pending.current) prefetch();
    const batch = await pending.current!;
    prefetch();
    return batch;
  }, [prefetch]);

  return { takeBatch };
}
