import React, { useState, useMemo } from 'react';
import {
  Target,
  Plus,
  Trash2,
  Sparkles,
  Trophy,
  Users,
  Calendar,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/helpers';

const CHALLENGES = [
  {
    id: 'chal-30',
    title: '30-Day ₹50 Daily Micro-Save',
    targetAmount: 1500,
    cadence: 'daily',
    suggestedContribution: 50,
    challengeType: '30-Day Micro-Save',
    description: 'Save ₹50 every day for 30 days to build a ₹1,500 habit.',
  },
  {
    id: 'chal-weekend',
    title: 'Weekend No-Impulse Jar',
    targetAmount: 4000,
    cadence: 'weekly',
    suggestedContribution: 500,
    challengeType: 'Weekend Discipline',
    description: 'Redirect ₹500 each weekend from impulse spends into savings.',
  },
  {
    id: 'chal-emergency',
    title: 'Family Festival & Gift Buffer',
    targetAmount: 15000,
    cadence: 'monthly',
    suggestedContribution: 2500,
    challengeType: 'Festival Buffer',
    description: 'Set aside ₹2,500 monthly with family for upcoming celebrations.',
  },
];

export default function GoalsPage() {
  const {
    goals,
    goalContributions,
    addGoal,
    removeGoal,
    contributeToGoal,
    totalSaved,
    roundUpSuggestions,
    family,
    formatMoney,
  } = useApp();

  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [cadence, setCadence] = useState('monthly');
  const [suggestedContribution, setSuggestedContribution] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [isShared, setIsShared] = useState(true);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [depositGoalId, setDepositGoalId] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositMemberId, setDepositMemberId] = useState(family[0]?.id || '');
  const [depositNote, setDepositNote] = useState('');

  const [roundUpGoalId, setRoundUpGoalId] = useState(goals[0]?.id || '');
  const [appliedRoundUps, setAppliedRoundUps] = useState({});

  const activeGoals = goals.filter((g) => g.status !== 'completed');
  const completedGoals = goals.filter((g) => g.status === 'completed');
  const totalAvailableRoundUp = roundUpSuggestions.reduce(
    (s, r) => (appliedRoundUps[r.transactionId] ? s : s + r.roundUpAmount),
    0
  );

  const goalTitleById = useMemo(
    () =>
      goals.reduce((acc, g) => {
        acc[g.id] = g.title;
        return acc;
      }, {}),
    [goals]
  );

  const memberNameById = useMemo(
    () =>
      family.reduce((acc, m) => {
        acc[m.id] = m.name;
        return acc;
      }, {}),
    [family]
  );

  async function handleCreateGoal(e) {
    e.preventDefault();
    if (submitting) return;
    if (!title.trim() || !targetAmount || Number(targetAmount) <= 0) {
      setFormError('Enter a goal title and a valid target amount.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      await addGoal({
        title: title.trim(),
        targetAmount: Number(targetAmount),
        cadence,
        suggestedContribution: Number(suggestedContribution) || 0,
        targetDate,
        isShared,
      });
      setTitle('');
      setTargetAmount('');
      setSuggestedContribution('');
      setTargetDate('');
      setCreating(false);
    } catch (err) {
      setFormError(err.message || 'Could not create goal.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStartChallenge(chal) {
    if (submitting) return;
    setSubmitting(true);
    try {
      await addGoal({
        title: chal.title,
        targetAmount: chal.targetAmount,
        cadence: chal.cadence,
        suggestedContribution: chal.suggestedContribution,
        isShared: chal.cadence === 'monthly',
        challengeType: chal.challengeType,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDepositSubmit(e, goalId) {
    e.preventDefault();
    if (submitting || !depositAmount || Number(depositAmount) <= 0) return;
    setSubmitting(true);
    try {
      await contributeToGoal({
        goalId,
        amount: Number(depositAmount),
        memberId: depositMemberId || family[0]?.id,
        source: 'manual',
        note: depositNote.trim() || 'Manual deposit',
      });
      setDepositGoalId(null);
      setDepositAmount('');
      setDepositNote('');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApplyRoundUp(item) {
    const targetId = roundUpGoalId || goals[0]?.id;
    if (!targetId || submitting) return;
    setSubmitting(true);
    try {
      await contributeToGoal({
        goalId: targetId,
        amount: item.roundUpAmount,
        memberId: family[0]?.id,
        source: 'round_up',
        note: `Round-up from ${item.description}`,
      });
      setAppliedRoundUps((prev) => ({ ...prev, [item.transactionId]: true }));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#E6E0D4] shadow-sm overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-5 md:p-7 border-b border-[#E6E0D4] gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#0F172A] tracking-tight">
              MICRO-SAVINGS &amp; GOALS
            </h1>
            <p className="text-xs text-[#475569] mt-1">
              Build daily, weekly, and monthly savings habits with round-ups and shared family goals
            </p>
          </div>
          <button
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-sm font-semibold rounded-xl transition-all shadow-sm"
          >
            <Plus size={16} />
            New Savings Goal
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="p-5 md:p-7 border-b border-[#E6E0D4] bg-[#FAF7F2]/50">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] p-4">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Total Saved
              </p>
              <p className="text-2xl font-extrabold text-[#0F766E] mt-1">
                {formatMoney(totalSaved)}
              </p>
            </div>
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] p-4">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Active Goals
              </p>
              <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
                {activeGoals.length}
              </p>
            </div>
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] p-4">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Completed
              </p>
              <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
                {completedGoals.length}
              </p>
            </div>
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] p-4">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Round-Up Potential
              </p>
              <p className="text-2xl font-extrabold text-[#0F766E] mt-1">
                {formatMoney(totalAvailableRoundUp)}
              </p>
            </div>
          </div>
        </div>

        {/* Create Goal Form */}
        {creating && (
          <form
            onSubmit={handleCreateGoal}
            className="p-5 md:p-7 border-b border-[#E6E0D4] bg-[#FAF7F2] space-y-4"
          >
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
              Create Custom Financial Goal
            </h3>
            {formError && (
              <p className="text-xs text-[#DC2626]">{formError}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Goal title (e.g. Home Laptop)"
                className="px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
              <input
                type="number"
                min="1"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="Target amount"
                className="px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value)}
                className="px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
              >
                <option value="daily">Daily Micro-Save</option>
                <option value="weekly">Weekly Save</option>
                <option value="monthly">Monthly Save</option>
                <option value="flexible">Flexible</option>
              </select>
              <input
                type="number"
                min="0"
                value={suggestedContribution}
                onChange={(e) => setSuggestedContribution(e.target.value)}
                placeholder="Step amount (e.g. 500)"
                className="px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-xs font-medium text-[#475569]">
                  <Calendar size={14} className="text-[#0F766E]" />
                  Target date:
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="px-3 py-1.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-lg text-xs text-[#0F172A]"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isShared}
                    onChange={(e) => setIsShared(e.target.checked)}
                    className="w-4 h-4 accent-[#0F766E]"
                  />
                  Collaborative family goal
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-xs font-semibold rounded-xl"
                >
                  {submitting ? 'Creating...' : 'Save Goal'}
                </button>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="px-4 py-2 bg-[#FFFFFF] border border-[#E6E0D4] text-[#475569] text-xs font-medium rounded-xl"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Goals List */}
        <div className="p-5 md:p-7 border-b border-[#E6E0D4] space-y-4">
          <div className="flex items-center gap-2">
            <Target size={17} className="text-[#0F766E]" />
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
              Your Savings Goals
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map((goal) => {
              const pct = Math.min(
                Math.round(
                  (Number(goal.currentAmount || 0) /
                    Math.max(Number(goal.targetAmount), 1)) *
                    100
                ),
                100
              );
              const remaining = Math.max(
                Number(goal.targetAmount) - Number(goal.currentAmount || 0),
                0
              );
              const isCompleted = goal.status === 'completed' || pct >= 100;

              return (
                <div
                  key={goal.id}
                  className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-[#0F172A]">
                          {goal.title}
                        </h4>
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#0F766E]">
                          {goal.cadence}
                        </span>
                        {goal.isShared && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFFFFF] border border-[#E6E0D4] text-[#475569]">
                            <Users size={10} />
                            Family
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] mt-1">
                        Saved{' '}
                        <span className="font-bold text-[#0F172A]">
                          {formatMoney(goal.currentAmount)}
                        </span>{' '}
                        of{' '}
                        <span className="font-semibold text-[#0F172A]">
                          {formatMoney(goal.targetAmount)}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeGoal(goal.id)}
                      className="p-1.5 rounded-lg hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#DC2626] transition-colors"
                      title="Delete goal"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div>
                    <div className="w-full h-2.5 bg-[#E6E0D4] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0F766E] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-[#64748B] mt-1.5">
                      <span className="font-semibold text-[#0F766E]">{pct}% funded</span>
                      <span>
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0F766E]">
                            <CheckCircle2 size={12} />
                            Goal Reached
                          </span>
                        ) : (
                          `${formatMoney(remaining)} remaining`
                        )}
                      </span>
                    </div>
                  </div>

                  {depositGoalId === goal.id ? (
                    <form
                      onSubmit={(e) => handleDepositSubmit(e, goal.id)}
                      className="pt-3 border-t border-[#E6E0D4] space-y-2.5"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min="1"
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(e.target.value)}
                          placeholder="Amount"
                          className="px-3 py-2 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-xs text-[#0F172A]"
                        />
                        <select
                          value={depositMemberId}
                          onChange={(e) => setDepositMemberId(e.target.value)}
                          className="px-3 py-2 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-xs text-[#0F172A]"
                        >
                          {family.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={depositNote}
                        onChange={(e) => setDepositNote(e.target.value)}
                        placeholder="Optional note..."
                        className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-xs text-[#0F172A]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-4 py-1.5 bg-[#0F766E] text-[#FAF7F2] text-xs font-semibold rounded-lg"
                        >
                          Save Deposit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDepositGoalId(null)}
                          className="px-3 py-1.5 bg-[#FFFFFF] border border-[#E6E0D4] text-xs text-[#475569] rounded-lg"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#64748B]">
                        {goal.suggestedContribution > 0
                          ? `Suggested: ${formatMoney(goal.suggestedContribution)} / ${goal.cadence}`
                          : goal.targetDate
                          ? `Target: ${formatDate(goal.targetDate)}`
                          : 'Flexible pace'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDepositGoalId(goal.id);
                          setDepositAmount(
                            goal.suggestedContribution
                              ? String(goal.suggestedContribution)
                              : ''
                          );
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#ECFDF5] border border-[#E6E0D4] text-xs font-semibold text-[#0F766E] transition-colors"
                      >
                        <Plus size={12} />
                        Add Deposit
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Round-Up Suggestions + Challenges */}
        <div className="p-5 md:p-7 border-b border-[#E6E0D4] grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Round-Up Suggestions */}
          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-[#0F766E]" />
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  Round-Up Micro-Savings
                </h3>
              </div>
              {goals.length > 0 && (
                <select
                  value={roundUpGoalId || goals[0]?.id || ''}
                  onChange={(e) => setRoundUpGoalId(e.target.value)}
                  className="px-2.5 py-1 bg-[#FFFFFF] border border-[#E6E0D4] rounded-lg text-[11px] font-medium text-[#0F172A]"
                >
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      To: {g.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-2">
              {roundUpSuggestions.slice(0, 4).map((item) => {
                const done = Boolean(appliedRoundUps[item.transactionId]);
                return (
                  <div
                    key={item.transactionId}
                    className="flex items-center justify-between px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] truncate">
                        {item.description}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Spent {formatMoney(item.amount)} · Spare change{' '}
                        <span className="font-semibold text-[#0F766E]">
                          +{formatMoney(item.roundUpAmount)}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={done || goals.length === 0 || submitting}
                      onClick={() => handleApplyRoundUp(item)}
                      className="shrink-0 ml-2 px-3 py-1.5 rounded-lg bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#0F766E] text-[11px] font-semibold disabled:opacity-50"
                    >
                      {done ? 'Saved' : `Save ${formatMoney(item.roundUpAmount)}`}
                    </button>
                  </div>
                );
              })}
              {roundUpSuggestions.length === 0 && (
                <p className="text-xs text-[#64748B] py-4 text-center">
                  Log expenses to unlock spare-change round-up suggestions.
                </p>
              )}
            </div>
          </div>

          {/* Savings Challenges */}
          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Trophy size={16} className="text-[#0F766E]" />
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                Savings Challenges
              </h3>
            </div>

            <div className="space-y-2.5">
              {CHALLENGES.map((chal) => {
                const alreadyAdded = goals.some(
                  (g) => g.challengeType === chal.challengeType
                );
                return (
                  <div
                    key={chal.id}
                    className="flex items-center justify-between gap-3 p-3.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0F172A]">
                        {chal.title}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {chal.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={alreadyAdded || submitting}
                      onClick={() => handleStartChallenge(chal)}
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-[11px] font-semibold disabled:opacity-45"
                    >
                      {alreadyAdded ? 'Active' : 'Join'}
                      {!alreadyAdded && <ArrowUpRight size={12} />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Contribution History */}
        <div className="p-5 md:p-7">
          <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-4">
            Contribution History
          </h3>
          <div className="space-y-2">
            {goalContributions.slice(0, 8).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between px-4 py-3 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] truncate">
                    {goalTitleById[c.goalId] || 'Savings Goal'}
                  </p>
                  <p className="text-[11px] text-[#64748B] truncate">
                    {memberNameById[c.memberId] || 'Member'} ·{' '}
                    <span className="uppercase font-medium">{c.source.replace('_', '-')}</span>
                    {c.note ? ` · ${c.note}` : ''} · {formatDate(c.contributedAt)}
                  </p>
                </div>
                <span className="text-xs font-bold text-[#0F766E] shrink-0 ml-3">
                  +{formatMoney(c.amount)}
                </span>
              </div>
            ))}
            {goalContributions.length === 0 && (
              <p className="text-xs text-[#64748B] text-center py-6">
                No savings contributions recorded yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
