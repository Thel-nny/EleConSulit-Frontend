import { useEffect, useState } from "react";

/**
 * Seconds left before something may be done again (e.g. "Resend code in 42s").
 * Starts at `initial`; call restart(n) to count down from n again. 0 = allowed now.
 */
export function useCountdown(initial: number) {
  const [left, setLeft] = useState(initial);

  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  return { left, restart: setLeft };
}
