import { Attribution } from "./Attribution";
import { Button } from "./Button";

type ResultsPanelProps = {
  player: string;
  category: string;
  score: number;
  correct: number;
  total: number;
  /** Where this round's questions came from. */
  source: "api" | "fallback" | "ai";
  /** True while the next round's questions are still loading. */
  loading: boolean;
  onPlayAgain: () => void;
  /** Back to the start page (to switch mode or topic). */
  onMenu: () => void;
};

function verdict(correct: number, total: number) {
  if (correct === total) return "Every answer, no continues needed.";
  if (correct >= total - 1) return "One life lost. The high score is within reach.";
  if (correct >= Math.ceil(total / 2)) return "A respectable run. Insert another coin.";
  return "Game over, for now. Every legend starts at level one.";
}

/** End-of-round screen: final score and a Play again button. */
export function ResultsPanel({ player, category, score, correct, total, source, loading, onPlayAgain, onMenu }: ResultsPanelProps) {
  return (
    <section className="app-results app-enter" aria-labelledby="results-title">
      <div className="rl-label">
        Round complete · {category} · {player}
      </div>
      <h1 id="results-title" className="rl-chrome app-results__headline">
        Final score
      </h1>
      <div className="app-results__score">
        <span className="numeral">{score.toLocaleString("en-US")}</span>
        <span className="body" style={{ color: "var(--ink-muted)" }}>
          {correct} of {total} correct
        </span>
      </div>
      <p className="body app-results__line">{verdict(correct, total)}</p>
      <div className="app-results__actions">
        <Button onClick={onPlayAgain} autoFocus disabled={loading} aria-busy={loading}>
          {loading ? "Loading…" : source === "ai" ? "New questions, same topic" : "Play again"}
        </Button>
        <Button variant="secondary" onClick={onMenu}>
          {source === "ai" ? "New topic" : "Main menu"}
        </Button>
      </div>
      <Attribution source={source} />
    </section>
  );
}
