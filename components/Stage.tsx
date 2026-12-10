import type { ReactNode } from "react";

type StageProps = {
  children: ReactNode;
  /** Round art beside the content (right edge on desktop, top on phones). */
  aside?: ReactNode;
};

/** The Relic device frame: haze backdrop with one stage on it. */
export function Stage({ children, aside }: StageProps) {
  return (
    <div className="rl-haze app-haze">
      <div className={`rl-stage app-stage ${aside ? "has-aside" : ""}`}>
        <div className="app-main">{children}</div>
        {aside && <div className="app-aside">{aside}</div>}
      </div>
    </div>
  );
}
