import type { ReactNode } from "react";

type StageProps = {
  children: ReactNode;
  /** Round art beside the content (right edge on desktop, top on phones). */
  aside?: ReactNode;
  /** One italic serif word along the right edge (the category or round name). */
  verticalWord?: string;
};

/** The Relic device frame: haze backdrop with one stage on it. */
export function Stage({ children, aside, verticalWord }: StageProps) {
  return (
    <div className="rl-haze app-haze">
      <div className={`rl-stage app-stage ${aside ? "has-aside" : ""}`}>
        <div className="app-main">{children}</div>
        {aside && (
          <div className="app-aside">
            {verticalWord && (
              <div className="rl-vertical app-vertical" aria-hidden>
                {verticalWord}
              </div>
            )}
            {aside}
          </div>
        )}
      </div>
    </div>
  );
}
