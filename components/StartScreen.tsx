import { useRef, useState, type FormEvent } from "react";
import { Attribution } from "./Attribution";
import { GameArt } from "./GameArt";
import { PlayerNameField } from "./PlayerNameField";

type StartScreenProps = {
  gameName: string;
  category: string;
  questionCount: number;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  /** True while the questions are still on their way. */
  loading: boolean;
  onStart: () => void;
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
}: StartScreenProps) {
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!playerName.trim()) {
      setError("✕ Type your name to start.");
      nameRef.current?.focus();
      return;
    }
    onStart();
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
        <p className="body-sm app-start__status" role="status">
          {loading ? "Digging up your questions…" : ""}
        </p>
        <Attribution source="api" />
      </div>
      <GameArt model="controller" label="3D game controller" className="app-start__art" />
    </section>
  );
}
