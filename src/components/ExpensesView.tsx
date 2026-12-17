import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Expense } from '../types';
import {
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../lib/format';
import { ExpenseRow } from './ExpenseRow';

interface ExpensesViewProps {
  selectedPhaseId: string;
  onChangePhaseId: (id: string) => void;
  selectedTagIds: string[];
  onChangeTagIds: React.Dispatch<React.SetStateAction<string[]>>;
  monthFilter: string;
  onChangeMonthFilter: React.Dispatch<React.SetStateAction<string>>;
  onEditExpense: (expense: Expense) => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  selectedPhaseId,
  onChangePhaseId,
  selectedTagIds,
  onChangeTagIds,
  monthFilter,
  onChangeMonthFilter,
  onEditExpense,
}) => {
  const { activeProject, phases, tags, expenses } = useApp();
  const currency = activeProject?.currency ?? '₹';

  const [search, setSearch] = useState('');

  const phaseMap = useMemo(() => new Map(phases.map((p) => [p.id, p])), [phases]);
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const toggleTag = (id: string) => {
    onChangeTagIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (monthFilter !== 'all' && !exp.expense_date.startsWith(monthFilter)) {
        return false;
      }
      if (selectedPhaseId !== 'all' && exp.phase_id !== selectedPhaseId) {
        return false;
      }
      if (
        selectedTagIds.length > 0 &&
        !selectedTagIds.some((tid) => exp.tag_ids.includes(tid))
      ) {
        return false;
      }
      if (q) {
        const noteMatch = (exp.note ?? '').toLowerCase().includes(q);
        const phaseName = (exp.phase_id ? phaseMap.get(exp.phase_id)?.name : '') ?? '';
        const phaseMatch = phaseName.toLowerCase().includes(q);
        const tagMatch = exp.tag_ids.some((tid) =>
          (tagMap.get(tid)?.name ?? '').toLowerCase().includes(q)
        );
        if (!noteMatch && !phaseMatch && !tagMatch) return false;
      }
      return true;
    });
  }, [expenses, monthFilter, selectedPhaseId, selectedTagIds, search, phaseMap, tagMap]);

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, e) => sum + e.amount, 0),
    [filtered]
  );

  // Group by date
  const grouped = useMemo(() => {
    const map = new Map<string, { items: Expense[]; dayTotal: number }>();
    for (const exp of filtered) {
      const existing = map.get(exp.expense_date);
      if (existing) {
        existing.items.push(exp);
        existing.dayTotal += exp.amount;
      } else {
        map.set(exp.expense_date, { items: [exp], dayTotal: exp.amount });
      }
    }
    return Array.from(map.entries());
  }, [filtered]);

  const hasActiveFilters =
    selectedPhaseId !== 'all' || selectedTagIds.length > 0 || search.trim() !== '';

  return (
    <div className="space-y-3.5">
      {/* Month Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            onChangeMonthFilter((m) => (m === 'all' ? getCurrentMonthKey() : shiftMonthKey(m, -1)))
          }
          className="p-2 rounded-xl hover:bg-slate-100 text-slate-600"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-800">
            {formatMonthLabel(monthFilter)}
          </span>
          <button
            type="button"
            onClick={() =>
              onChangeMonthFilter((m) => (m === 'all' ? getCurrentMonthKey() : 'all'))
            }
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
              monthFilter === 'all'
                ? 'bg-teal-700 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {monthFilter === 'all' ? 'All Time' : 'Show All'}
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onChangeMonthFilter((m) => (m === 'all' ? getCurrentMonthKey() : shiftMonthKey(m, 1)))
          }
          className="p-2 rounded-xl hover:bg-slate-100 text-slate-600"
          aria-label="Next month"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notes, vendors, phases..."
          className="w-full pl-9 pr-9 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Phase Chips */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => onChangePhaseId('all')}
          className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
            selectedPhaseId === 'all'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-200'
          }`}
        >
          All Phases
        </button>
        {phases.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChangePhaseId(selectedPhaseId === p.id ? 'all' : p.id)}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
              selectedPhaseId === p.id
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Tag Chips */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {tags.map((tag) => {
          const active = selectedTagIds.includes(tag.id);
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => toggleTag(tag.id)}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                active
                  ? 'text-white border-transparent'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
              style={active ? { backgroundColor: tag.color } : undefined}
            >
              #{tag.name}
            </button>
          );
        })}
      </div>

      {/* Filtered Total Banner */}
      <div className="bg-teal-50 border border-teal-200/80 rounded-xl px-4 py-2.5 flex items-center justify-between">
        <div className="text-xs text-teal-900">
          <span className="font-semibold">{filtered.length}</span>{' '}
          {filtered.length === 1 ? 'expense' : 'expenses'}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                onChangePhaseId('all');
                onChangeTagIds([]);
                setSearch('');
              }}
              className="ml-2 underline text-teal-700 font-medium"
            >
              Clear filters
            </button>
          )}
        </div>
        <div className="text-sm font-bold text-teal-900 tabular-nums">
          {formatCurrency(filteredTotal, currency)}
        </div>
      </div>

      {/* Daily Grouped List */}
      {grouped.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-slate-600">No matching expenses</p>
          <p className="text-xs text-slate-400 mt-1">Try changing the month or clearing filters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([date, group]) => (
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
    </div>
  );
};
