/** Where the questions came from; for Open Trivia DB, the credit required by Open Trivia DB's CC BY-SA 4.0 licence. */
export function Attribution({ source }: { source: "api" | "fallback" | "ai" | null }) {
  if (source === "ai") {
    return <p className="body-sm app-credit">Questions written by AI. It can get facts wrong, so trust your own knowledge too.</p>;
  }
  if (source === "fallback") {
    return <p className="body-sm app-credit">Couldn’t reach Open Trivia DB, so this round uses the built-in questions.</p>;
  }
  return (
    <p className="body-sm app-credit">
      Questions from{" "}
      <a href="https://opentdb.com" target="_blank" rel="noreferrer">
        Open Trivia DB
      </a>
      , licensed{" "}
      <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
        CC BY-SA 4.0
      </a>
      .
    </p>
  );
}
