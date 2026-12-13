"use client";

import { useEffect, useRef, useState } from "react";
import { AiStatus } from "@/components/AiStatus";
import { Button } from "@/components/Button";
import { GameArt } from "@/components/GameArt";
import { Progress, type RoundResult } from "@/components/Progress";
import { QuestionCard } from "@/components/QuestionCard";
import { ResultsPanel } from "@/components/ResultsPanel";
import { ScoreChip } from "@/components/ScoreChip";
import { Stage } from "@/components/Stage";
import { StartScreen } from "@/components/StartScreen";
import { CATEGORY, GAME_NAME, POINTS_PER_CORRECT, QUESTIONS_PER_GAME, type TriviaQuestion } from "@/data/videoGameQuestions";
import { AiQuizError, fetchAiQuestions } from "@/lib/aiSource";
import { answerSlots, shuffle, shuffleUnlike } from "@/lib/shuffle";
import { usePlayerName } from "@/lib/usePlayerName";
import { useQuestionSource, type QuestionBatch } from "@/lib/useQuestionSource";

type Phase = "start" | "ai-loading" | "ai-error" | "playing" | "done";
type Source = QuestionBatch["source"] | "ai";
type RoundQuestion = TriviaQuestion & { options: string[]; correctIndex: number };

const DIFFICULTY_LABEL = { easy: "Easy", medium: "Medium", hard: "Hard" } as const;

export default function TriviaGame() {
  const { takeBatch } = useQuestionSource();
  const [playerName, setPlayerName] = usePlayerName();
  const player = playerName.trim() || "Player 1";
  const [phase, setPhase] = useState<Phase>("start");
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<Source>("api");
  const [topic, setTopic] = useState("");
  const [aiError, setAiError] = useState<{ message: string; status: number | null }>({ message: "", status: null });
  const aiRequest = useRef<AbortController | null>(null);
  useEffect(() => () => aiRequest.current?.abort(), []);
  const [round, setRound] = useState<RoundQuestion[]>([]);
  const [index, setIndex] = useState(0);
  // answers[i] = option index the player picked for question i
  const [answers, setAnswers] = useState<number[]>([]);
  // Last answer order per question text, so a repeated question is never shown the same way twice.
  const lastOrders = useRef(new Map<string, string[]>());

  const startGame = async () => {
    if (loading) return;
    setLoading(true);
    const batch = await takeBatch();
    const next = batch.questions.map((q) => {
      const options = shuffleUnlike([q.answer, ...q.wrong], lastOrders.current.get(q.question));
      lastOrders.current.set(q.question, options);
      return { ...q, options, correctIndex: options.indexOf(q.answer) };
    });
    beginRound(batch.source, next);
    setLoading(false);
  };

  const beginRound = (from: Source, questions: RoundQuestion[]) => {
    setSource(from);
    setRound(questions);
    setIndex(0);
    setAnswers([]);
    setPhase("playing");
  };

  /** AI mode: ask the server for 5 questions about `about`. */
  const startAi = async (about: string) => {
    aiRequest.current?.abort();
    const controller = new AbortController();
    aiRequest.current = controller;
    setTopic(about);
    setPhase("ai-loading");
    try {
      const questions = await fetchAiQuestions(about, controller.signal);
      // The right answer lands in a different place on each question.
      const slots = answerSlots(questions.length);
      const next = questions.map((q, i) => {
        const options = shuffle(q.wrong);
        options.splice(slots[i], 0, q.answer);
        return { ...q, options, correctIndex: slots[i] };
      });
      if (controller.signal.aborted) return;
      beginRound("ai", next);
    } catch (err) {
      if (controller.signal.aborted) return;
      setAiError(
        err instanceof AiQuizError
          ? { message: err.message, status: err.status }
          : { message: "Something unexpected went wrong.", status: null },
      );
      setPhase("ai-error");
    }
  };

  const backToStart = () => {
    aiRequest.current?.abort();
    setPhase("start");
  };

  const total = round.length || QUESTIONS_PER_GAME;
  const isCorrect = (qi: number) => answers[qi] === round[qi]?.correctIndex;
  const correctCount = answers.filter((_, qi) => isCorrect(qi)).length;
  const score = correctCount * POINTS_PER_CORRECT;

  let streak = 0;
  for (let qi = answers.length - 1; qi >= 0 && isCorrect(qi); qi--) streak++;

  const results: RoundResult[] = Array.from({ length: total }, (_, qi) => {
    if (qi < answers.length) return isCorrect(qi) ? "correct" : "wrong";
    if (qi === index && phase === "playing") return "current";
    return "upcoming";
  });

  if (phase === "start") {
    return (
      <Stage>
        <StartScreen
          gameName={GAME_NAME}
          category={CATEGORY.label}
          questionCount={QUESTIONS_PER_GAME}
          playerName={playerName}
          onPlayerNameChange={setPlayerName}
          loading={loading}
          onStart={startGame}
          onAiStart={startAi}
          initialTopic={topic}
        />
      </Stage>
    );
  }

  if (phase === "ai-loading" || phase === "ai-error") {
    return (
      <Stage aside={<GameArt model="crt" label="3D retro CRT television" hint={false} />}>
        {phase === "ai-loading" ? (
          <AiStatus state="loading" topic={topic} onBack={backToStart} />
        ) : (
          <AiStatus
            state="error"
            topic={topic}
            message={aiError.message}
            status={aiError.status}
            onRetry={() => startAi(topic)}
            onBack={backToStart}
          />
        )}
      </Stage>
    );
  }

  const isAi = source === "ai";
  const topbar = (
    <header className="app-topbar">
      <span className="rl-chrome app-brand">{GAME_NAME}</span>
      <ScoreChip
        player={player}
        score={score}
        streak={streak}
        delta={phase === "playing" && answers[index] !== undefined && isCorrect(index) ? POINTS_PER_CORRECT : null}
      />
    </header>
  );

  if (phase === "done") {
    return (
      <Stage aside={<GameArt model="trophy" label="3D trophy" />}>
        {topbar}
        <Progress results={results} label={`All ${total} questions answered`} />
        <ResultsPanel
          player={player}
          category={isAi ? topic : CATEGORY.name}
          score={score}
          correct={correctCount}
          total={total}
          source={source}
          loading={loading}
          onPlayAgain={isAi ? () => startAi(topic) : startGame}
          onMenu={backToStart}
        />
      </Stage>
    );
  }

  const current = round[index];
  const picked = answers[index] ?? null;
  const revealed = picked !== null;
  const gotIt = revealed && picked === current.correctIndex;
  const isLast = index === total - 1;
  const tag = isAi
    ? `AI mode · ${topic}`
    : current.difficulty
      ? `${CATEGORY.label} · ${DIFFICULTY_LABEL[current.difficulty]}`
      : CATEGORY.label;

  const pick = (i: number) => {
    if (revealed) return;
    setAnswers((a) => [...a, i]);
  };

  const next = () => {
    if (isLast) setPhase("done");
    else setIndex((i) => i + 1);
  };

  return (
    <Stage aside={<GameArt model={current.art.model} label={current.art.label} />}>
      {topbar}
      <Progress results={results} label={`Question ${index + 1} of ${total}`} />

      <div key={index} className="app-enter app-play">
        <QuestionCard
          category={tag}
          accent={isAi ? "var(--neon-violet)" : CATEGORY.accent}
          question={current.question}
          options={current.options}
          correctIndex={current.correctIndex}
          pickedIndex={picked}
          onPick={pick}
        />

        <div className="app-feedback">
          <p className={`body app-feedback__msg ${revealed ? (gotIt ? "is-correct" : "is-wrong") : ""}`} role="status">
            {!revealed && "Pick one answer."}
            {revealed && gotIt && (
              <>
                <b>✓ Correct.</b> +{POINTS_PER_CORRECT} points.
              </>
            )}
            {revealed && !gotIt && (
              <>
                <b>✕ Wrong.</b> The right answer is <strong>{current.options[current.correctIndex]}</strong>.
              </>
            )}
          </p>
          {revealed && (
            <Button onClick={next} autoFocus>
              {isLast ? "See results" : "Next →"}
            </Button>
          )}
        </div>
      </div>
    </Stage>
  );
}
