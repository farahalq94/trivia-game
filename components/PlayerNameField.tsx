import { forwardRef } from "react";

export const MAX_NAME_LENGTH = 16;

type PlayerNameFieldProps = {
  value: string;
  onChange: (value: string) => void;
  /** Error to show under the field, starting with ✕; null when valid. */
  error: string | null;
};

/** Glass text field (Relic Input) for the player's name, with its label and error line. */
export const PlayerNameField = forwardRef<HTMLInputElement, PlayerNameFieldProps>(function PlayerNameField(
  { value, onChange, error },
  ref,
) {
  return (
    <div className="app-name">
      <label htmlFor="player-name" className="rl-label app-name__label">
        Player name
      </label>
      <div className={`rl-input app-name__field ${error ? "is-error" : ""}`}>
        <input
          ref={ref}
          id="player-name"
          name="player-name"
          type="text"
          placeholder="Type your name"
          autoComplete="nickname"
          spellCheck={false}
          maxLength={MAX_NAME_LENGTH}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "player-name-error" : undefined}
        />
      </div>
      {error && (
        <div id="player-name-error" className="rl-field-hint is-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
});
