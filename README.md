# Relic — Video Games Trivia

A one-screen trivia game for the **Entertainment: Video Games** category, built with Next.js (App Router) and TypeScript, styled with the Relic design system.

- 5 questions, 4 answers each
- Every tap shows right or wrong straight away (colour + ✓/✕ + the word)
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
| `app/TriviaGame.tsx` | Game state and screen flow |
| `components/QuestionCard.tsx` | Category tag, counter, question and four answers |
| `components/AnswerButton.tsx` | One answer tile with idle / correct / wrong / dimmed states |
| `components/ScoreChip.tsx` | Score pill with +points and streak |
| `components/Progress.tsx` | One segment per question, coloured by outcome |
| `components/ResultsPanel.tsx` | Final score and Play again |
| `components/Stage.tsx`, `components/Button.tsx` | Layout frame and pill button |
| `data/videoGameQuestions.ts` | The local dummy questions; edit or add here |
| `styles/relic-*.css` | Tokens and component styles from the Relic design system |
