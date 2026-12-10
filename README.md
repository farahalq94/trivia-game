# Arcade Quiz — Video Games Trivia

**Live:** https://trivia-game-virid-ten.vercel.app

A trivia game for the **Entertainment: Video Games** category, built with Next.js (App Router), TypeScript and three.js, styled with the Relic design system.

- Start page with the game's name, a player name field (required, remembered in the browser) and a Start button
- Your name labels the score chip and the results screen
- 10 easy questions per game, loaded live from [Open Trivia DB](https://opentdb.com) (category 15, Entertainment: Video Games, ~400 easy questions)
- 4 answers each, shuffled into a new order every game
- "Question 2 of 5" so you always know where you are
- Every tap shows right or wrong straight away (colour + ✓/✕ + the word); after a wrong pick the right answer is marked until you press Next
- Interactive 3D art for each question: drag to spin, tap to make it move
- Score always visible top-right, with a streak badge from 2 in a row
- Final score and a **Play again** button at the end

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Structure

| Path | What |
| --- | --- |
| `app/TriviaGame.tsx` | Game state and screen flow (start → play → results) |
| `components/StartScreen.tsx` | Title screen with the name field and Start button |
| `components/PlayerNameField.tsx` | Player name input (Relic Input) with its error line |
| `lib/usePlayerName.ts` | Remembers the player's name in `localStorage` |
| `components/GameArt.tsx` | Lazy-loads the 3D scene (browser only) |
| `components/three/Scene3D.tsx` | three.js scene: display plinth, studio lights and shadows, drag/tap/keyboard interaction |
| `components/three/models.ts` | The 3D models: controller, aluminium T block, CRT TV playing Pong, crown, arcade joystick, trophy |
| `lib/shuffle.ts` | Answer shuffling that never repeats the last game's order |
| `components/QuestionCard.tsx` | Category tag, counter, question and four answers |
| `components/AnswerButton.tsx` | One answer tile with idle / correct / wrong / dimmed states |
| `components/ScoreChip.tsx` | Score pill with +points and streak |
| `components/Progress.tsx` | One segment per question, coloured by outcome |
| `components/ResultsPanel.tsx` | Final score and Play again |
| `components/Stage.tsx`, `components/Button.tsx` | Layout frame and pill button |
| `data/videoGameQuestions.ts` | Game settings and the built-in fallback questions |
| `styles/relic-*.css` | Tokens and component styles from the Relic design system |

## Questions: Open Trivia DB

`lib/opentdb.ts` calls `https://opentdb.com/api.php?amount=10&category=15&difficulty=easy&type=multiple&encode=url3986` from the browser. Amount and difficulty are set by `QUESTIONS_PER_GAME` and `QUESTION_DIFFICULTY` in `data/videoGameQuestions.ts`.

- **No repeats:** a session token (kept in `localStorage`, renewed after ~5 hours) stops the API serving the same question twice; when every question has been seen it resets the token.
- **Rate limit:** the API allows one request per IP every 5 seconds. Requests are spaced to fit, and a rate-limited call is retried. It runs in the browser rather than on the server so each player uses their own allowance.
- **Prefetching:** `lib/useQuestionSource.ts` loads the next game's questions while you play, so Start and Play again are usually instant.
- **Fallback:** if the API can't be reached, the round uses the built-in questions in `data/videoGameQuestions.ts` and says so.
- **3D art:** `lib/pickArt.ts` matches each question to a model by keyword (Tetris → block, Pong → CRT TV, Mario → joystick, …), otherwise rotates through them.

Questions from Open Trivia DB are licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); the game credits them on the start and results screens.
