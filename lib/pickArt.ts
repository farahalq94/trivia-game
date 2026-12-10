import type { ModelName } from "@/components/three/models";

export type Art = { model: ModelName; label: string };

const ART: Record<Exclude<ModelName, "trophy">, Art> = {
  controller: { model: "controller", label: "3D game controller" },
  tetromino: { model: "tetromino", label: "3D aluminium T block" },
  crt: { model: "crt", label: "3D retro CRT television playing Pong" },
  crown: { model: "crown", label: "3D jewelled crown" },
  joystick: { model: "joystick", label: "3D arcade joystick and buttons" },
};

/** Keyword hints, checked in order, for questions from the API. */
const HINTS: [RegExp, keyof typeof ART][] = [
  [/tetris|block|puzzle|minecraft|lego|cube/i, "tetromino"],
  [/pong|atari|television|\btv\b|screen|retro|80s|1970|1980|sport|fifa|tennis/i, "crt"],
  [/king|queen|crown|princess|prince|royal|win|champion|battle|zelda|kingdom|boss/i, "crown"],
  [/arcade|character|npc|mario|sonic|street fighter|fighting|hero|villain|voice|voiced|actor|protagonist|who /i, "joystick"],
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
