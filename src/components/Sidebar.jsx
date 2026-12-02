import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  PiggyBank,
  Target,
  BarChart2,
  Sparkles,
  Users,
  Settings,
  LogOut,
  Sun,
  Moon,
  Globe,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LANGUAGES } from '../i18n/translations';
import Logo from './Logo';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, key: 'nav.dashboard' },
  { to: '/transactions', icon: Receipt, key: 'nav.transactions' },
  { to: '/budgets', icon: PiggyBank, key: 'nav.budgets' },
  { to: '/goals', icon: Target, key: 'nav.goals' },
  { to: '/reports', icon: BarChart2, key: 'nav.reports' },
  { to: '/assistant', icon: Sparkles, key: 'nav.assistant' },
  { to: '/family', icon: Users, key: 'nav.family' },
  { to: '/settings', icon: Settings, key: 'nav.settings' },
];

export default function Sidebar({ isOpen, onClose }) {
  const {
    logout,
    activeHousehold,
    user,
    preferences,
    toggleTheme,
    language,
    updatePreferences,
    t,
  } = useApp();
  const navigate = useNavigate();
  const isDark = preferences?.theme === 'dark';

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-[#FFFFFF] border-r border-[#E6E0D4] z-50 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="p-5 border-b border-[#E6E0D4]">
            <Logo size="md" />
            {activeHousehold?.name && (
              <p className="text-[11px] font-medium text-[#64748B] mt-2 truncate">
                {t('nav.household')}: <span className="text-[#0F172A]">{activeHousehold.name}</span>
              </p>
            )}
          </div>

          <nav className="flex-1 py-4 px-3 space-y-1">
            {navItems.map(({ to, icon: Icon, key }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-[#ECFDF5] text-[#0F766E] border border-[#0F766E]/20 shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#FAF7F2]'
                  }`
                }
              >
                <Icon size={18} />
                {t(key)}
              </NavLink>
            ))}
          </nav>

          <div className="p-3 border-t border-[#E6E0D4] space-y-2">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E6E0D4]">
              <Globe size={14} className="text-[#0F766E] shrink-0" />
              <select
                value={language}
                onChange={(e) => updatePreferences({ language: e.target.value })}
                aria-label={t('nav.language')}
                className="flex-1 bg-transparent text-xs font-semibold text-[#0F172A] focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.name})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center justify-between w-full px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:text-[#0F172A] hover:bg-[#FAF7F2] border border-[#E6E0D4] transition-all"
            >
              <span className="flex items-center gap-2.5">
                {isDark ? <Sun size={15} /> : <Moon size={15} />}
                {isDark ? 'Warm Ivory Light' : 'Obsidian Dark'}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#0F766E]">
                {isDark ? 'On' : 'Off'}
              </span>
            </button>
            {user?.name && (
              <div className="px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E6E0D4]">
                <p className="text-xs font-semibold text-[#0F172A] truncate">
                  {user.name}
                </p>
                <p className="text-[11px] text-[#64748B] truncate">
                  {user.email}
                </p>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-sm font-medium text-[#475569] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-all"
            >
              <LogOut size={18} />
              {t('nav.logout')}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
