import { useState } from 'react';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

export default function MfaSettingsCard() {
  const { user, refetchUser } = useAuth();
  const [setupData, setSetupData] = useState<{ secret: string; otpAuthUri: string } | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const handleStartSetup = async () => {
    setBusy(true);
    try {
      const res = await api.post('/auth/mfa/setup');
      setSetupData({ secret: res.secret, otpAuthUri: res.otpAuthUri });
    } catch (err: any) {
      toast.error(err?.message || 'Failed to initiate MFA setup');
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async () => {
    setBusy(true);
    try {
      await api.post('/auth/mfa/verify', { code });
      toast.success('Two-Factor Authentication enabled');
      setSetupData(null);
      setCode('');
      await refetchUser();
    } catch (err: any) {
      toast.error(err?.message || 'Invalid verification code');
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    setBusy(true);
    try {
      await api.post('/auth/mfa/disable', { code });
      toast.success('Two-Factor Authentication disabled');
      setCode('');
      await refetchUser();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to disable MFA');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-md border border-gray-200 dark:border-white/10 bg-white dark:bg-[#181a1f] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {user?.mfaEnabled ? <ShieldCheck className="text-emerald-600" size={18} /> : <ShieldOff className="text-amber-500" size={18} />}
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Multi-Factor Authentication (TOTP)</h3>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded ${user?.mfaEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
          {user?.mfaEnabled ? 'Enabled' : 'Disabled'}
        </span>
      </div>

      {!user?.mfaEnabled && !setupData && (
        <button
          type="button"
          disabled={busy}
          onClick={handleStartSetup}
          className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          Configure Authenticator App
        </button>
      )}

      {setupData && (
        <div className="space-y-2 text-xs">
          <p className="text-gray-600 dark:text-gray-300">Add this secret key to Google Authenticator / Authy / 1Password:</p>
          <div className="font-mono bg-gray-100 dark:bg-white/5 p-2 rounded break-all select-all">{setupData.secret}</div>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={6}
              placeholder="Enter 6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-44 rounded border border-gray-300 dark:border-white/15 bg-transparent px-2.5 py-1.5 text-xs font-mono"
            />
            <button
              type="button"
              disabled={busy || code.length !== 6}
              onClick={handleVerify}
              className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
            >
              Verify & Enable
            </button>
          </div>
        </div>
      )}

      {user?.mfaEnabled && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            maxLength={6}
            placeholder="Current 6-digit code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-44 rounded border border-gray-300 dark:border-white/15 bg-transparent px-2.5 py-1.5 text-xs font-mono"
          />
          <button
            type="button"
            disabled={busy || code.length !== 6}
            onClick={handleDisable}
            className="rounded border border-red-300 text-red-600 px-3 py-1.5 text-xs font-medium hover:bg-red-50 disabled:opacity-50"
          >
            Disable MFA
          </button>
        </div>
      )}
    </div>
  );
}
