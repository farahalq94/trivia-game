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
import { CATEGORY, GAME_NAME, POINTS_PER_CORRECT, VIDEO_GAME_QUESTIONS as QUESTIONS } from "@/data/videoGameQuestions";
import { shuffleUnlike } from "@/lib/shuffle";

type Phase = "start" | "playing" | "done";
type RoundQuestion = (typeof QUESTIONS)[number] & { options: string[]; correctIndex: number };

export default function TriviaGame() {
  const [phase, setPhase] = useState<Phase>("start");
  const [round, setRound] = useState<RoundQuestion[]>([]);
  const [index, setIndex] = useState(0);
  // answers[i] = option index the player picked for question i
  const [answers, setAnswers] = useState<number[]>([]);
  // Answer orders from the last game, so the next game is always different.
  const lastOrders = useRef<string[][]>([]);

  const startGame = () => {
    const next = QUESTIONS.map((q, qi) => {
      const options = shuffleUnlike([q.answer, ...q.wrong], lastOrders.current[qi]);
      return { ...q, options, correctIndex: options.indexOf(q.answer) };
    });
    lastOrders.current = next.map((q) => q.options);
    setRound(next);
    setIndex(0);
    setAnswers([]);
    setPhase("playing");
  };

  const total = QUESTIONS.length;
  const isCorrect = (qi: number) => answers[qi] === round[qi]?.correctIndex;
  const correctCount = answers.filter((_, qi) => isCorrect(qi)).length;
  const score = correctCount * POINTS_PER_CORRECT;

  let streak = 0;
  for (let qi = answers.length - 1; qi >= 0 && isCorrect(qi); qi--) streak++;

  const results: RoundResult[] = QUESTIONS.map((_, qi) => {
    if (qi < answers.length) return isCorrect(qi) ? "correct" : "wrong";
    if (qi === index && phase === "playing") return "current";
    return "upcoming";
  });

  if (phase === "start") {
    return (
      <Stage>
        <StartScreen gameName={GAME_NAME} category={CATEGORY.label} questionCount={total} onStart={startGame} />
      </Stage>
    );
  }

  const topbar = (
    <header className="app-topbar">
      <span className="rl-chrome app-brand">{GAME_NAME}</span>
      <ScoreChip
        score={score}
        streak={streak}
        delta={phase === "playing" && answers[index] !== undefined && isCorrect(index) ? POINTS_PER_CORRECT : null}
      />
    </header>
  );

  if (phase === "done") {
    return (
      <Stage aside={<GameArt model="trophy" label="3D trophy" />} verticalWord="Respawn">
        {topbar}
        <Progress results={results} label={`All ${total} questions answered`} />
        <ResultsPanel category={CATEGORY.name} score={score} correct={correctCount} total={total} onPlayAgain={startGame} />
      </Stage>
    );
  }

  const current = round[index];
  const picked = answers[index] ?? null;
  const revealed = picked !== null;
  const gotIt = revealed && picked === current.correctIndex;
  const isLast = index === total - 1;

  const pick = (i: number) => {
    if (revealed) return;
    setAnswers((a) => [...a, i]);
  };

  const next = () => {
    if (isLast) setPhase("done");
    else setIndex((i) => i + 1);
  };

  return (
    <Stage aside={<GameArt model={current.art.model} label={current.art.label} />} verticalWord={CATEGORY.verticalWord}>
      {topbar}
      <Progress results={results} label={`Question ${index + 1} of ${total}`} />

      <div key={index} className="app-enter app-play">
        <QuestionCard
          category={CATEGORY.label}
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
