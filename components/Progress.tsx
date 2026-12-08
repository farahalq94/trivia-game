export type RoundResult = "correct" | "wrong" | "current" | "upcoming";

type ProgressProps = {
  results: RoundResult[];
  /** Text label so progress is never read from colour alone. */
  label: string;
};

/** One pill per question, coloured by outcome. */
export function Progress({ results, label }: ProgressProps) {
  return (
    <div className="app-progress-wrap">
      <div className="rl-label">{label}</div>
      <div className="rl-progress" aria-hidden>
        {results.map((r, i) => (
          <i key={i} className={r === "upcoming" ? "" : `is-${r}`} />
        ))}
      </div>
    </div>
  );
}
