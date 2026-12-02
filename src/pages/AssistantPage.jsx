import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  Target,
  TrendingUp,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeFinancialHealth } from '../utils/healthScore';
import {
  buildFinancialContext,
  generateAssistantReply,
  generateSavingsCoachPlan,
} from '../utils/aiFinanceEngine';

const QUICK_PROMPTS = [
  'Analyze my spending this month',
  'Where can I cut costs to save more?',
  'How is my budget looking?',
  'Explain my Financial Health score',
  'Compare my UPI vs Cash spending',
];

export default function AssistantPage() {
  const {
    totalIncome,
    totalExpenses,
    budget,
    expensesByCategory,
    transactions,
    goals,
    goalContributions,
    wallets,
    family,
    language,
    formatMoney,
    contributeToGoal,
  } = useApp();

  const [activeTab, setActiveTab] = useState('assistant');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [engineUsed, setEngineUsed] = useState('Local Data Engine');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask me anything about your household spending, budget limits, UPI vs. Cash mix, or Financial Health score. Every answer is grounded in your real RupeeRoot data.',
    },
  ]);

  const [coachTip, setCoachTip] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);

  const health = useMemo(
    () =>
      computeFinancialHealth({
        totalIncome,
        totalExpenses,
        budget,
        expensesByCategory,
        goals,
        goalContributions,
      }),
    [totalIncome, totalExpenses, budget, expensesByCategory, goals, goalContributions]
  );

  const ctx = useMemo(
    () =>
      buildFinancialContext({
        totalIncome,
        totalExpenses,
        budget,
        expensesByCategory,
        transactions,
        goals,
        wallets,
        family,
        health,
      }),
    [
      totalIncome,
      totalExpenses,
      budget,
      expensesByCategory,
      transactions,
      goals,
      wallets,
      family,
      health,
    ]
  );

  const coachPlan = useMemo(
    () => generateSavingsCoachPlan({ ctx }),
    [ctx]
  );

  async function askAssistant(promptText) {
    const clean = String(promptText || '').trim();
    if (!clean || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'assistant',
          question: clean,
          contextSummary: ctx,
          language,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.reply) {
          setEngineUsed('Gemini Cloud AI');
          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: 'assistant', text: data.reply },
          ]);
          return;
        }
      }
    } catch {
      // Fallback to deterministic local engine
    } finally {
      setLoading(false);
    }

    setEngineUsed('Local Data Engine');
    const localReply = generateAssistantReply({
      question: clean,
      ctx,
      formatMoney,
    });
    setMessages((prev) => [
      ...prev,
      { id: `a-${Date.now()}`, role: 'assistant', text: localReply },
    ]);
  }

  async function handleGenerateAiCoachNote() {
    if (coachLoading) return;
    setCoachLoading(true);
    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'coach',
          question:
            'Give a personalized 3-step daily and weekly savings plan for our household goals.',
          contextSummary: ctx,
          language,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.reply) {
          setEngineUsed('Gemini Cloud AI');
          setCoachTip(data.reply);
          return;
        }
      }
    } catch {
      // Fallback
    } finally {
      setCoachLoading(false);
    }

    setEngineUsed('Local Data Engine');
    setCoachTip(
      `Based on your ${formatMoney(coachPlan.monthlySurplus)} monthly surplus, saving ${formatMoney(coachPlan.recommendedDaily)}/day (${formatMoney(coachPlan.recommendedWeekly)}/week) keeps your household on track without straining your ${formatMoney(ctx.monthlyBudget)} budget.`
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#E6E0D4] shadow-sm overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-5 md:p-7 border-b border-[#E6E0D4] gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#0F172A] tracking-tight">
              AI FINANCIAL ASSISTANT &amp; COACH
            </h1>
            <p className="text-xs text-[#475569] mt-1">
              Data-grounded spending Q&amp;A and personalized daily/weekly savings plans
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#0F766E]/20 text-[#0F766E]">
            <Sparkles size={12} />
            {engineUsed}
          </span>
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-2 px-5 md:px-7 pt-5 pb-3 border-b border-[#E6E0D4] bg-[#FAF7F2]/50">
          <button
            type="button"
            onClick={() => setActiveTab('assistant')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
              activeTab === 'assistant'
                ? 'bg-[#0F766E] text-[#FAF7F2] border-[#0F766E]'
                : 'bg-[#FFFFFF] text-[#475569] border-[#E6E0D4]'
            }`}
          >
            <Bot size={14} />
            AI Financial Assistant
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('coach')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
              activeTab === 'coach'
                ? 'bg-[#0F766E] text-[#FAF7F2] border-[#0F766E]'
                : 'bg-[#FFFFFF] text-[#475569] border-[#E6E0D4]'
            }`}
          >
            <Target size={14} />
            AI Savings Coach
          </button>
        </div>

        {activeTab === 'assistant' ? (
          <div className="p-5 md:p-7 space-y-5">
            {/* Quick prompts */}
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => askAssistant(p)}
                  className="px-3 py-1.5 rounded-full bg-[#FAF7F2] hover:bg-[#ECFDF5] border border-[#E6E0D4] text-xs font-medium text-[#0F172A] hover:text-[#0F766E] transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Chat history */}
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${
                    m.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#0F766E] text-[#FAF7F2]'
                        : 'bg-[#FAF7F2] border border-[#E6E0D4] text-[#0F172A]'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl px-4 py-3 text-xs bg-[#FAF7F2] border border-[#E6E0D4] text-[#64748B]">
                    Analyzing your household finances...
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askAssistant(question);
              }}
              className="flex gap-2.5 pt-2 border-t border-[#E6E0D4]"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about your expenses, budgets, or savings..."
                className="flex-1 px-4 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-sm font-semibold rounded-xl disabled:opacity-50"
              >
                <Send size={15} />
                Ask
              </button>
            </form>
          </div>
        ) : (
          <div className="p-5 md:p-7 space-y-5">
            {/* Recommended Pace Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Safe Monthly Capacity
                </p>
                <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
                  {formatMoney(coachPlan.safeMonthlyCapacity)}
                </p>
              </div>
              <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Recommended Daily Save
                </p>
                <p className="text-2xl font-extrabold text-[#0F766E] mt-1">
                  {formatMoney(coachPlan.recommendedDaily)}
                </p>
              </div>
              <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Recommended Weekly Save
                </p>
                <p className="text-2xl font-extrabold text-[#0F766E] mt-1">
                  {formatMoney(coachPlan.recommendedWeekly)}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#ECFDF5] border border-[#0F766E]/20">
              <div className="text-xs text-[#0F172A] leading-relaxed">
                {coachTip ||
                  'Generate a personalized coaching note tailored to your current surplus, expenses, and active goals.'}
              </div>
              <button
                type="button"
                onClick={handleGenerateAiCoachNote}
                disabled={coachLoading}
                className="shrink-0 inline-flex items-center gap-2 px-4 py-2 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-xs font-semibold rounded-xl disabled:opacity-50"
              >
                <TrendingUp size={14} />
                {coachLoading ? 'Generating...' : 'Generate Coaching Plan'}
              </button>
            </div>

            {/* Per-goal completion estimates */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                Goal Completion Estimates
              </h3>
              {coachPlan.goalPlans.map((g) => (
                <div
                  key={g.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-[#FAF7F2] border border-[#E6E0D4] rounded-2xl"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{g.title}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Remaining: {formatMoney(g.remaining)} · Recommended:{' '}
                      <span className="font-semibold text-[#0F766E]">
                        {formatMoney(g.recommendedDaily)}/day
                      </span>{' '}
                      or {formatMoney(g.recommendedWeekly)}/week
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E6E0D4] text-[#0F172A]">
                      {g.remaining === 0
                        ? 'Completed'
                        : `Est. ~${g.estWeeks} wk (${g.estDays}d)`}
                    </span>
                    {g.remaining > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          contributeToGoal({
                            goalId: g.id,
                            amount: Math.min(g.recommendedDaily, g.remaining),
                            source: 'manual',
                            note: 'AI Coach daily step',
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-xs font-semibold"
                      >
                        <Plus size={12} />
                        Save {formatMoney(Math.min(g.recommendedDaily, g.remaining))}
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {coachPlan.goalPlans.length === 0 && (
                <p className="text-xs text-[#64748B] text-center py-6">
                  Create a savings goal in Goals to see personalized completion estimates.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
