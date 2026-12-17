import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download, ArrowUpRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatMonthLabel } from '../lib/format';

interface SummaryViewProps {
  onDrillDown: (filter: { phaseId?: string; tagId?: string }) => void;
}

export const SummaryView: React.FC<SummaryViewProps> = ({ onDrillDown }) => {
  const { activeProject, phases, tags, expenses } = useApp();
  const currency = activeProject?.currency ?? '₹';
  const [view, setView] = useState<'phase' | 'tag' | 'month'>('phase');
  const [expandedPhaseId, setExpandedPhaseId] = useState<string | null>(null);
  const [expandedTagId, setExpandedTagId] = useState<string | null>(null);

  const phaseMap = useMemo(() => new Map(phases.map((p) => [p.id, p])), [phases]);
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const phaseBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    const byPhaseTag = new Map<string, Map<string, number>>();
    const counts = new Map<string, number>();

    for (const exp of expenses) {
      const pKey = exp.phase_id ?? 'unassigned';
      totals.set(pKey, (totals.get(pKey) ?? 0) + exp.amount);
      counts.set(pKey, (counts.get(pKey) ?? 0) + 1);

      let tagTotals = byPhaseTag.get(pKey);
      if (!tagTotals) {
        tagTotals = new Map<string, number>();
        byPhaseTag.set(pKey, tagTotals);
      }

      if (exp.tag_ids.length === 0) {
        tagTotals.set('untagged', (tagTotals.get('untagged') ?? 0) + exp.amount);
      } else {
        for (const tid of exp.tag_ids) {
          tagTotals.set(tid, (tagTotals.get(tid) ?? 0) + exp.amount);
        }
      }
    }

    const buildTagRows = (pKey: string) => {
      const tagTotals = byPhaseTag.get(pKey);
      if (!tagTotals) return [];
      return Array.from(tagTotals.entries())
        .map(([tid, spent]) => {
          const tag = tagMap.get(tid);
          return {
            id: tid,
            name: tag?.name ?? 'Untagged',
            color: tag?.color ?? '#94a3b8',
            spent,
          };
        })
        .sort((a, b) => b.spent - a.spent);
    };

    const rows = phases.map((p) => ({
      id: p.id,
      name: p.name,
      spent: totals.get(p.id) ?? 0,
      count: counts.get(p.id) ?? 0,
      budget: p.budget,
      tags: buildTagRows(p.id),
    }));

    const unassigned = totals.get('unassigned') ?? 0;
    if (unassigned > 0) {
      rows.push({
        id: 'unassigned',
        name: 'Unassigned',
        spent: unassigned,
        count: counts.get('unassigned') ?? 0,
        budget: null,
        tags: buildTagRows('unassigned'),
      });
    }
    return rows.sort((a, b) => b.spent - a.spent);
  }, [expenses, phases, tagMap]);

  const tagBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    const byTagPhase = new Map<string, Map<string, number>>();
    const counts = new Map<string, number>();

    for (const exp of expenses) {
      const pKey = exp.phase_id ?? 'unassigned';
      const keys = exp.tag_ids.length === 0 ? ['untagged'] : exp.tag_ids;

      for (const tid of keys) {
        totals.set(tid, (totals.get(tid) ?? 0) + exp.amount);
        counts.set(tid, (counts.get(tid) ?? 0) + 1);

        let phaseTotals = byTagPhase.get(tid);
        if (!phaseTotals) {
          phaseTotals = new Map<string, number>();
          byTagPhase.set(tid, phaseTotals);
        }
        phaseTotals.set(pKey, (phaseTotals.get(pKey) ?? 0) + exp.amount);
      }
    }

    return Array.from(totals.entries())
      .map(([id, spent]) => {
        const tag = tagMap.get(id);
        const phaseTotals = byTagPhase.get(id);
        const phaseRows = phaseTotals
          ? Array.from(phaseTotals.entries())
              .map(([pid, pSpent]) => ({
                id: pid,
                name: pid === 'unassigned' ? 'Unassigned' : phaseMap.get(pid)?.name ?? 'Unknown',
                spent: pSpent,
              }))
              .sort((a, b) => b.spent - a.spent)
          : [];

        return {
          id,
          name: tag?.name ?? 'Untagged',
          color: tag?.color ?? '#94a3b8',
          spent,
          count: counts.get(id) ?? 0,
          phases: phaseRows,
        };
      })
      .sort((a, b) => b.spent - a.spent);
  }, [expenses, tagMap, phaseMap]);

  const monthlyBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const exp of expenses) {
      const m = exp.expense_date.slice(0, 7);
      totals.set(m, (totals.get(m) ?? 0) + exp.amount);
    }
    return Array.from(totals.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([month, spent]) => ({ month, spent }));
  }, [expenses]);

  const handleExportCSV = () => {
    const headers = ['Date', 'Phase', 'Tags', 'Amount', 'Note', 'Added By'];
    const rows = expenses.map((e) => {
      const phaseName = e.phase_id ? phaseMap.get(e.phase_id)?.name ?? '' : '';
      const tagNames = e.tag_ids
        .map((id) => tagMap.get(id)?.name)
        .filter(Boolean)
        .join('; ');
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      return [
        e.expense_date,
        escape(phaseName),
        escape(tagNames),
        String(e.amount),
        escape(e.note ?? ''),
        escape(e.created_by_email ?? ''),
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeProject?.name ?? 'house-expenses').toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxTagSpent = tagBreakdown[0]?.spent ?? 1;
  const maxMonthSpent = Math.max(...monthlyBreakdown.map((m) => m.spent), 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Summary &amp; Reports</h2>
          <p className="text-xs text-slate-500">
            Total: <span className="font-semibold text-slate-800">{formatCurrency(totalSpent, currency)}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          disabled={expenses.length === 0}
          className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-3 bg-slate-200/70 p-1 rounded-xl text-xs font-semibold">
        {(['phase', 'tag', 'month'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setView(tab)}
            className={`py-2 rounded-lg capitalize transition ${
              view === tab ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
            }`}
          >
            By {tab}
          </button>
        ))}
      </div>

      {view === 'phase' && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-slate-400 px-0.5">
            Tap any phase to see tag breakdown &amp; detailed expenses
          </p>
          {phaseBreakdown.map((row) => {
            const share = totalSpent > 0 ? Math.round((row.spent / totalSpent) * 100) : 0;
            const hasBudget = row.budget !== null && row.budget > 0;
            const budgetPct = hasBudget
              ? Math.min(100, Math.round((row.spent / row.budget!) * 100))
              : share;
            const over = hasBudget && row.spent > row.budget!;
            const isExpanded = expandedPhaseId === row.id;

            return (
              <div
                key={row.id}
                className="bg-white border border-slate-200/80 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedPhaseId(isExpanded ? null : row.id)}
                  className="w-full text-left p-3.5 space-y-2 hover:bg-slate-50/60 transition"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-teal-700" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                      {row.name}
                      <span className="text-[11px] font-normal text-slate-400">
                        ({row.count})
                      </span>
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatCurrency(row.spent, currency)}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${over ? 'bg-red-500' : 'bg-teal-600'}`}
                      style={{ width: `${budgetPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>{share}% of total spend</span>
                    {hasBudget && (
                      <span className={over ? 'text-red-600 font-semibold' : ''}>
                        Budget: {formatCurrency(row.budget!, currency)} ({Math.round((row.spent / row.budget!) * 100)}%)
                      </span>
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/70 px-3.5 py-2.5 space-y-1.5">
                    {row.tags.length === 0 ? (
                      <p className="text-xs text-slate-400 py-1">No expenses in this phase yet.</p>
                    ) : (
                      <>
                        {row.tags.map((tagRow) => {
                          const tagShare =
                            row.spent > 0 ? Math.round((tagRow.spent / row.spent) * 100) : 0;
                          const canDrill = row.id !== 'unassigned' && tagRow.id !== 'untagged';

                          return (
                            <button
                              key={tagRow.id}
                              type="button"
                              disabled={!canDrill}
                              onClick={() =>
                                onDrillDown({ phaseId: row.id, tagId: tagRow.id })
                              }
                              className="w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg hover:bg-white transition text-left disabled:opacity-70 disabled:hover:bg-transparent"
                            >
                              <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 min-w-0">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: tagRow.color }}
                                />
                                <span className="truncate">{tagRow.name}</span>
                                <span className="text-[10px] text-slate-400">{tagShare}%</span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 tabular-nums shrink-0">
                                {formatCurrency(tagRow.spent, currency)}
                                {canDrill && <ArrowUpRight className="w-3.5 h-3.5 text-teal-700" />}
                              </span>
                            </button>
                          );
                        })}

                        {row.id !== 'unassigned' && (
                          <button
                            type="button"
                            onClick={() => onDrillDown({ phaseId: row.id })}
                            className="w-full mt-1 pt-1.5 border-t border-slate-200/70 text-[11px] font-semibold text-teal-700 hover:text-teal-800 flex items-center justify-center gap-1"
                          >
                            View all {row.name} expenses
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {view === 'tag' && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-slate-400 px-0.5">
            Tap any tag to see phase breakdown &amp; detailed expenses
          </p>
          {tagBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">No expenses yet.</p>
          ) : (
            tagBreakdown.map((row) => {
              const pct = Math.round((row.spent / maxTagSpent) * 100);
              const isExpanded = expandedTagId === row.id;

              return (
                <div
                  key={row.id}
                  className="bg-white border border-slate-200/80 rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedTagId(isExpanded ? null : row.id)}
                    className="w-full text-left p-3.5 space-y-2 hover:bg-slate-50/60 transition"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-800">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-teal-700" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        )}
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: row.color }}
                        />
                        {row.name}
                        <span className="text-[11px] font-normal text-slate-400">
                          ({row.count})
                        </span>
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {formatCurrency(row.spent, currency)}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: row.color }}
                      />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-3.5 py-2.5 space-y-1.5">
                      {row.phases.map((phaseRow) => {
                        const phaseShare =
                          row.spent > 0 ? Math.round((phaseRow.spent / row.spent) * 100) : 0;
                        const canDrill = row.id !== 'untagged' && phaseRow.id !== 'unassigned';

                        return (
                          <button
                            key={phaseRow.id}
                            type="button"
                            disabled={!canDrill}
                            onClick={() =>
                              onDrillDown({ phaseId: phaseRow.id, tagId: row.id })
                            }
                            className="w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg hover:bg-white transition text-left disabled:opacity-70 disabled:hover:bg-transparent"
                          >
                            <span className="text-xs font-medium text-slate-700 truncate">
                              {phaseRow.name}{' '}
                              <span className="text-[10px] text-slate-400">{phaseShare}%</span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 tabular-nums shrink-0">
                              {formatCurrency(phaseRow.spent, currency)}
                              {canDrill && <ArrowUpRight className="w-3.5 h-3.5 text-teal-700" />}
                            </span>
                          </button>
                        );
                      })}

                      {row.id !== 'untagged' && (
                        <button
                          type="button"
                          onClick={() => onDrillDown({ tagId: row.id })}
                          className="w-full mt-1 pt-1.5 border-t border-slate-200/70 text-[11px] font-semibold text-teal-700 hover:text-teal-800 flex items-center justify-center gap-1"
                        >
                          View all #{row.name} expenses
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {view === 'month' && (
        <div className="space-y-2.5">
          {monthlyBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">No expenses yet.</p>
          ) : (
            monthlyBreakdown.map((row) => {
              const pct = Math.round((row.spent / maxMonthSpent) * 100);
              return (
                <div
                  key={row.month}
                  className="bg-white border border-slate-200/80 rounded-xl p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">
                      {formatMonthLabel(row.month)}
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatCurrency(row.spent, currency)}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-slate-800"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
