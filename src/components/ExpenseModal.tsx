import React, { useState, useEffect } from 'react';
import { X, Trash2, Plus, Loader2, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Expense } from '../types';
import { getTodayISO, getYesterdayISO, TAG_COLORS } from '../lib/format';
import { groupTagsByCategory } from '../lib/categories';

interface ExpenseModalProps {
  open: boolean;
  editingExpense: Expense | null;
  onClose: () => void;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  open,
  editingExpense,
  onClose,
}) => {
  const {
    activeProject,
    phases,
    tags,
    lastUsedPhaseId,
    canEdit,
    addExpense,
    updateExpense,
    deleteExpense,
    addTag,
  } = useApp();

  const [amount, setAmount] = useState('');
  const [phaseId, setPhaseId] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [showNewTag, setShowNewTag] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    setShowNewTag(false);
    setNewTagName('');

    if (editingExpense) {
      setAmount(String(editingExpense.amount));
      setPhaseId(editingExpense.phase_id ?? '');
      setSelectedTags(editingExpense.tag_ids);
      setDate(editingExpense.expense_date);
      setNote(editingExpense.note ?? '');
    } else {
      setAmount('');
      const defaultPhase =
        phases.find((p) => p.id === lastUsedPhaseId)?.id ?? phases[0]?.id ?? '';
      setPhaseId(defaultPhase);
      setSelectedTags([]);
      setDate(getTodayISO());
      setNote('');
    }
  }, [open, editingExpense, phases, lastUsedPhaseId]);

  if (!open) return null;

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleCreateQuickTag = async () => {
    const trimmed = newTagName.trim();
    if (!trimmed) return;
    try {
      const color = TAG_COLORS[tags.length % TAG_COLORS.length];
      const created = await addTag(trimmed, color);
      if (created) {
        setSelectedTags((prev) => [...prev, created.id]);
      }
      setNewTagName('');
      setShowNewTag(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create tag');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;

    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter a valid amount greater than 0');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        amount: num,
        phase_id: phaseId || null,
        expense_date: date,
        note,
        tag_ids: selectedTags,
      };
      if (editingExpense) {
        await updateExpense(editingExpense.id, payload);
      } else {
        await addExpense(payload);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingExpense || !canEdit) return;
    setSaving(true);
    try {
      await deleteExpense(editingExpense.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete expense');
    } finally {
      setSaving(false);
    }
  };

  const currency = activeProject?.currency ?? '₹';
  const today = getTodayISO();
  const yesterday = getYesterdayISO();

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px]">
      <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            {editingExpense ? (canEdit ? 'Edit Expense' : 'Expense Details') : 'Add Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Amount */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
              Amount ({currency})
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-400">
                {currency}
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                required
                disabled={!canEdit}
                autoFocus={!editingExpense}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full pl-11 pr-4 py-3 text-2xl font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white disabled:opacity-70"
              />
            </div>
          </div>

          {/* Phase */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
              Construction Phase
            </label>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {phases.map((phase) => {
                const active = phaseId === phase.id;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setPhaseId(phase.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {phase.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tags */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Tags
              </label>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setShowNewTag((v) => !v)}
                  className="text-xs font-semibold text-teal-700 flex items-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" /> New tag
                </button>
              )}
            </div>

            {showNewTag && (
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="Tag name (e.g. Tiles)"
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <button
                  type="button"
                  onClick={handleCreateQuickTag}
                  className="px-3 py-1.5 rounded-xl bg-teal-700 text-white text-xs font-semibold"
                >
                  Add
                </button>
              </div>
            )}

            <div className="space-y-2.5">
              {groupTagsByCategory(tags).map((group) => (
                <div key={group.category} className="space-y-1">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    {group.category}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((tag) => {
                      const selected = selectedTags.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => toggleTag(tag.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                            selected
                              ? 'text-white border-transparent shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                          style={selected ? { backgroundColor: tag.color } : undefined}
                        >
                          {selected && <Check className="w-3 h-3" />}
                          {tag.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
              Date
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setDate(today)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
                  date === today
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setDate(yesterday)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
                  date === yesterday
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                Yesterday
              </button>
              <input
                type="date"
                required
                disabled={!canEdit}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
              Note / Vendor (optional)
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. 50 bags UltraTech from Sri Sai Traders"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {error}
            </div>
          )}

          {canEdit && (
            <div className="flex items-center gap-2 pt-2">
              {editingExpense && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (confirmDelete) {
                      handleDelete();
                    } else {
                      setConfirmDelete(true);
                    }
                  }}
                  className={`px-3.5 py-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                    confirmDelete
                      ? 'bg-red-600 text-white'
                      : 'bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  {confirmDelete ? 'Tap to Confirm' : 'Delete'}
                </button>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingExpense ? 'Save Changes' : 'Save Expense'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
