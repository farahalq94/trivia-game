import { GameArt } from "./GameArt";

type StartScreenProps = {
  gameName: string;
  category: string;
  questionCount: number;
  onStart: () => void;
};

/** Title screen: the game's name, a 3D controller and the Start burst. */
export function StartScreen({ gameName, category, questionCount, onStart }: StartScreenProps) {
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
          {questionCount} questions, four answers each. You see the right answer after every pick, so nothing stays
          buried.
        </p>
        <button type="button" className="rl-burst rl-burst--lg rl-burst--magenta app-start__go" onClick={onStart}>
          Start
        </button>
      </div>
      <GameArt model="controller" label="3D game controller" className="app-start__art" />
    </section>
  );
}
