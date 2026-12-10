import { useState } from 'react';
import logo from '../assets/BumbleERPLogo.png';
import { AlertCircle, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import FunkyLoader from '../components/ui/FunkyLoader';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth, type User } from '../contexts/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaStep, setMfaStep] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fcf9fb] relative overflow-hidden">
      <div className="relative z-10 w-full max-w-[440px] px-6">
        {errorMsg && (
          <div className="mb-4 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg shadow-sm">
            <AlertCircle size={18} />
            <span className="text-sm font-medium">{errorMsg}</span>
          </div>
        )}

        <div className="mb-8 flex items-center justify-center gap-3">
          <img src={logo} alt="Incident Management Logo" className="w-14 h-14 object-contain shadow-md rounded-sm" />
          <span className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">Incident Management Portal</span>
        </div>

        <div className="w-full bg-white/90 backdrop-blur-xl rounded-2xl shadow-xl shadow-primary/5 border border-gray-100 p-8 sm:p-10">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-semibold text-gray-900">Sign in to your account</h1>
            <div className="w-12 h-[3px] bg-primary mx-auto mt-4 mb-3 rounded-full"></div>
            <p className="text-sm text-gray-500 mt-2">
              {mfaStep ? 'Enter the 6-digit code from your authenticator app' : 'Enter your credentials below to continue'}
            </p>
          </div>

          <form
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              setIsLoading(true);
              setErrorMsg(null);
              try {
                const payload: any = { email, password };
                if (mfaStep && mfaCode.trim()) payload.mfaCode = mfaCode.trim();

                const response = await api.post('/auth/login', payload);
                if (response?.mfaRequired) {
                  setMfaStep(true);
                  return;
                }

                const userData: User = {
                  id: response.id || '',
                  username: response.username,
                  email,
                  roles: response.roles || [],
                  organizationId: response.organizationId || null,
                  organizationName: response.organizationName || null,
                  companyId: response.companyId || null,
                  companyName: response.companyName || null,
                  effectivePermissions: response.effectivePermissions || [],
                  profilePhotoId: response.profilePhotoId || null,
                  companyLogoId: response.companyLogoId || null,
                  mfaEnabled: !!response.mfaEnabled
                };

                login(userData);
                sessionStorage.setItem('showWelcomeToast', 'true');

                if (userData.roles.includes('ROLE_SUPER_ADMIN')) {
                  navigate('/superadmin/organizations');
                } else if (userData.roles.includes('ROLE_COMPANY_ADMIN')) {
                  navigate('/companydashboard');
                } else if (userData.roles.includes('ROLE_EMPLOYEE')) {
                  navigate('/employeedashboard');
                } else {
                  navigate('/orgdashboard');
                }
              } catch (err: any) {
                setErrorMsg(err?.message || 'Invalid email or password.');
              } finally {
                setIsLoading(false);
              }
            }}
          >
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 flex">
                Email address <span className="text-primary ml-1">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-gray-900 bg-white"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 flex">
                Password <span className="text-primary ml-1">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-gray-900 bg-white"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {mfaStep && (
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                  <ShieldCheck size={16} className="text-emerald-600" /> Authenticator Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="123456"
                  className="w-full px-4 py-3 rounded-xl border border-emerald-300 focus:border-emerald-500 font-mono text-center tracking-widest text-lg outline-none text-gray-900 bg-white"
                  required
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary hover:opacity-90 text-white font-semibold py-3 px-4 rounded-xl transition-all shadow-lg disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <FunkyLoader variant="inline" />
                  Signing in...
                </div>
              ) : mfaStep ? 'VERIFY & SIGN IN' : 'SIGN IN'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
