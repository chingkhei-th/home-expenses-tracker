import React, { useMemo } from 'react';
import { ChevronRight, TrendingUp, Calendar, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Expense } from '../types';
import { formatCurrency, formatDisplayDate, getCurrentMonthKey, getTodayISO } from '../lib/format';
import { ExpenseRow } from './ExpenseRow';

interface HomeViewProps {
  onSelectPhase: (phaseId: string) => void;
  onEditExpense: (expense: Expense) => void;
  onViewAllExpenses: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onSelectPhase,
  onEditExpense,
  onViewAllExpenses,
}) => {
  const { activeProject, phases, tags, expenses } = useApp();
  const currency = activeProject?.currency ?? '₹';

  const stats = useMemo(() => {
    const today = getTodayISO();
    const thisMonth = getCurrentMonthKey();

    let totalSpent = 0;
    let todaySpent = 0;
    let monthSpent = 0;
    const byPhase = new Map<string, number>();

    for (const exp of expenses) {
      totalSpent += exp.amount;
      if (exp.expense_date === today) todaySpent += exp.amount;
      if (exp.expense_date.startsWith(thisMonth)) monthSpent += exp.amount;
      if (exp.phase_id) {
        byPhase.set(exp.phase_id, (byPhase.get(exp.phase_id) ?? 0) + exp.amount);
      }
    }

    const totalBudget = phases.reduce((sum, p) => sum + (p.budget ?? 0), 0);

    return { totalSpent, todaySpent, monthSpent, byPhase, totalBudget };
  }, [expenses, phases]);

  const recentExpenses = expenses.slice(0, 8);
  const groupedRecent = useMemo(() => {
    const map = new Map<string, { items: Expense[]; dayTotal: number }>();
    for (const exp of recentExpenses) {
      const existing = map.get(exp.expense_date);
      if (existing) {
        existing.items.push(exp);
        existing.dayTotal += exp.amount;
      } else {
        map.set(exp.expense_date, { items: [exp], dayTotal: exp.amount });
      }
    }
    return Array.from(map.entries());
  }, [recentExpenses]);
  const phaseMap = useMemo(() => new Map(phases.map((p) => [p.id, p])), [phases]);

  const budgetPct =
    stats.totalBudget > 0 ? Math.min(100, Math.round((stats.totalSpent / stats.totalBudget) * 100)) : 0;

  return (
    <div className="space-y-5">
      {/* Hero Summary Card */}
      <div className="bg-gradient-to-br from-teal-700 to-teal-900 text-white rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-teal-100 uppercase tracking-wider">
              Total Construction Spend
            </p>
            <p className="text-3xl font-bold mt-1 tabular-nums">
              {formatCurrency(stats.totalSpent, currency)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {stats.totalBudget > 0 && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-teal-100">
              <span>Budget: {formatCurrency(stats.totalBudget, currency)}</span>
              <span>{budgetPct}% used</span>
            </div>
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  stats.totalSpent > stats.totalBudget ? 'bg-amber-300' : 'bg-white'
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="bg-white/10 rounded-xl p-2.5">
            <p className="text-[11px] text-teal-100 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Today
            </p>
            <p className="text-base font-bold mt-0.5 tabular-nums">
              {formatCurrency(stats.todaySpent, currency)}
            </p>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5">
            <p className="text-[11px] text-teal-100 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> This Month
            </p>
            <p className="text-base font-bold mt-0.5 tabular-nums">
              {formatCurrency(stats.monthSpent, currency)}
            </p>
          </div>
        </div>
      </div>

      {/* Phase-wise Progress */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-teal-700" />
            Phases
          </h2>
          <span className="text-[11px] text-slate-400">Tap a phase to filter</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {phases.map((phase) => {
            const spent = stats.byPhase.get(phase.id) ?? 0;
            const hasBudget = phase.budget !== null && phase.budget > 0;
            const pct = hasBudget ? Math.min(100, Math.round((spent / phase.budget!) * 100)) : 0;
            const over = hasBudget && spent > phase.budget!;

            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => onSelectPhase(phase.id)}
                className="text-left bg-white border border-slate-200/80 hover:border-teal-600/50 rounded-xl p-3 transition space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-slate-700 truncate">
                    {phase.name}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                </div>
                <div className="text-sm font-bold text-slate-900 tabular-nums">
                  {formatCurrency(spent, currency)}
                </div>
                {hasBudget && (
                  <div className="space-y-1">
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${over ? 'bg-red-500' : 'bg-teal-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className={`text-[10px] ${over ? 'text-red-600 font-medium' : 'text-slate-400'}`}>
                      of {formatCurrency(phase.budget!, currency)}
                    </p>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Expenses */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-bold text-slate-800">Recent Expenses</h2>
          {expenses.length > 0 && (
            <button
              type="button"
              onClick={onViewAllExpenses}
              className="text-xs font-semibold text-teal-700"
            >
              View all
            </button>
          )}
        </div>

        {recentExpenses.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700">No expenses logged yet</p>
            <p className="text-xs text-slate-400">
              Tap the <strong className="text-teal-700">+ Add</strong> button below to log your
              first entry.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedRecent.map(([date, group]) => (
              <div key={date} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-slate-500">
                    {formatDisplayDate(date)}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
                    {formatCurrency(group.dayTotal, currency)}
                  </span>
                </div>
                <div className="space-y-2">
                  {group.items.map((exp) => (
                    <ExpenseRow
                      key={exp.id}
                      expense={exp}
                      phase={exp.phase_id ? phaseMap.get(exp.phase_id) : undefined}
                      tags={tags}
                      currency={currency}
                      onClick={() => onEditExpense(exp)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
