"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { Progress, type RoundResult } from "@/components/Progress";
import { QuestionCard } from "@/components/QuestionCard";
import { ResultsPanel } from "@/components/ResultsPanel";
import { ScoreChip } from "@/components/ScoreChip";
import { Stage } from "@/components/Stage";
import { CATEGORY, POINTS_PER_CORRECT, VIDEO_GAME_QUESTIONS as QUESTIONS } from "@/data/videoGameQuestions";

const pad = (n: number) => String(n).padStart(2, "0");

export default function TriviaGame() {
  const [index, setIndex] = useState(0);
  // answers[i] = index the player picked for question i
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  const isCorrect = (qi: number) => answers[qi] === QUESTIONS[qi].correctIndex;
  const correctCount = answers.filter((_, qi) => isCorrect(qi)).length;
  const score = correctCount * POINTS_PER_CORRECT;

  let streak = 0;
  for (let qi = answers.length - 1; qi >= 0 && isCorrect(qi); qi--) streak++;

  const current = QUESTIONS[index];
  const picked = answers[index] ?? null;
  const revealed = picked !== null;
  const gotIt = revealed && picked === current.correctIndex;
  const isLast = index === QUESTIONS.length - 1;

  const pick = (i: number) => {
    if (revealed) return;
    setAnswers((a) => [...a, i]);
  };

  const next = () => {
    if (isLast) setFinished(true);
    else setIndex((i) => i + 1);
  };

  const playAgain = () => {
    setIndex(0);
    setAnswers([]);
    setFinished(false);
  };

  const results: RoundResult[] = QUESTIONS.map((_, qi) => {
    if (qi < answers.length) return isCorrect(qi) ? "correct" : "wrong";
    if (qi === index && !finished) return "current";
    return "upcoming";
  });

  return (
    <Stage verticalWord={CATEGORY.verticalWord}>
      <header className="app-topbar">
        <span className="rl-chrome app-brand">Relic</span>
        <ScoreChip score={score} streak={streak} delta={!finished && gotIt ? POINTS_PER_CORRECT : null} />
      </header>

      <Progress
        results={results}
        label={finished ? `${pad(QUESTIONS.length)} of ${pad(QUESTIONS.length)} answered` : `Question ${pad(index + 1)} of ${pad(QUESTIONS.length)}`}
      />

      {finished ? (
        <ResultsPanel
          category={CATEGORY.name}
          score={score}
          correct={correctCount}
          total={QUESTIONS.length}
          onPlayAgain={playAgain}
        />
      ) : (
        <div key={index} className="app-enter" style={{ display: "grid", gap: "var(--space-6)" }}>
          <QuestionCard
            category={CATEGORY.label}
            accent={CATEGORY.accent}
            number={index + 1}
            total={QUESTIONS.length}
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
                  <b>✕ Wrong.</b> The answer was {current.options[current.correctIndex]}.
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
      )}
    </Stage>
  );
}
