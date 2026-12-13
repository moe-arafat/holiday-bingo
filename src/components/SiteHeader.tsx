import type { ReactNode } from "react";

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="topbar">
      <div className="brand">
        <p className="lights" aria-hidden="true">
          {Array.from({ length: 11 }, (_, index) => (
            <span key={index} />
          ))}
        </p>
        <h1 className="title">Xmas Bingo</h1>
      </div>
      {children}
    </header>
  );
}
