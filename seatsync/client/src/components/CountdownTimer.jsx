import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

export default function CountdownTimer({ expiresAt, onExpire }) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000))
  );

  useEffect(() => {
    const calcRemaining = () =>
      Math.max(
        0,
        Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)
      );

    setSecondsLeft(calcRemaining());

    const timer = setInterval(() => {
      const next = calcRemaining();
      setSecondsLeft(next);
      if (next <= 0) {
        clearInterval(timer);
        if (onExpire) onExpire();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [expiresAt, onExpire]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const isUrgent = secondsLeft <= 60;

  return (
    <div
      className={`flex items-center justify-between rounded-xs border px-3.5 py-2.5 text-xs ${
        isUrgent
          ? "border-velvet/70 bg-velvet/15 text-[#f6b8b3]"
          : "border-brass/45 bg-brass/10 text-brass-bright"
      }`}
    >
      <span className="flex items-center gap-2 font-mono tracking-[0.14em] uppercase">
        <Clock className="h-3.5 w-3.5" />
        Hold Expires In
      </span>
      <span className="font-mono text-base font-bold tabular-nums">
        {mins}:{secs}
      </span>
    </div>
  );
}
