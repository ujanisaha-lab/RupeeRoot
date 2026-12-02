import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  LogOut,
  Trash2,
  User,
  Coins,
  Download,
  Upload,
  RotateCcw,
  Check,
  CloudUpload,
} from 'lucide-react';
import { CURRENCY_CONFIG } from '../utils/helpers';

export default function SettingsPage() {
  const {
    isCloudMode,
    user,
    logout,
    updateUserProfile,
    preferences,
    updatePreferences,
    transactions,
    budget,
    family,
    wallets,
    hasLocalDataToMigrate,
    migrateLocalData,
    resetDemoData,
    importBackupData,
  } = useApp();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileSaved, setProfileSaved] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setErrorMessage('Name and email cannot be empty.');
      return;
    }
    setErrorMessage('');
    try {
      await updateUserProfile({ name: name.trim(), email: email.trim() });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2000);
    } catch (err) {
      setErrorMessage(err.message || 'Could not save profile.');
    }
  }

  async function handleMigrateLocal() {
    if (migrating) return;
    setMigrating(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await migrateLocalData();
      setStatusMessage(
        `Migrated ${res?.migratedTransactions ?? 0} new transaction(s), budget, and wallets to Supabase safely without duplicates.`
      );
    } catch (err) {
      setErrorMessage(err.message || 'Migration failed.');
    } finally {
      setMigrating(false);
    }
  }

  function handleExportBackup() {
    const backup = {
      app: 'RupeeRoot',
      exportedAt: new Date().toISOString(),
      preferences,
      budget,
      family,
      wallets,
      transactions,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rupeeroot-backup-${
      new Date().toISOString().split('T')[0]
    }.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Backup exported as JSON.');
  }

  function handleImportBackup(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        importBackupData(parsed);
        setErrorMessage('');
        setStatusMessage('Backup restored successfully.');
      } catch {
        setStatusMessage('');
        setErrorMessage(
          'Invalid backup file. Please select a valid RupeeRoot JSON backup.'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleResetDemo() {
    if (
      window.confirm(
        'Reset local transactions, budgets, and family to default demo data?'
      )
    ) {
      resetDemoData();
      setErrorMessage('');
      setStatusMessage('Demo data restored.');
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  async function handleClearData() {
    if (
      window.confirm(
        'Are you sure? This will clear your browser LocalStorage data and log you out.'
      )
    ) {
      localStorage.clear();
      await logout();
      navigate('/');
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-[#1a1a1a]/85 backdrop-blur-sm rounded-3xl border border-[#2c2c2c] shadow-2xl overflow-hidden">
        <div className="p-5 md:p-7 border-b border-[#2a2a2a] flex items-center justify-between">
          <div>
            <h1
              className="text-xl md:text-2xl font-bold text-[#F5F3EF] tracking-wide"
              style={{
                fontFamily: "'Impact', 'Arial Black', sans-serif",
                letterSpacing: '0.05em',
              }}
            >
              SETTINGS
            </h1>
            <p className="text-xs text-[#A5A5A5] mt-1">
              Manage your profile, currency preference, and data backups
            </p>
          </div>
          <span className="text-[11px] px-3 py-1 rounded-full bg-[#242424] border border-[#383838] text-[#D0CECA]">
            {isCloudMode ? 'Supabase Cloud' : 'Local Prototype'}
          </span>
        </div>

        <div className="p-5 md:p-7 space-y-5">
          {/* Cloud Migration Banner */}
          {isCloudMode && hasLocalDataToMigrate && (
            <div className="bg-[#212121]/80 rounded-2xl border border-[#383838] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
                  LocalStorage Data Detected
                </h3>
                <p className="text-xs text-[#A5A5A5] mt-1">
                  Safely copy your existing local transactions, budget, and wallets into your Supabase household without duplicates.
                </p>
              </div>
              <button
                type="button"
                onClick={handleMigrateLocal}
                disabled={migrating}
                className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 bg-[#F5F3EF] hover:bg-[#E0DDD7] text-[#080808] text-xs font-semibold rounded-xl transition-all disabled:opacity-50"
              >
                <CloudUpload size={15} />
                {migrating ? 'Migrating...' : 'Migrate Local Data'}
              </button>
            </div>
          )}

          {/* Profile Editing */}
          <form
            onSubmit={handleSaveProfile}
            className="bg-[#212121]/80 rounded-2xl border border-[#323232] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User size={17} className="text-[#999]" />
                <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
                  Profile
                </h3>
              </div>
              {profileSaved && (
                <span className="inline-flex items-center gap-1 text-xs text-[#E5E3DF]">
                  <Check size={13} />
                  Saved
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#888] uppercase tracking-wider mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#121212] border border-[#2e2e2e] rounded-xl text-sm text-[#F5F3EF] focus:outline-none focus:border-[#555]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#888] uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#121212] border border-[#2e2e2e] rounded-xl text-sm text-[#F5F3EF] focus:outline-none focus:border-[#555]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2 bg-[#2a2a2a] hover:bg-[#363636] border border-[#444] rounded-xl text-xs font-medium text-[#F5F3EF] transition-all"
            >
              Update Profile
            </button>
          </form>

          {/* Currency Preferences */}
          <div className="bg-[#212121]/80 rounded-2xl border border-[#323232] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Coins size={17} className="text-[#999]" />
              <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
                Currency Preference
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Object.values(CURRENCY_CONFIG).map((curr) => {
                const active = (preferences?.currency || 'INR') === curr.code;
                return (
                  <button
                    key={curr.code}
                    type="button"
                    onClick={() => updatePreferences({ currency: curr.code })}
                    className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-all ${
                      active
                        ? 'bg-[#2e2e2e] text-[#F5F3EF] border-[#555]'
                        : 'bg-[#141414] text-[#A5A5A5] border-[#282828] hover:border-[#444]'
                    }`}
                  >
                    {curr.code} ({curr.symbol})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Data Export & Backup */}
          <div className="bg-[#212121]/80 rounded-2xl border border-[#323232] p-5 space-y-3">
            <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
              Data Export & Backup
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleExportBackup}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#161616] hover:bg-[#242424] border border-[#2c2c2c] hover:border-[#444] rounded-xl text-xs font-medium text-[#F5F3EF] transition-all"
              >
                <Download size={15} className="text-[#A5A5A5]" />
                Export JSON Backup
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#161616] hover:bg-[#242424] border border-[#2c2c2c] hover:border-[#444] rounded-xl text-xs font-medium text-[#F5F3EF] transition-all"
              >
                <Upload size={15} className="text-[#A5A5A5]" />
                Restore Local Backup
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </div>

            {statusMessage && (
              <p className="text-xs text-[#D0CECA]">{statusMessage}</p>
            )}
            {errorMessage && (
              <p className="text-xs text-[#D4A5A5]">{errorMessage}</p>
            )}
          </div>

          {/* Account & Data Management */}
          <div className="bg-[#212121]/80 rounded-2xl border border-[#323232] p-5 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider mb-1">
              Account & Data Management
            </h3>
            {!isCloudMode && (
              <button
                onClick={handleResetDemo}
                className="w-full flex items-center gap-3 px-4 py-3 bg-[#161616] hover:bg-[#242424] border border-[#282828] hover:border-[#444] rounded-xl text-sm text-[#D0CECA] transition-all"
              >
                <RotateCcw size={16} className="text-[#999]" />
                Reset to Demo Data
              </button>
            )}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 bg-[#161616] hover:bg-[#242424] border border-[#282828] hover:border-[#444] rounded-xl text-sm text-[#F5F3EF] transition-all"
            >
              <LogOut size={16} className="text-[#A5A5A5]" />
              Log out
            </button>
            <button
              onClick={handleClearData}
              className="w-full flex items-center gap-3 px-4 py-3 bg-[#161616] hover:bg-[#241c1c] border border-[#282828] hover:border-[#4a3535] rounded-xl text-sm text-[#D4A5A5] transition-all"
            >
              <Trash2 size={16} />
              Clear local browser cache
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
