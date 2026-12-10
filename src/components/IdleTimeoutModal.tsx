import { Clock, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useIdleTimeout } from '../hooks/useIdleTimeout';

export default function IdleTimeoutModal() {
  const { isAuthenticated, logout } = useAuth();
  const { showWarning, remainingSeconds, resetTimer } = useIdleTimeout({
    timeoutMs: 30 * 60 * 1000,
    warningMs: 2 * 60 * 1000,
    enabled: isAuthenticated,
    onTimeout: () => {
      logout();
    },
  });

  if (!showWarning) return null;

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#181a1f] p-6 shadow-xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
            <ShieldAlert size={20} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Session Expiring Soon</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Inactivity security policy (ISO 27001 / SOC 2)</p>
          </div>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
          Your session will automatically sign out in{' '}
          <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-600 dark:text-amber-400">
            <Clock size={14} /> {mins}:{String(secs).padStart(2, '0')}
          </span>{' '}
          due to inactivity.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 dark:border-white/15 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5"
          >
            <LogOut size={14} /> Sign Out Now
          </button>
          <button
            type="button"
            onClick={resetTimer}
            className="rounded-md bg-primary px-4 py-2 text-xs font-medium text-white hover:opacity-90"
          >
            Stay Signed In
          </button>
        </div>
      </div>
    </div>
  );
}
