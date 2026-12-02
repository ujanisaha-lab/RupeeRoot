import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Logo from '../components/Logo';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { updatePassword } = useApp();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await updatePassword(password);
      setSuccess(true);
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#080808] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <Logo size="lg" />

        <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl p-6 md:p-8 shadow-2xl">
          <h2 className="text-2xl font-bold text-[#F5F3EF] mb-1">
            Reset Password
          </h2>
          <p className="text-[#A5A5A5] text-sm mb-6">
            Choose a new password for your RupeeRoot account
          </p>

          {error && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#241a1a] border border-[#4a3232] text-xs text-[#E0B8B8]">
              {error}
            </div>
          )}

          {success ? (
            <p className="text-sm text-[#E5E3DF]">
              Password updated. Redirecting to your dashboard...
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                  New Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl text-[#F5F3EF] placeholder-[#444] focus:outline-none focus:border-[#555]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl text-[#F5F3EF] placeholder-[#444] focus:outline-none focus:border-[#555]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#2a2a2a] hover:bg-[#363636] border border-[#444] text-[#F5F3EF] rounded-xl font-medium tracking-wide transition-all disabled:opacity-50"
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
