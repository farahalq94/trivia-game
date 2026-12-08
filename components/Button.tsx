import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  size?: "md" | "sm";
};

/** Pill button with an uppercase label. Use one primary per screen. */
export function Button({ variant = "primary", size = "md", className = "", ...rest }: ButtonProps) {
  const classes = ["rl-btn", `rl-btn--${variant}`, size === "sm" ? "rl-btn--sm" : "", className].filter(Boolean).join(" ");
  return <button type="button" className={classes} {...rest} />;
}
