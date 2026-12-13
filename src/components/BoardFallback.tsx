import { SiteHeader } from "./SiteHeader";

export function BoardFallback({
  message = "Stringing the lights…",
}: {
  message?: string;
}) {
  return (
    <div className="shell">
      <SiteHeader />
      <p className="panel loading-panel" role="status">
        {message}
      </p>
    </div>
  );
}
