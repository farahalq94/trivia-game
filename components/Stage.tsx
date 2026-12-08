import type { ReactNode } from "react";

type StageProps = {
  children: ReactNode;
  /** One italic serif word along the right edge (the category or round name). */
  verticalWord?: string;
};

/** The Relic device frame: haze backdrop with one stage on it. */
export function Stage({ children, verticalWord }: StageProps) {
  return (
    <div className="rl-haze app-haze">
      <div className="rl-stage app-stage">
        <div className="app-main">{children}</div>
        {verticalWord && (
          <div className="rl-vertical app-vertical" aria-hidden>
            {verticalWord}
          </div>
        )}
      </div>
    </div>
  );
}
