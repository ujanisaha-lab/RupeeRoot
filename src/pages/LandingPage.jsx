import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  ArrowRight,
  ShieldCheck,
  PieChart,
  Users,
  Sparkles,
  Sun,
  Moon,
  Globe,
} from 'lucide-react';
import { LANGUAGES } from '../i18n/translations';
import Logo from '../components/Logo';

const FEATURE_HIGHLIGHTS = [
  {
    icon: Users,
    titleKey: 'landing.feature1Title',
    descKey: 'landing.feature1Desc',
  },
  {
    icon: PieChart,
    titleKey: 'landing.feature2Title',
    descKey: 'landing.feature2Desc',
  },
  {
    icon: ShieldCheck,
    titleKey: 'landing.feature3Title',
    descKey: 'landing.feature3Desc',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const {
    authenticated,
    preferences,
    toggleTheme,
    language,
    updatePreferences,
    t,
  } = useApp();
  const isDark = preferences?.theme === 'dark';

  React.useEffect(() => {
    if (authenticated) navigate('/dashboard', { replace: true });
  }, [authenticated, navigate]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#0F172A] relative overflow-hidden flex flex-col">
      {/* Subtle warm radial glow */}
      <div
        className="absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full opacity-35 pointer-events-none blur-3xl"
        style={{ background: 'radial-gradient(circle, #D1FAE5 0%, transparent 70%)' }}
      />

      {/* Top navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-12 py-5 max-w-7xl w-full mx-auto">
        <Logo size="md" />
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFFFF] border border-[#E6E0D4]">
            <Globe size={14} className="text-[#0F766E]" />
            <select
              value={language}
              onChange={(e) => updatePreferences({ language: e.target.value })}
              aria-label="Language"
              className="bg-transparent text-xs font-semibold text-[#0F172A] focus:outline-none cursor-pointer"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full bg-[#FFFFFF] hover:bg-[#F3EFE6] border border-[#E6E0D4] text-[#0F172A] transition-all"
            title={isDark ? 'Switch to Warm Ivory Light' : 'Switch to Obsidian Dark'}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            onClick={() => navigate('/login')}
            className="px-4 sm:px-5 py-2 bg-[#FFFFFF] hover:bg-[#F3EFE6] text-[#0F172A] text-xs sm:text-sm font-semibold rounded-full border border-[#E6E0D4] transition-all"
          >
            {t('landing.login')}
          </button>
          <button
            onClick={() => navigate('/register')}
            className="px-4 sm:px-5 py-2 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-xs sm:text-sm font-semibold rounded-full shadow-sm transition-all"
          >
            {t('landing.createAccount')}
          </button>
        </div>
      </nav>

      {/* Hero section */}
      <div className="relative z-10 flex-1 flex flex-col justify-between max-w-7xl w-full mx-auto px-6 md:px-12 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center py-8 lg:py-12">
          {/* Left column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ECFDF5] border border-[#0F766E]/20 text-xs font-semibold text-[#0F766E]">
              <Sparkles size={13} />
              {t('landing.badge')}
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-[#0F172A] leading-[1.02] tracking-tight">
              {t('landing.headlinePrefix')}{' '}
              <span className="text-[#0F766E]">{t('landing.headlineAccent')}</span>
            </h1>

            <p className="text-sm sm:text-base text-[#475569] max-w-lg leading-relaxed">
              {t('landing.description')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => navigate('/register')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-sm font-semibold rounded-full shadow-md transition-all hover:scale-[1.01]"
              >
                {t('landing.getStarted')}
                <ArrowRight size={16} />
              </button>
              <button
                onClick={() => navigate('/login')}
                className="px-6 py-3.5 bg-[#FFFFFF] hover:bg-[#F3EFE6] text-[#0F172A] text-sm font-semibold rounded-full border border-[#E6E0D4] transition-all"
              >
                {t('landing.openDemo')}
              </button>
            </div>
          </div>

          {/* Right column: Refined Ivory & Emerald Dashboard Preview */}
          <div className="lg:col-span-6 flex items-center justify-center lg:justify-end">
            <div className="relative w-full max-w-lg">
              <div className="bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] shadow-xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-[#F3EFE6] border-b border-[#E6E0D4]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]" />
                  </div>
                  <span className="text-[10px] font-semibold tracking-widest uppercase text-[#64748B]">
                    RupeeRoot · Family Overview
                  </span>
                  <span className="text-[10px] font-bold text-[#0F766E]">
                    INR ₹
                  </span>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold tracking-wide text-[#0F172A] uppercase">
                        FAMILY OVERVIEW (NOV)
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Household monthly summary
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-lg bg-[#0F766E] text-[10px] font-semibold text-[#FAF7F2]">
                      + QUICK ADD
                    </span>
                  </div>

                  <div className="bg-[#FAF7F2] rounded-xl border border-[#E6E0D4] p-3.5 space-y-2.5">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-[#64748B] font-semibold">
                          Total
                        </p>
                        <p className="text-xs font-bold text-[#0F172A]">
                          ₹45,000
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-[#64748B] font-semibold">
                          Spent
                        </p>
                        <p className="text-xs font-bold text-[#0F172A]">
                          ₹18,500
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-[#64748B] font-semibold">
                          Remaining
                        </p>
                        <p className="text-xs font-bold text-[#0F766E]">
                          ₹26,500
                        </p>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-[#E6E0D4] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0F766E]"
                        style={{ width: '41%' }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="bg-[#FAF7F2] rounded-xl border border-[#E6E0D4] p-3 space-y-1.5">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-[#475569]">
                        Wallets
                      </p>
                      <div className="flex justify-between text-[10px] font-semibold text-[#0F172A]">
                        <span>UPI</span>
                        <span>₹12.5k</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-[#64748B]">
                        <span>Cash</span>
                        <span>₹8.0k</span>
                      </div>
                    </div>

                    <div className="bg-[#FAF7F2] rounded-xl border border-[#E6E0D4] p-3 space-y-1.5">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-[#475569]">
                        Categories
                      </p>
                      <div className="h-1.5 bg-[#E6E0D4] rounded-full overflow-hidden">
                        <div className="h-full w-4/5 bg-[#0F766E]" />
                      </div>
                      <div className="h-1.5 bg-[#E6E0D4] rounded-full overflow-hidden">
                        <div className="h-full w-3/5 bg-[#0F172A]" />
                      </div>
                      <div className="h-1.5 bg-[#E6E0D4] rounded-full overflow-hidden">
                        <div className="h-full w-2/5 bg-[#14B8A6]" />
                      </div>
                    </div>

                    <div className="bg-[#FAF7F2] rounded-xl border border-[#E6E0D4] p-3 space-y-1.5">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-[#475569]">
                        Family
                      </p>
                      <div className="flex justify-between text-[10px] font-semibold text-[#0F172A]">
                        <span>You</span>
                        <span>₹25k</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-[#64748B]">
                        <span>Partner</span>
                        <span>₹20k</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating mobile Quick Add card */}
              <div className="hidden sm:block absolute -left-8 -bottom-4 w-32 bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] shadow-lg p-3 -rotate-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-[#0F766E]">
                  Quick Add
                </p>
                <p className="text-sm font-extrabold text-[#0F172A] mt-0.5">
                  ₹1,250
                </p>
                <p className="text-[10px] text-[#64748B] mt-1">
                  Groceries · UPI
                </p>
                <div className="mt-2 py-1 rounded-lg bg-[#0F766E] text-center text-[9px] font-semibold text-[#FAF7F2]">
                  Logged
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Three Feature Highlights */}
        <div className="mt-8 pt-8 border-t border-[#E6E0D4] grid grid-cols-1 md:grid-cols-3 gap-4">
          {FEATURE_HIGHLIGHTS.map(({ icon: Icon, titleKey, descKey }) => (
            <div
              key={titleKey}
              className="bg-[#FFFFFF] border border-[#E6E0D4] hover:border-[#0F766E]/35 rounded-2xl p-5 shadow-xs transition-all duration-200"
            >
              <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] border border-[#0F766E]/15 flex items-center justify-center mb-3.5">
                <Icon size={18} className="text-[#0F766E]" />
              </div>
              <h3 className="text-sm font-bold text-[#0F172A] mb-1.5">
                {t(titleKey)}
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                {t(descKey)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
