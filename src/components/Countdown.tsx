"use client";

import { useEffect, useState } from "react";

export function Countdown({
  endsAt,
  onExpire,
}: {
  endsAt: string;
  onExpire: () => void;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (now !== null && now >= Date.parse(endsAt)) onExpire();
  }, [now, endsAt, onExpire]);

  const label = <span className="countdown-label">until Dec 31, 2027</span>;
  if (now === null) {
    return (
      <p className="countdown">
        {label}
        <span className="countdown-time">--d --h --m --s</span>
      </p>
    );
  }

  const remaining = Math.max(0, Date.parse(endsAt) - now);
  if (remaining === 0) {
    return (
      <p className="countdown over">
        <span className="countdown-label">Season over</span>
        <span className="countdown-time">Final cards</span>
      </p>
    );
  }

  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");

  return (
    <p className="countdown">
      {label}
      <span className="countdown-time">
        {days}d {pad(hours)}h {pad(minutes)}m {pad(seconds)}s
      </span>
    </p>
  );
}
