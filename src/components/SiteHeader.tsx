import type { ReactNode } from "react";
import { ThemePicker } from "./ThemePicker";

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="topbar">
      <div className="brand">
        <p className="lights" aria-hidden="true">
          {Array.from({ length: 11 }, (_, index) => (
            <span key={index} />
          ))}
        </p>
        <h1 className="title">2027 Bingo</h1>
      </div>
      <div className="topbar-tools">
        <ThemePicker />
        {children}
      </div>
    </header>
  );
}
