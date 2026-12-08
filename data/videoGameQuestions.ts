export type TriviaQuestion = {
  question: string;
  options: [string, string, string, string];
  /** Index into options of the right answer. */
  correctIndex: number;
};

export const CATEGORY = {
  name: "Video Games",
  label: "Entertainment · Video Games",
  accent: "var(--neon-magenta)",
  verticalWord: "Arcade",
};

/** Dummy local questions for the Entertainment: Video Games category. */
export const VIDEO_GAME_QUESTIONS: TriviaQuestion[] = [
  {
    question: "Which company created the PlayStation console?",
    options: ["Nintendo", "Sony", "Sega", "Microsoft"],
    correctIndex: 1,
  },
  {
    question: "In Tetris, how many squares make up each falling piece?",
    options: ["3", "5", "4", "6"],
    correctIndex: 2,
  },
  {
    question: "What year was the original Pong arcade game released?",
    options: ["1972", "1980", "1965", "1977"],
    correctIndex: 0,
  },
  {
    question: "Which genre is defined by players being the last one standing?",
    options: ["Roguelike", "Metroidvania", "Rhythm", "Battle royale"],
    correctIndex: 3,
  },
  {
    question: "What does “NPC” stand for in video games?",
    options: ["New Player Challenge", "Non-player character", "Next power-up count", "Network play client"],
    correctIndex: 1,
  },
];

export const POINTS_PER_CORRECT = 100;
