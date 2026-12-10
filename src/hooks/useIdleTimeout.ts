import { useEffect, useRef, useState, useCallback } from 'react';

interface UseIdleTimeoutOptions {
  timeoutMs?: number;
  warningMs?: number;
  enabled: boolean;
  onTimeout: () => void;
}

/**
 * AUD-017 (ISO A.8.5 / SOC 2 CC6.1):
 * Tracks user activity and displays a 2-minute countdown warning before clean session logout
 * after 30 minutes of inactivity.
 */
export function useIdleTimeout({
  timeoutMs = 30 * 60 * 1000,
  warningMs = 2 * 60 * 1000,
  enabled,
  onTimeout,
}: UseIdleTimeoutOptions) {
  const [showWarning, setShowWarning] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(Math.floor(warningMs / 1000));
  const lastActivityRef = useRef<number>(Date.now());
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  const resetTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
    setShowWarning(false);
    setRemainingSeconds(Math.floor(warningMs / 1000));
  }, [warningMs]);

  useEffect(() => {
    if (!enabled) {
      setShowWarning(false);
      return;
    }

    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    const handleActivity = () => {
      if (!showWarning) {
        lastActivityRef.current = Date.now();
      }
    };

    events.forEach((ev) => window.addEventListener(ev, handleActivity, { passive: true }));

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = timeoutMs - elapsed;

      if (remaining <= 0) {
        window.clearInterval(interval);
        setShowWarning(false);
        onTimeoutRef.current();
      } else if (remaining <= warningMs) {
        setShowWarning(true);
        setRemainingSeconds(Math.max(1, Math.ceil(remaining / 1000)));
      }
    }, 1000);

    return () => {
      window.clearInterval(interval);
      events.forEach((ev) => window.removeEventListener(ev, handleActivity));
    };
  }, [enabled, timeoutMs, warningMs, showWarning]);

  return { showWarning, remainingSeconds, resetTimer };
}
