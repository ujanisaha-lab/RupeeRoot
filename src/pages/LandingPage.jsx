import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Hexagon,
  Calculator,
  Search,
  User,
  PenTool,
  ArrowRight,
  ShieldCheck,
  PieChart,
  Users,
} from 'lucide-react';
import Logo from '../components/Logo';

const FEATURE_HIGHLIGHTS = [
  {
    icon: Users,
    title: 'Household Clarity',
    description:
      'Track shared expenses, individual contributions, and balances across every family member in one place.',
  },
  {
    icon: PieChart,
    title: 'Category Guardrails',
    description:
      'Set monthly budgets and per-category caps with early warnings before overspending happens.',
  },
  {
    icon: ShieldCheck,
    title: 'UPI & Cash Unified',
    description:
      'Log digital UPI transfers and everyday cash spends in seconds with instant budget recalculation.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { authenticated } = useApp();

  React.useEffect(() => {
    if (authenticated) navigate('/dashboard', { replace: true });
  }, [authenticated, navigate]);

  return (
    <div className="min-h-screen bg-[#080808] relative overflow-hidden flex flex-col">
      {/* Subtle desk texture overlay */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      {/* Top navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-12 py-5 max-w-7xl w-full mx-auto">
        <Logo size="md" />
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/register')}
            className="px-4 sm:px-5 py-2 bg-[#2a2a2a] hover:bg-[#363636] text-[#F5F3EF] text-xs sm:text-sm font-medium rounded-full border border-[#444] shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-[1.02]"
          >
            CREATE ACCOUNT
          </button>
          <button
            onClick={() => navigate('/login')}
            className="px-4 sm:px-5 py-2 bg-[#141414] hover:bg-[#242424] text-[#A5A5A5] hover:text-[#F5F3EF] text-xs sm:text-sm font-medium rounded-full border border-[#333] transition-all duration-300 hover:border-[#555]"
          >
            Log in
          </button>
        </div>
      </nav>

      {/* Hero workspace section */}
      <div className="relative z-10 flex-1 flex flex-col justify-between max-w-7xl w-full mx-auto px-6 md:px-12 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center py-6 lg:py-10">
          {/* Left side - illustration, headline, description, CTA */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
            {/* Concentric user illustration + decorative workspace icons */}
            <div className="relative w-full max-w-sm mx-auto lg:mx-0 pt-4">
              <div className="absolute -top-2 left-2">
                <div className="w-12 h-12 bg-[#161616] border border-[#2f2f2f] rounded-2xl flex items-center justify-center shadow-xl rotate-[-6deg]">
                  <Hexagon size={22} className="text-[#777]" />
                </div>
              </div>

              <div className="flex items-center justify-center py-4">
                <div className="relative">
                  <div className="w-44 h-44 md:w-52 md:h-52 rounded-full border border-[#1f1f1f] flex items-center justify-center">
                    <div className="w-32 h-32 md:w-40 md:h-40 rounded-full border border-[#2a2a2a] flex items-center justify-center">
                      <div className="w-22 h-22 md:w-28 md:h-28 rounded-full bg-gradient-to-br from-[#2a2a2a] to-[#141414] border border-[#383838] flex items-center justify-center shadow-2xl">
                        <User size={40} className="text-[#777] md:w-12 md:h-12" />
                      </div>
                    </div>
                  </div>

                  <div className="absolute -top-2 -right-2 w-10 h-10 bg-[#161616] border border-[#2f2f2f] rounded-xl flex items-center justify-center shadow-lg rotate-[12deg]">
                    <Calculator size={16} className="text-[#777]" />
                  </div>
                  <div className="absolute -bottom-1 -right-4 w-9 h-9 bg-[#161616] border border-[#2f2f2f] rounded-xl flex items-center justify-center shadow-lg rotate-[-8deg]">
                    <Search size={14} className="text-[#777]" />
                  </div>
                  <div className="absolute top-1/2 -left-6 w-8 h-8 bg-[#161616] border border-[#2f2f2f] rounded-lg flex items-center justify-center shadow-lg rotate-[6deg]">
                    <PenTool size={13} className="text-[#666]" />
                  </div>
                </div>
              </div>
            </div>

            {/* Headline, product description & Get Started CTA */}
            <div className="space-y-5">
              <h1
                className="text-4xl sm:text-5xl md:text-6xl font-black text-[#F5F3EF] leading-[0.95] tracking-tight"
                style={{
                  fontFamily:
                    "'Impact', 'Arial Black', 'Haettenschweiler', sans-serif",
                  textShadow: '2px 2px 4px rgba(0,0,0,0.5)',
                  letterSpacing: '-0.02em',
                }}
              >
                TAKE
                <br />
                CONTROL
                <br />
                OF YOUR
                <br />
                <span className="text-[#888]">MONEY</span>
              </h1>

              <p className="text-sm sm:text-base text-[#A5A5A5] max-w-lg leading-relaxed">
                RupeeRoot brings individuals and families onto a single calm,
                monochromatic workspace—track UPI and cash spends, enforce
                category budgets, and split household finances without clutter.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#F5F3EF] hover:bg-[#E0DDD7] text-[#080808] text-sm font-semibold rounded-full shadow-xl transition-all duration-300 hover:scale-[1.02]"
                >
                  Get Started
                  <ArrowRight size={16} />
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="px-6 py-3.5 bg-[#161616] hover:bg-[#222] text-[#F5F3EF] text-sm font-medium rounded-full border border-[#333] transition-all duration-300"
                >
                  Open Demo Account
                </button>
              </div>
            </div>
          </div>

          {/* Right side - Refined monochromatic dashboard preview */}
          <div className="lg:col-span-6 flex items-center justify-center lg:justify-end">
            <div className="relative w-full max-w-lg">
              {/* Laptop frame */}
              <div className="bg-[#121212] rounded-t-2xl border border-[#2f2f2f] border-b-0 shadow-2xl overflow-hidden">
                {/* Browser chrome */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-[#0c0c0c] border-b border-[#222]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#3a3a3a]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2a2a2a]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2a2a2a]" />
                  </div>
                  <span className="text-[10px] tracking-widest uppercase text-[#666]">
                    rupeeroot / family overview
                  </span>
                  <span className="text-[10px] text-[#555]">INR ₹</span>
                </div>

                {/* Mini Family Overview preview */}
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-bold tracking-wider text-[#F5F3EF] uppercase">
                        FAMILY OVERVIEW (NOV)
                      </p>
                      <p className="text-[11px] text-[#777]">
                        Household monthly summary
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#242424] border border-[#383838] text-[10px] font-medium text-[#F5F3EF]">
                      + QUICK ADD
                    </span>
                  </div>

                  {/* Budget bar preview */}
                  <div className="bg-[#181818] rounded-xl border border-[#282828] p-3.5 space-y-2">
                    <div className="grid grid-cols-3 gap-2 text-left">
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-[#666]">
                          Total
                        </p>
                        <p className="text-xs font-semibold text-[#F5F3EF]">
                          ₹45,000
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-[#666]">
                          Spent
                        </p>
                        <p className="text-xs font-semibold text-[#D0CECA]">
                          ₹18,500
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-[#666]">
                          Remaining
                        </p>
                        <p className="text-xs font-semibold text-[#A5A5A5]">
                          ₹26,500
                        </p>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-[#0e0e0e] rounded-full overflow-hidden border border-[#262626]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: '41%',
                          background: 'linear-gradient(90deg, #555, #A5A5A5)',
                        }}
                      />
                    </div>
                  </div>

                  {/* 3 mini cards */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="bg-[#181818] rounded-xl border border-[#282828] p-3 space-y-1.5">
                      <p className="text-[9px] uppercase tracking-wider text-[#888]">
                        Wallets
                      </p>
                      <div className="flex justify-between text-[10px] text-[#D0CECA]">
                        <span>UPI</span>
                        <span>₹12.5k</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-[#888]">
                        <span>Cash</span>
                        <span>₹8.0k</span>
                      </div>
                    </div>

                    <div className="bg-[#181818] rounded-xl border border-[#282828] p-3 space-y-1.5">
                      <p className="text-[9px] uppercase tracking-wider text-[#888]">
                        Categories
                      </p>
                      <div className="h-1.5 bg-[#2a2a2a] rounded-full overflow-hidden">
                        <div className="h-full w-4/5 bg-[#BDBBB6]" />
                      </div>
                      <div className="h-1.5 bg-[#2a2a2a] rounded-full overflow-hidden">
                        <div className="h-full w-3/5 bg-[#858380]" />
                      </div>
                      <div className="h-1.5 bg-[#2a2a2a] rounded-full overflow-hidden">
                        <div className="h-full w-2/5 bg-[#5A5956]" />
                      </div>
                    </div>

                    <div className="bg-[#181818] rounded-xl border border-[#282828] p-3 space-y-1.5">
                      <p className="text-[9px] uppercase tracking-wider text-[#888]">
                        Family
                      </p>
                      <div className="flex justify-between text-[10px] text-[#D0CECA]">
                        <span>You</span>
                        <span>₹25k</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-[#888]">
                        <span>Partner</span>
                        <span>₹20k</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {/* Laptop base */}
              <div className="h-3.5 bg-[#1c1c1c] rounded-b-xl border border-t-0 border-[#2f2f2f] mx-[-12px]" />

              {/* Floating smartphone preview */}
              <div className="hidden sm:block absolute -left-8 -bottom-3 w-28 bg-[#0f0f0f] rounded-2xl border border-[#333] shadow-2xl p-2.5 rotate-[-4deg]">
                <div className="w-8 h-1 bg-[#262626] rounded-full mx-auto mb-2" />
                <p className="text-[8px] uppercase tracking-wider text-[#777]">
                  Quick Add
                </p>
                <p className="text-xs font-semibold text-[#F5F3EF] mt-0.5">
                  ₹1,250
                </p>
                <div className="mt-2 space-y-1">
                  <div className="h-4 rounded bg-[#1b1b1b] border border-[#292929] px-1.5 flex items-center text-[8px] text-[#999]">
                    Groceries · UPI
                  </div>
                  <div className="h-4 rounded bg-[#282828] flex items-center justify-center text-[8px] text-[#F5F3EF]">
                    Save
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Three Feature Highlights */}
        <div className="mt-8 pt-8 border-t border-[#1c1c1c] grid grid-cols-1 md:grid-cols-3 gap-4">
          {FEATURE_HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="bg-[#111]/90 border border-[#222] hover:border-[#333] rounded-2xl p-5 transition-all duration-300"
            >
              <div className="w-9 h-9 rounded-xl bg-[#1c1c1c] border border-[#2e2e2e] flex items-center justify-center mb-3.5">
                <Icon size={17} className="text-[#D0CECA]" />
              </div>
              <h3 className="text-sm font-semibold text-[#F5F3EF] tracking-wide mb-1.5">
                {title}
              </h3>
              <p className="text-xs text-[#A5A5A5] leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
