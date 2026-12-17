import React from 'react';
import type { Expense, Phase, Tag } from '../types';
import { formatCurrency } from '../lib/format';

interface ExpenseRowProps {
  expense: Expense;
  phase?: Phase;
  tags: Tag[];
  currency: string;
  onClick?: () => void;
}

export const ExpenseRow: React.FC<ExpenseRowProps> = ({
  expense,
  phase,
  tags,
  currency,
  onClick,
}) => {
  const expenseTags = tags.filter((t) => expense.tag_ids.includes(t.id));

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200/80 rounded-xl p-3.5 transition flex items-start justify-between gap-3"
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700">
            {phase?.name ?? 'Unassigned'}
          </span>
          {expenseTags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium text-white"
              style={{ backgroundColor: tag.color }}
            >
              {tag.name}
            </span>
          ))}
        </div>

        {expense.note && (
          <p className="text-sm text-slate-800 truncate">{expense.note}</p>
        )}

        {expense.created_by_email && (
          <p className="text-[11px] text-slate-400 truncate">
            by {expense.created_by_email.split('@')[0]}
          </p>
        )}
      </div>

      <div className="text-right shrink-0">
        <div className="text-sm font-bold text-slate-900 tabular-nums">
          {formatCurrency(expense.amount, currency)}
        </div>
      </div>
    </button>
  );
};
