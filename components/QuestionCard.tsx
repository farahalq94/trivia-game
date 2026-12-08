import { AnswerButton, type AnswerState } from "./AnswerButton";

const LETTERS = ["A", "B", "C", "D"];

type QuestionCardProps = {
  category: string;
  /** CSS colour for the category dot, e.g. "var(--neon-magenta)". */
  accent: string;
  number: number;
  total: number;
  question: string;
  options: string[];
  correctIndex: number;
  /** Index the player picked, or null while unanswered. */
  pickedIndex: number | null;
  onPick: (index: number) => void;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** The play surface: category tag, counter, the question and four answers. */
export function QuestionCard({
  category,
  accent,
  number,
  total,
  question,
  options,
  correctIndex,
  pickedIndex,
  onPick,
}: QuestionCardProps) {
  const revealed = pickedIndex !== null;

  const stateFor = (i: number): AnswerState => {
    if (!revealed) return "idle";
    if (i === correctIndex) return "correct";
    if (i === pickedIndex) return "wrong";
    return "dimmed";
  };

  return (
    <section className="rl-question" aria-labelledby="question-text">
      <div className="rl-question__head">
        <span className="rl-label rl-tag" style={{ ["--tag" as string]: accent }}>
          {category}
        </span>
        <span className="rl-question__count" aria-label={`Question ${number} of ${total}`}>
          <b>{pad(number)}</b> / {pad(total)}
        </span>
      </div>
      <h2 id="question-text" className="rl-question__text">
        {question}
      </h2>
      <div className="rl-answers">
        {options.map((option, i) => (
          <AnswerButton
            key={option}
            letter={LETTERS[i]}
            text={option}
            state={stateFor(i)}
            disabled={revealed}
            onPick={() => onPick(i)}
          />
        ))}
      </div>
    </section>
  );
}
