import type { Difficulty } from "@/lib/opentdb";
import type { Art } from "@/lib/pickArt";

export type TriviaQuestion = {
  question: string;
  /** The right answer. */
  answer: string;
  /** Three wrong answers. */
  wrong: string[];
  difficulty?: Difficulty;
  /** 3D art shown beside this question. */
  art: Art;
};

export const GAME_NAME = "Respawn";
export const QUESTIONS_PER_GAME = 5;
export const POINTS_PER_CORRECT = 100;

export const CATEGORY = {
  name: "Video Games",
  label: "Entertainment · Video Games",
  accent: "var(--neon-magenta)",
  verticalWord: "Arcade",
};

/**
 * Built-in questions, used only when Open Trivia DB can't be reached
 * (offline, or the API is down).
 */
export const FALLBACK_QUESTIONS: TriviaQuestion[] = [
  {
    question: "Which company created the PlayStation console?",
    answer: "Sony",
    wrong: ["Nintendo", "Sega", "Microsoft"],
    difficulty: "easy",
    art: { model: "controller", label: "3D game controller" },
  },
  {
    question: "In Tetris, how many squares make up each falling piece?",
    answer: "4",
    wrong: ["3", "5", "6"],
    difficulty: "easy",
    art: { model: "tetromino", label: "3D Tetris-style T block" },
  },
  {
    question: "What year was the original Pong arcade game released?",
    answer: "1972",
    wrong: ["1980", "1965", "1977"],
    difficulty: "medium",
    art: { model: "pong", label: "3D paddles and ball bouncing between them" },
  },
  {
    question: "Which genre is defined by players being the last one standing?",
    answer: "Battle royale",
    wrong: ["Roguelike", "Metroidvania", "Rhythm"],
    difficulty: "easy",
    art: { model: "crown", label: "3D jewelled crown" },
  },
  {
    question: "What does “NPC” stand for in video games?",
    answer: "Non-player character",
    wrong: ["New Player Challenge", "Next power-up count", "Network play client"],
    difficulty: "easy",
    art: { model: "npc", label: "3D blocky character with an exclamation mark above its head" },
  },
];
