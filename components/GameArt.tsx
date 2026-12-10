"use client";

import dynamic from "next/dynamic";
import type { ModelName } from "./three/models";

// WebGL only runs in the browser, so the 3D scene skips prerendering and
// loads in its own chunk; a soft glow holds its place meanwhile.
const Scene3D = dynamic(() => import("./three/Scene3D"), {
  ssr: false,
  loading: () => <div className="art3d__placeholder" aria-hidden />,
});

type GameArtProps = {
  model: ModelName;
  label: string;
  /** Show the "drag to spin" hint under the model. */
  hint?: boolean;
  className?: string;
};

/** Interactive 3D round art: a realistic object on a display plinth. */
export function GameArt({ model, label, hint = true, className = "" }: GameArtProps) {
  return (
    <figure className={`art3d ${className}`}>
      <Scene3D model={model} label={label} />
      {hint && <figcaption className="rl-label art3d__hint">Drag to turn · tap to use</figcaption>}
    </figure>
  );
}
