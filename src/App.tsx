import React, { useState } from 'react';
import { Home, ListFilter, BarChart3, Settings, Plus, RefreshCw, HardHat } from 'lucide-react';
import { isSupabaseConfigured } from './lib/supabase';
import { AppProvider, useApp } from './context/AppContext';
import type { Expense, TabKey } from './types';
import { getCurrentMonthKey } from './lib/format';
import { SetupNotice } from './components/SetupNotice';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingProject } from './components/OnboardingProject';
import { HomeView } from './components/HomeView';
import { ExpensesView } from './components/ExpensesView';
import { SummaryView } from './components/SummaryView';
import { SettingsView } from './components/SettingsView';
import { ExpenseModal } from './components/ExpenseModal';

const AppShell: React.FC = () => {
  const {
    user,
    authLoading,
    projectsLoading,
    dataLoading,
    error,
    projects,
    activeProject,
    setActiveProjectId,
    canEdit,
    refreshProjectData,
  } = useApp();

  const [tab, setTab] = useState<TabKey>('home');
  const [filterPhaseId, setFilterPhaseId] = useState<string>('all');
  const [filterTagIds, setFilterTagIds] = useState<string[]>([]);
  const [filterMonth, setFilterMonth] = useState<string>(getCurrentMonthKey());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  if (authLoading || (user && projectsLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-2 text-slate-500">
          <HardHat className="w-8 h-8 text-teal-700 animate-pulse" />
          <p className="text-xs font-medium">Loading BuildTrack...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (projects.length === 0) {
    return <OnboardingProject />;
  }

  const openAddModal = () => {
    setEditingExpense(null);
    setModalOpen(true);
  };

  const openEditModal = (expense: Expense) => {
    setEditingExpense(expense);
    setModalOpen(true);
  };

  const handleSelectPhase = (phaseId: string) => {
    setFilterPhaseId(phaseId);
    setFilterTagIds([]);
    setFilterMonth('all');
    setTab('expenses');
  };

  const handleDrillDown = ({ phaseId, tagId }: { phaseId?: string; tagId?: string }) => {
    setFilterPhaseId(phaseId ?? 'all');
    setFilterTagIds(tagId ? [tagId] : []);
    setFilterMonth('all');
    setTab('expenses');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
              <HardHat className="w-4 h-4" />
            </div>
            {projects.length > 1 ? (
              <select
                value={activeProject?.id ?? ''}
                onChange={(e) => setActiveProjectId(e.target.value)}
                className="text-sm font-bold text-slate-900 bg-transparent focus:outline-none truncate"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            ) : (
              <h1 className="text-sm font-bold text-slate-900 truncate">
                {activeProject?.name ?? 'BuildTrack'}
              </h1>
            )}
          </div>

          <button
            type="button"
            onClick={() => refreshProjectData()}
            disabled={dataLoading}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 active:scale-95 transition"
            title="Sync latest"
          >
            <RefreshCw className={`w-4 h-4 ${dataLoading ? 'animate-spin text-teal-700' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-lg mx-auto px-4 pt-4">
        {error && (
          <div className="mb-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
            {error}
          </div>
        )}

        {tab === 'home' && (
          <HomeView
            onSelectPhase={handleSelectPhase}
            onEditExpense={openEditModal}
            onViewAllExpenses={() => setTab('expenses')}
          />
        )}

        {tab === 'expenses' && (
          <ExpensesView
            selectedPhaseId={filterPhaseId}
            onChangePhaseId={setFilterPhaseId}
            selectedTagIds={filterTagIds}
            onChangeTagIds={setFilterTagIds}
            monthFilter={filterMonth}
            onChangeMonthFilter={setFilterMonth}
            onEditExpense={openEditModal}
          />
        )}

        {tab === 'summary' && <SummaryView onDrillDown={handleDrillDown} />}

        {tab === 'settings' && <SettingsView />}
      </main>

      {/* Floating Add Button */}
      {canEdit && (
        <button
          type="button"
          onClick={openAddModal}
          className="fixed right-4 bottom-20 z-40 h-13 px-5 rounded-full bg-teal-700 hover:bg-teal-800 active:scale-95 text-white shadow-lg shadow-teal-900/20 flex items-center gap-1.5 text-sm font-bold transition"
        >
          <Plus className="w-5 h-5" />
          Add
        </button>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200/80 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-lg mx-auto grid grid-cols-4 h-16">
          {(
            [
              { key: 'home', label: 'Home', icon: Home },
              { key: 'expenses', label: 'Expenses', icon: ListFilter },
              { key: 'summary', label: 'Summary', icon: BarChart3 },
              { key: 'settings', label: 'Settings', icon: Settings },
            ] as const
          ).map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                  active ? 'text-teal-700' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <ExpenseModal
        open={modalOpen}
        editingExpense={editingExpense}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};

export function App() {
  if (!isSupabaseConfigured) {
    return <SetupNotice />;
  }

  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
