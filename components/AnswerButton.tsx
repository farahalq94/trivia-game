export type AnswerState = "idle" | "correct" | "revealed" | "wrong" | "dimmed";

type AnswerButtonProps = {
  /** Letter key shown before reveal: A, B, C or D. */
  letter: string;
  text: string;
  /**
   * idle: not answered yet · correct: you picked it and were right ·
   * revealed: the right answer, shown after you picked wrong ·
   * wrong: your wrong pick · dimmed: everything else.
   */
  state: AnswerState;
  /** Once revealed, answers can't be picked again. */
  disabled: boolean;
  onPick: () => void;
};

const CLASS: Record<AnswerState, string> = {
  idle: "",
  correct: "is-correct",
  revealed: "is-correct",
  wrong: "is-wrong",
  dimmed: "is-dimmed",
};

const WORD: Partial<Record<AnswerState, string>> = {
  correct: "Correct",
  revealed: "Right answer",
  wrong: "Wrong",
};

/**
 * One answer tile. After reveal it shows its result with colour, a glyph
 * (✓ / ✕) and a word, never colour alone.
 */
export function AnswerButton({ letter, text, state, disabled, onPick }: AnswerButtonProps) {
  const key = state === "correct" || state === "revealed" ? "✓" : state === "wrong" ? "✕" : letter;
  const word = WORD[state];

  return (
    <button type="button" className={`rl-answer ${CLASS[state]}`} disabled={disabled} onClick={onPick}>
      <span className="rl-answer__key" aria-hidden>
        {key}
      </span>
      <span className="rl-answer__text">{text}</span>
      {word && <span className="rl-answer__state">{word}</span>}
    </button>
  );
}
