import { SiteHeader } from "./SiteHeader";

export function BoardFallback({
  message = "Stringing the lights…",
  retry = false,
}: {
  message?: string;
  retry?: boolean;
}) {
  return (
    <div className="shell">
      <SiteHeader />
      <div className="panel loading-panel" role="status">
        <p>{message}</p>
        {retry ? (
          <a className="pixel-btn gold" href="/">
            Try again
          </a>
        ) : null}
      </div>
    </div>
  );
}
