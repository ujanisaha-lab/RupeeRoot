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
    <div className="min-h-screen bg-[#080808] flex items-center justify-center p-4 relative">
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      <div className="w-full max-w-md relative z-10">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-[#A5A5A5] hover:text-[#F5F3EF] mb-8 transition-colors"
        >
          <ArrowLeft size={18} />
          <span className="text-sm">Back</span>
        </button>

        <div className="mb-8">
          <Logo size="lg" />
        </div>

        <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl p-6 md:p-8 shadow-2xl">
          <h2 className="text-2xl font-bold text-[#F5F3EF] mb-1">
            Welcome back
          </h2>
          <p className="text-[#A5A5A5] text-sm mb-6">
            {isCloudMode
              ? 'Log in to your RupeeRoot cloud account'
              : 'Log in to your local prototype account'}
          </p>

          {authError && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#241a1a] border border-[#4a3232] text-xs text-[#E0B8B8]">
              {authError}
            </div>
          )}

          {resetMessage && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#1e1e1e] border border-[#3a3a3a] text-xs text-[#E5E3DF]">
              {resetMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl text-[#F5F3EF] placeholder-[#444] focus:outline-none focus:border-[#555] transition-colors"
              />
              {errors.email && (
                <p className="text-[#D4A5A5] text-xs mt-1">{errors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl text-[#F5F3EF] placeholder-[#444] focus:outline-none focus:border-[#555] transition-colors pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#555] hover:text-[#999] transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[#D4A5A5] text-xs mt-1">{errors.password}</p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={loading}
                className="text-xs text-[#A5A5A5] hover:text-[#F5F3EF] transition-colors"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#2a2a2a] hover:bg-[#363636] border border-[#444] text-[#F5F3EF] rounded-xl font-medium tracking-wide transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <p className="text-center text-sm text-[#A5A5A5] mt-6">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-[#F5F3EF] hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
