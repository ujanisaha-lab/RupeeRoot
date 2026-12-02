import React, { useState, useMemo } from 'react';
import {
  Users,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  Split,
  Copy,
  KeyRound,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function FamilyPage() {
  const {
    isCloudMode,
    activeHousehold,
    invitations,
    createInvite,
    joinHouseholdByCode,
    family,
    addFamilyMember,
    updateFamilyMember,
    removeFamilyMember,
    transactions,
    totalExpenses,
    formatMoney,
    t,
  } = useApp();

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newContribution, setNewContribution] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({
    name: '',
    role: '',
    contribution: '',
  });

  const [joinCode, setJoinCode] = useState('');
  const [inviteStatus, setInviteStatus] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  async function handleAddMember() {
    if (submitting) return;
    if (!newName.trim() || Number(newContribution) < 0 || !newContribution) {
      setFormError('Enter a valid name and monthly contribution.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      await addFamilyMember({
        name: newName.trim(),
        role: newRole.trim() || 'Member',
        contribution: Number(newContribution),
      });
      setNewName('');
      setNewRole('');
      setNewContribution('');
      setAdding(false);
    } catch (err) {
      setFormError(err.message || 'Could not add member.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(member) {
    setEditingId(member.id);
    setEditValues({
      name: member.name,
      role: member.role,
      contribution: String(member.contribution),
    });
  }

  async function saveEdit(id) {
    if (!editValues.name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await updateFamilyMember(id, {
        name: editValues.name.trim(),
        role: editValues.role.trim() || 'Member',
        contribution: Math.max(Number(editValues.contribution) || 0, 0),
      });
      setEditingId(null);
    } catch (err) {
      setFormError(err.message || 'Could not update member.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveMember(id) {
    if (family.length <= 1 || submitting) return;
    setSubmitting(true);
    try {
      await removeFamilyMember(id);
    } catch (err) {
      setFormError(err.message || 'Could not remove member.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateInvite() {
    setInviteStatus('');
    try {
      const inv = await createInvite('member');
      if (inv?.invite_code) {
        setInviteStatus(`Invite code ${inv.invite_code} created.`);
      }
    } catch (err) {
      setInviteStatus(err.message || 'Only household admins can create invites.');
    }
  }

  async function handleJoinHousehold(e) {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setInviteStatus('');
    try {
      await joinHouseholdByCode(joinCode.trim());
      setJoinCode('');
      setInviteStatus('Joined household successfully.');
    } catch (err) {
      setInviteStatus(err.message || 'Invalid or expired invitation code.');
    }
  }

  function copyCode(code) {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 1800);
  }

  const memberStats = useMemo(() => {
    const expenseTxs = transactions.filter((t) => t.type === 'expense');
    const sharedTotal = expenseTxs
      .filter((t) => t.isShared !== false)
      .reduce((s, t) => s + Number(t.amount || 0), 0);

    const perMemberEqualShare =
      family.length > 0 ? sharedTotal / family.length : 0;

    const rows = family.map((member, index) => {
      const actualExpenses = expenseTxs
        .filter((t) => (t.memberId ? t.memberId === member.id : index === 0))
        .reduce((s, t) => s + Number(t.amount || 0), 0);

      const sharedPaid = expenseTxs
        .filter(
          (t) =>
            t.isShared !== false &&
            (t.memberId ? t.memberId === member.id : index === 0)
        )
        .reduce((s, t) => s + Number(t.amount || 0), 0);

      const contribution = Number(member.contribution || 0);
      const netBalance = contribution - actualExpenses;
      const splitDelta = sharedPaid - perMemberEqualShare;

      return {
        ...member,
        contribution,
        actualExpenses,
        netBalance,
        sharedPaid,
        splitDelta,
      };
    });

    return { rows, sharedTotal, perMemberEqualShare };
  }, [family, transactions]);

  const totalContributions = family.reduce(
    (sum, m) => sum + Number(m.contribution || 0),
    0
  );
  const netHouseholdBalance = totalContributions - totalExpenses;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#E6E0D4] shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-5 md:p-7 border-b border-[#E6E0D4] gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#0F172A] tracking-tight">
              {t('family.title')}
              {activeHousehold?.name ? ` · ${activeHousehold.name.toUpperCase()}` : ''}
            </h1>
            <p className="text-xs text-[#475569] mt-1">
              {t('family.subtitle')}
            </p>
          </div>
          <button
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-sm font-semibold rounded-xl transition-all shadow-sm"
          >
            <Plus size={16} />
            {t('family.addMember')}
          </button>
        </div>

        <div className="p-5 md:p-7 border-b border-[#E6E0D4] bg-[#FAF7F2]/50">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-[#FFFFFF] rounded-2xl p-4 border border-[#E6E0D4]">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Members
              </p>
              <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
                {family.length}
              </p>
            </div>
            <div className="bg-[#FFFFFF] rounded-2xl p-4 border border-[#E6E0D4]">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Total Contributions
              </p>
              <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
                {formatMoney(totalContributions)}
              </p>
            </div>
            <div className="bg-[#FFFFFF] rounded-2xl p-4 border border-[#E6E0D4]">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Actual Expenses
              </p>
              <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
                {formatMoney(totalExpenses)}
              </p>
            </div>
            <div className="bg-[#FFFFFF] rounded-2xl p-4 border border-[#E6E0D4]">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Household Surplus
              </p>
              <p
                className={`text-2xl font-extrabold mt-1 ${
                  netHouseholdBalance >= 0 ? 'text-[#0F766E]' : 'text-[#DC2626]'
                }`}
              >
                {formatMoney(netHouseholdBalance)}
              </p>
            </div>
          </div>
        </div>

        {isCloudMode && activeHousehold && (
          <div className="p-5 md:p-7 border-b border-[#E6E0D4] bg-[#FAF7F2] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound size={16} className="text-[#0F766E]" />
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  Household Invitations
                </h3>
              </div>
              {activeHousehold.myRole === 'admin' && (
                <button
                  onClick={handleCreateInvite}
                  className="px-4 py-2 bg-[#FFFFFF] hover:bg-[#F3EFE6] border border-[#E6E0D4] rounded-xl text-xs font-semibold text-[#0F172A] transition-all"
                >
                  Generate Invite Code
                </button>
              )}
            </div>

            {invitations.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {invitations.map((inv) => (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => copyCode(inv.invite_code)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E6E0D4] text-xs text-[#0F172A] hover:border-[#0F766E]"
                  >
                    <span className="font-mono font-semibold tracking-wider">
                      {inv.invite_code}
                    </span>
                    <Copy size={12} className="text-[#0F766E]" />
                    {copiedCode === inv.invite_code && (
                      <span className="text-[10px] font-semibold text-[#0F766E]">Copied</span>
                    )}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleJoinHousehold}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Have an invite code? Enter RR-XXXXXX"
                className="flex-1 px-3.5 py-2 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-xs text-[#0F172A] uppercase tracking-wider placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#0F766E] hover:bg-[#0D655E] rounded-xl text-xs text-[#FAF7F2] font-semibold"
              >
                Join Household
              </button>
            </form>

            {inviteStatus && (
              <p className="text-xs font-medium text-[#0F766E]">{inviteStatus}</p>
            )}
          </div>
        )}

        {adding && (
          <div className="p-5 md:p-7 border-b border-[#E6E0D4] bg-[#FAF7F2]">
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-3">
              New Family Member
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  setFormError('');
                }}
                placeholder="Name"
                className="px-4 py-2.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
              <input
                type="text"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                placeholder="Role (e.g. Spouse, Parent)"
                className="px-4 py-2.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
              <input
                type="number"
                min="0"
                value={newContribution}
                onChange={(e) => {
                  setNewContribution(e.target.value);
                  setFormError('');
                }}
                placeholder="Monthly contribution"
                className="px-4 py-2.5 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
            </div>
            {formError && (
              <p className="text-xs text-[#DC2626] mt-2">{formError}</p>
            )}
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleAddMember}
                disabled={submitting}
                className="px-5 py-2 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-sm font-semibold rounded-xl transition-all disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Save Member'}
              </button>
              <button
                onClick={() => {
                  setAdding(false);
                  setFormError('');
                }}
                className="px-5 py-2 bg-[#FFFFFF] hover:bg-[#F3EFE6] border border-[#E6E0D4] text-[#475569] text-sm font-medium rounded-xl transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="p-5 md:p-7 border-b border-[#E6E0D4]">
          <div className="flex items-center gap-2 mb-4">
            <Users size={17} className="text-[#0F766E]" />
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
              Member Contributions &amp; Individual Spending
            </h3>
          </div>

          <div className="space-y-3">
            {memberStats.rows.map((member) => (
              <div
                key={member.id}
                className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] hover:border-[#0F766E]/35 transition-colors group"
              >
                {editingId === member.id ? (
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                    <input
                      type="text"
                      value={editValues.name}
                      onChange={(e) =>
                        setEditValues({ ...editValues, name: e.target.value })
                      }
                      className="px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A]"
                    />
                    <input
                      type="text"
                      value={editValues.role}
                      onChange={(e) =>
                        setEditValues({ ...editValues, role: e.target.value })
                      }
                      className="px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A]"
                    />
                    <input
                      type="number"
                      min="0"
                      value={editValues.contribution}
                      onChange={(e) =>
                        setEditValues({
                          ...editValues,
                          contribution: e.target.value,
                        })
                      }
                      className="px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A]"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => saveEdit(member.id)}
                        className="p-2 rounded-lg bg-[#0F766E] text-[#FAF7F2]"
                        aria-label="Save member"
                      >
                        <Check size={15} />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E6E0D4]"
                        aria-label="Cancel edit"
                      >
                        <X size={15} className="text-[#475569]" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-full bg-[#ECFDF5] border border-[#0F766E]/20 flex items-center justify-center shrink-0">
                        <span className="text-sm text-[#0F766E] font-bold">
                          {member.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm text-[#0F172A] font-semibold">
                          {member.name}
                        </p>
                        <p className="text-xs text-[#64748B]">{member.role}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 sm:gap-8 text-left md:text-right">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Contribution
                        </p>
                        <p className="text-sm font-bold text-[#0F172A]">
                          {formatMoney(member.contribution)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Actual Spent
                        </p>
                        <p className="text-sm font-semibold text-[#475569]">
                          {formatMoney(member.actualExpenses)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Net Balance
                        </p>
                        <p
                          className={`text-sm font-bold ${
                            member.netBalance >= 0
                              ? 'text-[#0F766E]'
                              : 'text-[#DC2626]'
                          }`}
                        >
                          {formatMoney(member.netBalance)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 self-end md:self-center">
                      <button
                        onClick={() => startEdit(member)}
                        className="p-1.5 rounded-lg hover:bg-[#FFFFFF] text-[#475569] hover:text-[#0F766E] transition-colors"
                        title="Edit member"
                      >
                        <Edit3 size={14} />
                      </button>
                      {family.length > 1 && (
                        <button
                          onClick={() => handleRemoveMember(member.id)}
                          className="p-1.5 rounded-lg hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#DC2626] transition-colors"
                          title="Remove member"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="p-5 md:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Split size={17} className="text-[#0F766E]" />
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                Shared Expense Split
              </h3>
            </div>
            <p className="text-xs text-[#475569]">
              Shared pool:{' '}
              <span className="text-[#0F172A] font-bold">
                {formatMoney(memberStats.sharedTotal)}
              </span>{' '}
              · Equal share:{' '}
              <span className="text-[#0F172A] font-bold">
                {formatMoney(Math.round(memberStats.perMemberEqualShare))}
              </span>{' '}
              / person
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {memberStats.rows.map((m) => {
              const delta = Math.round(m.splitDelta);
              return (
                <div
                  key={m.id}
                  className="bg-[#FAF7F2] rounded-xl border border-[#E6E0D4] p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {m.name}
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Paid shared: {formatMoney(m.sharedPaid)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                        delta > 0
                          ? 'bg-[#ECFDF5] text-[#0F766E]'
                          : delta < 0
                          ? 'bg-[#FEF2F2] text-[#B91C1C]'
                          : 'bg-[#FFFFFF] border border-[#E6E0D4] text-[#475569]'
                      }`}
                    >
                      {delta > 0
                        ? `Owed ${formatMoney(delta)}`
                        : delta < 0
                        ? `Owes ${formatMoney(Math.abs(delta))}`
                        : 'Settled'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
