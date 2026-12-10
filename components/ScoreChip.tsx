type ScoreChipProps = {
  /** Player name, shown as the chip's label like an arcade scoreboard. */
  player: string;
  score: number;
  /** Correct answers in a row; a streak badge shows from 2. */
  streak: number;
  /** Points just earned, shown briefly after a correct answer. */
  delta?: number | null;
};

/** Always-visible score pill, top-right of the stage. */
export function ScoreChip({ player, score, streak, delta }: ScoreChipProps) {
  return (
    <div className="rl-score" style={streak < 2 ? { paddingRight: "var(--space-4)" } : undefined} aria-live="polite">
      <span className="rl-label app-score__player" title={player}>
        <span className="sr-only">Score for </span>
        {player}
      </span>
      <span className="rl-score__value">{score.toLocaleString("en-US")}</span>
      {delta ? <span className="rl-score__delta">+{delta}</span> : null}
      {streak >= 2 && <span className="rl-score__streak">×{streak} streak</span>}
    </div>
  );
}
