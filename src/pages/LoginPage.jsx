import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import Logo from '../components/Logo';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, sendPasswordReset, authenticated, isCloudMode } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (authenticated) navigate('/dashboard', { replace: true });
  }, [authenticated, navigate]);

  function validate() {
    const errs = {};
    if (!email.trim()) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Enter a valid email';
    if (!password) errs.password = 'Password is required';
    else if (password.length < 6)
      errs.password = 'Password must be at least 6 characters';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading || !validate()) return;
    setLoading(true);
    setAuthError('');
    setResetMessage('');
    try {
      await login({ email: email.trim(), password });
      navigate('/dashboard');
    } catch (err) {
      setAuthError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setAuthError('');
    setResetMessage('');
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setErrors((prev) => ({
        ...prev,
        email: 'Enter your email address above first',
      }));
      return;
    }
    setLoading(true);
    try {
      await sendPasswordReset(email.trim());
      setResetMessage(
        'Password recovery link sent. Check your email inbox.'
      );
    } catch (err) {
      setAuthError(err.message || 'Could not send password recovery email.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-[#475569] hover:text-[#0F172A] transition-colors"
        >
          <ArrowLeft size={18} />
          <span className="text-sm font-medium">Back</span>
        </button>

        <Logo size="lg" />

        <div className="bg-[#FFFFFF] border border-[#E6E0D4] rounded-2xl p-6 md:p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-[#0F172A] mb-1">
            Welcome back
          </h2>
          <p className="text-[#475569] text-sm mb-6">
            {isCloudMode
              ? 'Log in to your RupeeRoot cloud account'
              : 'Log in to your local prototype account'}
          </p>

          {authError && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {authError}
            </div>
          )}

          {resetMessage && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#ECFDF5] border border-[#0F766E]/25 text-xs text-[#0F766E]">
              {resetMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5 uppercase tracking-wider">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E] transition-colors"
              />
              {errors.email && (
                <p className="text-[#DC2626] text-xs mt-1">{errors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-4 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E] transition-colors pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[#DC2626] text-xs mt-1">{errors.password}</p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={loading}
                className="text-xs font-medium text-[#0F766E] hover:underline transition-colors"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] rounded-xl font-semibold text-sm tracking-wide transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              {loading ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <p className="text-center text-sm text-[#475569] mt-6">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-[#0F766E] font-semibold hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
