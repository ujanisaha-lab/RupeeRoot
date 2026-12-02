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
  Sun,
  Moon,
  Globe,
} from 'lucide-react';
import { CURRENCY_CONFIG } from '../utils/helpers';
import { LANGUAGES } from '../i18n/translations';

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
    language,
    t,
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
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#E6E0D4] shadow-sm overflow-hidden">
        <div className="p-5 md:p-7 border-b border-[#E6E0D4] flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#0F172A] tracking-tight">
              {t('settings.title')}
            </h1>
            <p className="text-xs text-[#475569] mt-1">
              {t('settings.subtitle')}
            </p>
          </div>
          <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#0F766E]/20 text-[#0F766E]">
            {isCloudMode ? 'Supabase Cloud' : 'Local Prototype'}
          </span>
        </div>

        <div className="p-5 md:p-7 space-y-5">
          {isCloudMode && hasLocalDataToMigrate && (
            <div className="bg-[#ECFDF5] rounded-2xl border border-[#0F766E]/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  LocalStorage Data Detected
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  Safely copy your existing local transactions, budget, and wallets into your Supabase household without duplicates.
                </p>
              </div>
              <button
                type="button"
                onClick={handleMigrateLocal}
                disabled={migrating}
                className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-xs font-semibold rounded-xl transition-all disabled:opacity-50"
              >
                <CloudUpload size={15} />
                {migrating ? 'Migrating...' : 'Migrate Local Data'}
              </button>
            </div>
          )}

          <form
            onSubmit={handleSaveProfile}
            className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User size={17} className="text-[#0F766E]" />
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  Profile
                </h3>
              </div>
              {profileSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">
                  <Check size={13} />
                  Saved
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase tracking-wider mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2 bg-[#0F766E] hover:bg-[#0D655E] rounded-xl text-xs font-semibold text-[#FAF7F2] transition-all"
            >
              Update Profile
            </button>
          </form>

          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-3">
            <div className="flex items-center gap-2">
              {preferences?.theme === 'dark' ? (
                <Moon size={17} className="text-[#0F766E]" />
              ) : (
                <Sun size={17} className="text-[#0F766E]" />
              )}
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                Appearance
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => updatePreferences({ theme: 'light' })}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
                  (preferences?.theme || 'light') === 'light'
                    ? 'bg-[#ECFDF5] text-[#0F766E] border-[#0F766E]/40'
                    : 'bg-[#FFFFFF] text-[#475569] border-[#E6E0D4]'
                }`}
              >
                <Sun size={14} />
                Warm Ivory (Light)
              </button>
              <button
                type="button"
                onClick={() => updatePreferences({ theme: 'dark' })}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
                  preferences?.theme === 'dark'
                    ? 'bg-[#ECFDF5] text-[#0F766E] border-[#0F766E]/40'
                    : 'bg-[#FFFFFF] text-[#475569] border-[#E6E0D4]'
                }`}
              >
                <Moon size={14} />
                Obsidian (Dark)
              </button>
            </div>
          </div>

          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Globe size={17} className="text-[#0F766E]" />
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                {t('settings.language')}
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {LANGUAGES.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => updatePreferences({ language: lang.code })}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all text-left ${
                      active
                        ? 'bg-[#ECFDF5] text-[#0F766E] border-[#0F766E]/40'
                        : 'bg-[#FFFFFF] text-[#475569] border-[#E6E0D4] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="font-bold">{lang.nativeName}</div>
                    <div className="text-[10px] opacity-75">{lang.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Coins size={17} className="text-[#0F766E]" />
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                {t('settings.currency')}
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
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
                      active
                        ? 'bg-[#ECFDF5] text-[#0F766E] border-[#0F766E]/40'
                        : 'bg-[#FFFFFF] text-[#475569] border-[#E6E0D4] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {curr.code} ({curr.symbol})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
              Data Export &amp; Backup
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleExportBackup}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#FFFFFF] hover:bg-[#F3EFE6] border border-[#E6E0D4] rounded-xl text-xs font-semibold text-[#0F172A] transition-all"
              >
                <Download size={15} className="text-[#0F766E]" />
                Export JSON Backup
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#FFFFFF] hover:bg-[#F3EFE6] border border-[#E6E0D4] rounded-xl text-xs font-semibold text-[#0F172A] transition-all"
              >
                <Upload size={15} className="text-[#0F766E]" />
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
              <p className="text-xs font-medium text-[#0F766E]">{statusMessage}</p>
            )}
            {errorMessage && (
              <p className="text-xs font-medium text-[#DC2626]">{errorMessage}</p>
            )}
          </div>

          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-2.5">
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-1">
              Account &amp; Data Management
            </h3>
            {!isCloudMode && (
              <button
                onClick={handleResetDemo}
                className="w-full flex items-center gap-3 px-4 py-3 bg-[#FFFFFF] hover:bg-[#F3EFE6] border border-[#E6E0D4] rounded-xl text-sm font-medium text-[#0F172A] transition-all"
              >
                <RotateCcw size={16} className="text-[#0F766E]" />
                Reset to Demo Data
              </button>
            )}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 bg-[#FFFFFF] hover:bg-[#F3EFE6] border border-[#E6E0D4] rounded-xl text-sm font-medium text-[#0F172A] transition-all"
            >
              <LogOut size={16} className="text-[#475569]" />
              Log out
            </button>
            <button
              onClick={handleClearData}
              className="w-full flex items-center gap-3 px-4 py-3 bg-[#FFFFFF] hover:bg-[#FEF2F2] border border-[#E6E0D4] hover:border-[#FECACA] rounded-xl text-sm font-medium text-[#DC2626] transition-all"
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
