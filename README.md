# Respawn — Video Games Trivia

**Live:** https://trivia-game-virid-ten.vercel.app

A trivia game for the **Entertainment: Video Games** category, built with Next.js (App Router), TypeScript and three.js, styled with the Relic design system.

- Start page with the game's name and a Start button
- 5 questions, 4 answers each, shuffled into a new order every game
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
| `components/StartScreen.tsx` | Title screen with the Start button |
| `components/GameArt.tsx` | Lazy-loads the 3D scene (browser only) |
| `components/three/Scene3D.tsx` | three.js scene: pedestal, lights, drag/tap/keyboard interaction |
| `components/three/models.ts` | The 3D models: controller, Tetris block, Pong, crown, NPC, trophy |
| `lib/shuffle.ts` | Answer shuffling that never repeats the last game's order |
| `components/QuestionCard.tsx` | Category tag, counter, question and four answers |
| `components/AnswerButton.tsx` | One answer tile with idle / correct / wrong / dimmed states |
| `components/ScoreChip.tsx` | Score pill with +points and streak |
| `components/Progress.tsx` | One segment per question, coloured by outcome |
| `components/ResultsPanel.tsx` | Final score and Play again |
| `components/Stage.tsx`, `components/Button.tsx` | Layout frame and pill button |
| `data/videoGameQuestions.ts` | The local dummy questions; edit or add here |
| `styles/relic-*.css` | Tokens and component styles from the Relic design system |
