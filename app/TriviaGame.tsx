"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/Button";
import { GameArt } from "@/components/GameArt";
import { Progress, type RoundResult } from "@/components/Progress";
import { QuestionCard } from "@/components/QuestionCard";
import { ResultsPanel } from "@/components/ResultsPanel";
import { ScoreChip } from "@/components/ScoreChip";
import { Stage } from "@/components/Stage";
import { StartScreen } from "@/components/StartScreen";
import { CATEGORY, GAME_NAME, POINTS_PER_CORRECT, QUESTIONS_PER_GAME, type TriviaQuestion } from "@/data/videoGameQuestions";
import { shuffleUnlike } from "@/lib/shuffle";
import { usePlayerName } from "@/lib/usePlayerName";
import { useQuestionSource, type QuestionBatch } from "@/lib/useQuestionSource";

type Phase = "start" | "playing" | "done";
type RoundQuestion = TriviaQuestion & { options: string[]; correctIndex: number };

const DIFFICULTY_LABEL = { easy: "Easy", medium: "Medium", hard: "Hard" } as const;

export default function TriviaGame() {
  const { takeBatch } = useQuestionSource();
  const [playerName, setPlayerName] = usePlayerName();
  const player = playerName.trim() || "Player 1";
  const [phase, setPhase] = useState<Phase>("start");
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<QuestionBatch["source"]>("api");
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
    setSource(batch.source);
    setRound(next);
    setIndex(0);
    setAnswers([]);
    setPhase("playing");
    setLoading(false);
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
        />
      </Stage>
    );
  }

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
          category={CATEGORY.name}
          score={score}
          correct={correctCount}
          total={total}
          source={source}
          loading={loading}
          onPlayAgain={startGame}
        />
      </Stage>
    );
  }

  const current = round[index];
  const picked = answers[index] ?? null;
  const revealed = picked !== null;
  const gotIt = revealed && picked === current.correctIndex;
  const isLast = index === total - 1;
  const tag = current.difficulty ? `${CATEGORY.label} · ${DIFFICULTY_LABEL[current.difficulty]}` : CATEGORY.label;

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
          accent={CATEGORY.accent}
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
