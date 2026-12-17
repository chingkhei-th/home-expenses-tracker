import React, { useState } from 'react';
import { HardHat, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getErrorMessage } from '../lib/format';

export const OnboardingProject: React.FC = () => {
  const { createProject, signOut, user, error: appError } = useApp();
  const [name, setName] = useState('My House');
  const [currency, setCurrency] = useState('₹');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await createProject(name, currency);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create project'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-teal-700 text-white flex items-center justify-center">
            <HardHat className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Start Your House Project</h1>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          We&apos;ll pre-load common construction phases (Foundation, Pillar, Ground Floor, Wall,
          etc.) and tags (Cement, Steel, Labor, etc.) so you can start logging immediately.
        </p>

        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Project Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dream Home 2026"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="₹">₹ (INR)</option>
              <option value="$">$ (USD)</option>
              <option value="€">€ (EUR)</option>
              <option value="£">£ (GBP)</option>
            </select>
          </div>

          {(error || appError) && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {error ?? appError}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Project
          </button>
        </form>

        <button
          type="button"
          onClick={signOut}
          className="w-full text-xs text-slate-400 hover:text-slate-600 py-1"
        >
          Sign out
        </button>
      </div>
    </div>
  );
};
