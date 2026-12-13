import { useRef, useState, type FormEvent } from "react";
import { Attribution } from "./Attribution";
import { GameArt } from "./GameArt";
import { PlayerNameField } from "./PlayerNameField";
import { MAX_TOPIC_LENGTH } from "@/lib/aiQuiz";

type StartScreenProps = {
  gameName: string;
  category: string;
  questionCount: number;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  /** True while the questions are still on their way. */
  loading: boolean;
  onStart: () => void;
  /** Start an AI round about `topic`. */
  onAiStart: (topic: string) => void;
  /** The last AI topic, to fill the box when the player comes back. */
  initialTopic?: string;
};

/** Title screen: the game's name, the player's name, a 3D controller and the Start burst. */
export function StartScreen({
  gameName,
  category,
  questionCount,
  playerName,
  onPlayerNameChange,
  loading,
  onStart,
  onAiStart,
  initialTopic = "",
}: StartScreenProps) {
  const [error, setError] = useState<string | null>(null);
  const [topic, setTopic] = useState(initialTopic);
  const [topicError, setTopicError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const topicRef = useRef<HTMLInputElement>(null);

  const nameReady = () => {
    if (playerName.trim()) return true;
    setError("✕ Type your name to start.");
    nameRef.current?.focus();
    return false;
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (loading || !nameReady()) return;
    onStart();
  };

  const submitAi = (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!topic.trim()) {
      setTopicError("✕ Type a topic for the AI.");
      topicRef.current?.focus();
      return;
    }
    if (!nameReady()) return;
    onAiStart(topic.trim());
  };

  return (
    <section className="app-start app-enter" aria-labelledby="game-title">
      <div className="app-start__copy">
        <div className="rl-label rl-tag" style={{ ["--tag" as string]: "var(--neon-magenta)" }}>
          {category}
        </div>
        <h1 id="game-title" className="rl-chrome app-start__title">
          {gameName}
        </h1>
        <p className="accent-inline app-start__tagline">Old games never die.</p>
        <p className="body app-start__intro">
          {questionCount} easy questions, four answers each, fresh from a library of hundreds. You see the right answer
          after every pick, so nothing stays buried.
        </p>
        <form className="app-start__form" onSubmit={submit} noValidate>
          <PlayerNameField
            ref={nameRef}
            value={playerName}
            onChange={(name) => {
              onPlayerNameChange(name);
              if (error && name.trim()) setError(null);
            }}
            error={error}
          />
          <button
            type="submit"
            className="rl-burst rl-burst--lg rl-burst--magenta app-start__go"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? "Loading" : "Start"}
          </button>
        </form>
        <form className="app-ai" onSubmit={submitAi} noValidate>
          <label htmlFor="ai-topic" className="rl-label app-ai__label">
            AI mode · any topic, 5 questions
          </label>
          <div className={`rl-input app-ai__field ${topicError ? "is-error" : ""}`}>
            <input
              ref={topicRef}
              id="ai-topic"
              name="ai-topic"
              type="text"
              placeholder="Sharks, the Roman Empire, Taylor Swift…"
              autoComplete="off"
              maxLength={MAX_TOPIC_LENGTH}
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                if (topicError && e.target.value.trim()) setTopicError(null);
              }}
              aria-invalid={topicError ? true : undefined}
              aria-describedby={topicError ? "ai-topic-error" : undefined}
            />
            <button type="submit" disabled={loading}>
              Quiz me
            </button>
          </div>
          {topicError && (
            <div id="ai-topic-error" className="rl-field-hint is-error" role="alert">
              {topicError}
            </div>
          )}
        </form>
        <p className="body-sm app-start__status" role="status">
          {loading ? "Digging up your questions…" : ""}
        </p>
        <Attribution source="api" />
      </div>
      <GameArt model="controller" label="3D game controller" className="app-start__art" />
    </section>
  );
}
