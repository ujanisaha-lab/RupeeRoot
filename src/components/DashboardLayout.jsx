import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Menu, X, Users, KeyRound, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import Sidebar from './Sidebar';
import Logo from './Logo';

function HouseholdOnboarding() {
  const { createHousehold, joinHouseholdByCode, logout } = useApp();
  const [mode, setMode] = useState('create');
  const [householdName, setHouseholdName] = useState('My Household');
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'create') {
        if (!householdName.trim()) {
          throw new Error('Enter a household name.');
        }
        await createHousehold(householdName.trim());
      } else {
        if (!inviteCode.trim()) {
          throw new Error('Enter an invitation code.');
        }
        await joinHouseholdByCode(inviteCode.trim());
      }
    } catch (err) {
      setError(err.message || 'Could not complete household setup.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#080808] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Logo size="md" />
          <button
            onClick={logout}
            className="text-xs text-[#A5A5A5] hover:text-[#F5F3EF] transition-colors"
          >
            Log out
          </button>
        </div>

        <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl p-6 md:p-8 shadow-2xl space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#F5F3EF]">
              Set Up Your Household
            </h2>
            <p className="text-xs text-[#A5A5A5] mt-1">
              Create a new family workspace or join an existing one with an invite code.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium border transition-all ${
                mode === 'create'
                  ? 'bg-[#2a2a2a] text-[#F5F3EF] border-[#555]'
                  : 'bg-[#0e0e0e] text-[#A5A5A5] border-[#262626]'
              }`}
            >
              <Plus size={14} />
              Create New
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('join');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium border transition-all ${
                mode === 'join'
                  ? 'bg-[#2a2a2a] text-[#F5F3EF] border-[#555]'
                  : 'bg-[#0e0e0e] text-[#A5A5A5] border-[#262626]'
              }`}
            >
              <KeyRound size={14} />
              Join with Code
            </button>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#241a1a] border border-[#4a3232] text-xs text-[#E0B8B8]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'create' ? (
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                  Household Name
                </label>
                <input
                  type="text"
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                  placeholder="e.g. Saha Family"
                  className="w-full px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl text-sm text-[#F5F3EF] focus:outline-none focus:border-[#555]"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                  Invitation Code
                </label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="RR-XXXXXX"
                  className="w-full px-4 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl text-sm text-[#F5F3EF] uppercase tracking-widest focus:outline-none focus:border-[#555]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[#2a2a2a] hover:bg-[#363636] border border-[#444] text-[#F5F3EF] rounded-xl text-sm font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Users size={15} />
              {submitting
                ? 'Setting up...'
                : mode === 'create'
                ? 'Create Household'
                : 'Join Household'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout() {
  const {
    authenticated,
    authLoading,
    needsHouseholdSetup,
    globalError,
    dismissError,
    dataLoading,
  } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#080808] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#444] border-t-[#F5F3EF] rounded-full animate-spin mx-auto" />
          <p className="text-xs text-[#A5A5A5] uppercase tracking-widest">
            Loading RupeeRoot...
          </p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return <Navigate to="/" replace />;
  }

  if (needsHouseholdSetup) {
    return <HouseholdOnboarding />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0a] via-[#141414] to-[#1e1e1e]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:ml-64">
        <div className="lg:hidden flex items-center justify-between p-4 border-b border-[#222]">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-[#222] transition-colors"
            aria-label="Open menu"
          >
            <Menu size={22} className="text-[#F5F3EF]" />
          </button>
          {dataLoading && (
            <span className="text-[11px] text-[#888]">Syncing...</span>
          )}
        </div>

        <main className="p-4 md:p-6 lg:p-8">
          {globalError && (
            <div className="max-w-6xl mx-auto mb-4 flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#241a1a] border border-[#4a3232] text-xs text-[#E0B8B8]">
              <span>{globalError}</span>
              <button
                onClick={dismissError}
                className="p-1 rounded hover:bg-[#3a2626]"
                aria-label="Dismiss error"
              >
                <X size={14} />
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
