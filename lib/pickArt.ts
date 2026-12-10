import type { ModelName } from "@/components/three/models";

export type Art = { model: ModelName; label: string };

const ART: Record<Exclude<ModelName, "trophy">, Art> = {
  controller: { model: "controller", label: "3D game controller" },
  tetromino: { model: "tetromino", label: "3D Tetris-style T block" },
  pong: { model: "pong", label: "3D paddles and ball bouncing between them" },
  crown: { model: "crown", label: "3D jewelled crown" },
  npc: { model: "npc", label: "3D blocky character with an exclamation mark above its head" },
};

/** Keyword hints, checked in order, for questions from the API. */
const HINTS: [RegExp, keyof typeof ART][] = [
  [/tetris|block|puzzle|minecraft|lego|cube/i, "tetromino"],
  [/pong|arcade|atari|ball|tennis|sport|fifa|racing|kart/i, "pong"],
  [/king|queen|crown|princess|prince|royal|win|champion|battle|zelda|kingdom|boss/i, "crown"],
  [/character|npc|mario|link|sonic|hero|villain|voice|voiced|actor|protagonist|who /i, "npc"],
  [/console|nintendo|playstation|xbox|sega|controller|released|company|developer|publisher/i, "controller"],
];

const ROTATION = Object.keys(ART) as (keyof typeof ART)[];

/**
 * Choose 3D art for each question in a round: a keyword match when one
 * fits, otherwise the next unused model, so a round rarely repeats one.
 */
export function pickArt(questions: string[]): Art[] {
  const used = new Set<string>();
  return questions.map((q, i) => {
    const hinted = HINTS.find(([re, name]) => re.test(q) && !used.has(name))?.[1];
    const name = hinted ?? ROTATION.find((n) => !used.has(n)) ?? ROTATION[i % ROTATION.length];
    used.add(name);
    if (used.size === ROTATION.length) used.clear();
    return ART[name];
  });
}
