"use client";

import { buildRecap, recapDay } from "@/lib/recap";
import type { GamePayload } from "@/lib/types";

export function YearRecap({ game }: { game: GamePayload }) {
  const months = buildRecap(game.cards);
  const { moe, hyeiin } = game.cards;

  return (
    <details className="panel year-recap">
      <summary>Year so far</summary>
      <p className="recap-totals">
        {moe.displayName}: {moe.markedCount} done · {hyeiin.displayName}: {hyeiin.markedCount} done
      </p>
      {months.length === 0 ? (
        <p className="hint">Finished goals show up here with the day they were done.</p>
      ) : (
        months.map((month) => (
          <section key={month.key} className="recap-month" aria-label={month.label}>
            <h3>
              {month.label}
              <span className="recap-count">
                {moe.displayName} {month.counts.moe} · {hyeiin.displayName} {month.counts.hyeiin}
              </span>
            </h3>
            <ol>
              {month.entries.map((entry) => (
                <li key={`${entry.userId}-${entry.doneAt}-${entry.text}`} data-player={entry.userId}>
                  <span className="recap-day">{recapDay(entry.doneAt)}</span>
                  <span className="recap-who">{entry.displayName}</span>
                  <span className="recap-text">{entry.text}</span>
                </li>
              ))}
            </ol>
          </section>
        ))
      )}
      <p className="recap-backup">
        <a className="pixel-btn ghost" href="/api/export" download>
          Download a backup
        </a>
      </p>
    </details>
  );
}
