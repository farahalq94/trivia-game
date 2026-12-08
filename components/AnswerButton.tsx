export type AnswerState = "idle" | "correct" | "wrong" | "dimmed";

type AnswerButtonProps = {
  /** Letter key shown before reveal: A, B, C or D. */
  letter: string;
  text: string;
  state: AnswerState;
  /** Once revealed, answers can't be picked again. */
  disabled: boolean;
  onPick: () => void;
};

const STATE_CLASS: Record<AnswerState, string> = {
  idle: "",
  correct: "is-correct",
  wrong: "is-wrong",
  dimmed: "is-dimmed",
};

/**
 * One answer tile. After reveal it shows its result with colour, a glyph
 * (✓ / ✕) and a word (CORRECT / WRONG), never colour alone.
 */
export function AnswerButton({ letter, text, state, disabled, onPick }: AnswerButtonProps) {
  const key = state === "correct" ? "✓" : state === "wrong" ? "✕" : letter;
  const word = state === "correct" ? "Correct" : state === "wrong" ? "Wrong" : null;

  return (
    <button type="button" className={`rl-answer ${STATE_CLASS[state]}`} disabled={disabled} onClick={onPick}>
      <span className="rl-answer__key" aria-hidden>
        {key}
      </span>
      <span className="rl-answer__text">{text}</span>
      {word && <span className="rl-answer__state">{word}</span>}
    </button>
  );
}
