import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Eye, EyeOff, ArrowLeft, MailCheck } from 'lucide-react';
import Logo from '../components/Logo';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, authenticated } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (authenticated) navigate('/dashboard', { replace: true });
  }, [authenticated, navigate]);

  function validate() {
    const errs = {};
    if (!name.trim()) errs.name = 'Name is required';
    if (!email.trim()) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Enter a valid email';
    if (!password) errs.password = 'Password is required';
    else if (password.length < 6)
      errs.password = 'Password must be at least 6 characters';
    if (password !== confirmPassword)
      errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading || !validate()) return;
    setLoading(true);
    setAuthError('');
    try {
      const result = await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      if (result?.needsEmailVerification) {
        setVerificationSent(true);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setAuthError(err.message || 'Could not create account.');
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
          {verificationSent ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#222] border border-[#383838] flex items-center justify-center mx-auto">
                <MailCheck size={22} className="text-[#F5F3EF]" />
              </div>
              <h2 className="text-xl font-bold text-[#F5F3EF]">
                Verify your email
              </h2>
              <p className="text-sm text-[#A5A5A5] leading-relaxed">
                We sent a verification link to{' '}
                <span className="text-[#F5F3EF] font-medium">{email}</span>.
                Confirm your email address, then log in to access RupeeRoot.
              </p>
              <Link
                to="/login"
                className="inline-block w-full py-3 bg-[#2a2a2a] hover:bg-[#363636] border border-[#444] text-[#F5F3EF] rounded-xl font-medium text-sm transition-all"
              >
                Go to Login
              </Link>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-[#F5F3EF] mb-1">
                Create Account
              </h2>
              <p className="text-[#A5A5A5] text-sm mb-6">
                Start managing your household finances
              </p>

              {authError && (
                <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#241a1a] border border-[#4a3232] text-xs text-[#E0B8B8]">
                  {authError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl text-[#F5F3EF] placeholder-[#444] focus:outline-none focus:border-[#555] transition-colors"
                  />
                  {errors.name && (
                    <p className="text-[#D4A5A5] text-xs mt-1">{errors.name}</p>
                  )}
                </div>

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
                    <p className="text-[#D4A5A5] text-xs mt-1">
                      {errors.email}
                    </p>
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
                      placeholder="Create password"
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
                    <p className="text-[#D4A5A5] text-xs mt-1">
                      {errors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    className="w-full px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl text-[#F5F3EF] placeholder-[#444] focus:outline-none focus:border-[#555] transition-colors"
                  />
                  {errors.confirmPassword && (
                    <p className="text-[#D4A5A5] text-xs mt-1">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-[#2a2a2a] hover:bg-[#363636] border border-[#444] text-[#F5F3EF] rounded-xl font-medium tracking-wide transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Creating account...' : 'Create Account'}
                </button>
              </form>

              <p className="text-center text-sm text-[#A5A5A5] mt-6">
                Already have an account?{' '}
                <Link to="/login" className="text-[#F5F3EF] hover:underline">
                  Log in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
