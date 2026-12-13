import { Button } from "./Button";

type AiStatusProps = {
  topic: string;
  onBack: () => void;
} & (
  | { state: "loading" }
  | { state: "error"; message: string; status: number | null; onRetry: () => void }
);

/** AI mode's waiting and error screens. */
export function AiStatus(props: AiStatusProps) {
  const { topic, onBack } = props;

  if (props.state === "loading") {
    return (
      <section className="app-ai-status app-enter" aria-labelledby="ai-status-title" aria-busy>
        <div className="rl-label rl-tag" style={{ ["--tag" as string]: "var(--neon-violet)" }}>
          AI mode · {topic}
        </div>
        <h1 id="ai-status-title" className="rl-chrome app-ai-status__title">
          Writing your questions<span className="app-dots" aria-hidden />
        </h1>
        <p className="body app-ai-status__line" role="status">
          The AI is making 5 questions about <strong>{topic}</strong>. This can take up to a minute.
        </p>
        <Button variant="secondary" size="sm" onClick={onBack}>
          Cancel
        </Button>
      </section>
    );
  }

  return (
    <section className="app-ai-status app-enter" aria-labelledby="ai-status-title">
      <div className="rl-label rl-tag" style={{ ["--tag" as string]: "var(--state-wrong)" }}>
        AI mode · {topic}
      </div>
      <h1 id="ai-status-title" className="rl-chrome app-ai-status__title">
        Game paused
      </h1>
      <p className="body app-ai-status__line" role="alert">
        Your questions didn’t come through this time. {props.message}
      </p>
      <div className="app-ai-status__actions">
        <Button onClick={props.onRetry} autoFocus>
          Try again
        </Button>
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
      </div>
      <p className="body-sm app-ai-status__code">
        {props.status === null ? "No status code (no connection)" : `Status code ${props.status}`}
      </p>
    </section>
  );
}
