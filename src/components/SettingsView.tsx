import React, { useState } from 'react';
import { Plus, Trash2, Users, Layers, Tag as TagIcon, LogOut, Check, Pencil, X, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MemberRole } from '../types';
import { TAG_COLORS, getErrorMessage } from '../lib/format';
import { RECOMMENDED_TAGS, groupTagsByCategory } from '../lib/categories';

export const SettingsView: React.FC = () => {
  const {
    user,
    activeProject,
    myRole,
    canEdit,
    isOwner,
    phases,
    tags,
    members,
    createProject,
    updateProject,
    deleteProject,
    addPhase,
    updatePhase,
    deletePhase,
    addTag,
    deleteTag,
    inviteMember,
    updateMemberRole,
    removeMember,
    signOut,
  } = useApp();

  const [newPhaseName, setNewPhaseName] = useState('');
  const [newPhaseBudget, setNewPhaseBudget] = useState('');
  const [editingBudgets, setEditingBudgets] = useState<Record<string, string>>({});
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [phaseNameDraft, setPhaseNameDraft] = useState('');
  const [addingRecommended, setAddingRecommended] = useState(false);

  const [newTagName, setNewTagName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<MemberRole>('editor');
  const [editingProjectName, setEditingProjectName] = useState(false);
  const [projectNameDraft, setProjectNameDraft] = useState('');
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectCurrency, setNewProjectCurrency] = useState('₹');
  const [creatingProject, setCreatingProject] = useState(false);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const showMsg = (msg: string) => {
    setError(null);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleAddPhase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhaseName.trim()) return;
    try {
      const budget = newPhaseBudget ? Number(newPhaseBudget) : null;
      await addPhase(newPhaseName, budget);
      setNewPhaseName('');
      setNewPhaseBudget('');
      showMsg('Phase added');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add phase');
    }
  };

  const handleSaveBudget = async (phaseId: string) => {
    const raw = editingBudgets[phaseId];
    if (raw === undefined) return;
    try {
      const budget = raw.trim() === '' ? null : Number(raw);
      await updatePhase(phaseId, { budget });
      setEditingBudgets((prev) => {
        const next = { ...prev };
        delete next[phaseId];
        return next;
      });
      showMsg('Budget updated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update budget');
    }
  };

  const handleSavePhaseName = async (phaseId: string) => {
    const trimmed = phaseNameDraft.trim();
    if (!trimmed) return;
    try {
      await updatePhase(phaseId, { name: trimmed });
      setEditingPhaseId(null);
      showMsg('Phase renamed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename phase');
    }
  };

  const missingRecommendedTags = RECOMMENDED_TAGS.filter(
    (rec) => !tags.some((t) => t.name.trim().toLowerCase() === rec.name.toLowerCase())
  );

  const handleAddRecommendedTag = async (name: string, color: string) => {
    try {
      await addTag(name, color);
      showMsg(`Added "${name}"`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add tag');
    }
  };

  const handleAddAllRecommendedTags = async () => {
    if (missingRecommendedTags.length === 0) return;
    setAddingRecommended(true);
    try {
      for (const rec of missingRecommendedTags) {
        await addTag(rec.name, rec.color);
      }
      showMsg(`Added ${missingRecommendedTags.length} recommended tags`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add recommended tags');
    } finally {
      setAddingRecommended(false);
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    try {
      const color = TAG_COLORS[tags.length % TAG_COLORS.length];
      await addTag(newTagName, color);
      setNewTagName('');
      showMsg('Tag added');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add tag');
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      await inviteMember(inviteEmail, inviteRole);
      setInviteEmail('');
      showMsg('Member invited! They will see this project when they sign in with that email.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to invite member'));
    }
  };

  const handleSaveProjectName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = projectNameDraft.trim();
    if (!trimmed) return;
    try {
      await updateProject({ name: trimmed });
      setEditingProjectName(false);
      showMsg('Project renamed');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to rename project'));
    }
  };

  const handleDeleteProject = async () => {
    if (!activeProject) return;
    try {
      await deleteProject(activeProject.id);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete project'));
      setConfirmDeleteProject(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newProjectName.trim();
    if (!trimmed) return;
    setCreatingProject(true);
    try {
      await createProject(trimmed, newProjectCurrency);
      setNewProjectName('');
      setShowNewProject(false);
      showMsg(`Project "${trimmed}" created`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create project'));
    } finally {
      setCreatingProject(false);
    }
  };

  return (
    <div className="space-y-5 pb-4">
      {feedback && (
        <div className="text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-xl p-3">
          {feedback}
        </div>
      )}
      {error && (
        <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
          {error}
        </div>
      )}

      {/* Account & Project Info */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {editingProjectName ? (
              <form onSubmit={handleSaveProjectName} className="flex items-center gap-1.5">
                <input
                  type="text"
                  required
                  autoFocus
                  value={projectNameDraft}
                  onChange={(e) => setProjectNameDraft(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1 text-sm font-bold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <button
                  type="submit"
                  className="p-1.5 rounded-lg bg-teal-700 text-white"
                  title="Save project name"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProjectName(false)}
                  className="p-1.5 rounded-lg bg-slate-100 text-slate-600"
                  title="Cancel"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-bold text-slate-900 truncate">{activeProject?.name}</p>
                {isOwner && activeProject && (
                  <button
                    type="button"
                    onClick={() => {
                      setProjectNameDraft(activeProject.name);
                      setEditingProjectName(true);
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-slate-100"
                    title="Rename project"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
            <p className="text-xs text-slate-500 mt-0.5">
              {user?.email} · <span className="capitalize font-medium">{myRole}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>

        {isOwner && activeProject && (
          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-600">Currency</span>
              <select
                value={activeProject.currency}
                onChange={(e) => updateProject({ currency: e.target.value })}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-xl bg-white"
              >
                <option value="₹">₹ (INR)</option>
                <option value="$">$ (USD)</option>
                <option value="€">€ (EUR)</option>
                <option value="£">£ (GBP)</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              {confirmDeleteProject ? (
                <div className="flex items-center gap-2 w-full">
                  <button
                    type="button"
                    onClick={handleDeleteProject}
                    className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Confirm Delete Project
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteProject(false)}
                    className="px-3 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteProject(true)}
                    className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete Project
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewProject((v) => !v)}
                    className="text-xs font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> New Project
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {!isOwner && (
          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => setShowNewProject((v) => !v)}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New Project
            </button>
          </div>
        )}

        {showNewProject && (
          <form onSubmit={handleCreateProject} className="pt-2 border-t border-slate-100 flex gap-2">
            <input
              type="text"
              required
              autoFocus
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Project name (e.g. Guest House)"
              className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <select
              value={newProjectCurrency}
              onChange={(e) => setNewProjectCurrency(e.target.value)}
              className="px-2.5 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white"
            >
              <option value="₹">₹</option>
              <option value="$">$</option>
              <option value="€">€</option>
              <option value="£">£</option>
            </select>
            <button
              type="submit"
              disabled={creatingProject}
              className="px-3 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              {creatingProject ? 'Creating...' : 'Create'}
            </button>
          </form>
        )}
      </section>

      {/* Phases & Budgets */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-teal-700" />
          Phases &amp; Budgets
        </h3>

        <div className="space-y-2">
          {phases.map((phase) => {
            const draft = editingBudgets[phase.id];
            const isDirty = draft !== undefined;
            const isRenaming = editingPhaseId === phase.id;

            return (
              <div
                key={phase.id}
                className="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0"
              >
                {isRenaming ? (
                  <div className="flex-1 flex items-center gap-1 min-w-0">
                    <input
                      type="text"
                      autoFocus
                      value={phaseNameDraft}
                      onChange={(e) => setPhaseNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSavePhaseName(phase.id);
                        } else if (e.key === 'Escape') {
                          setEditingPhaseId(null);
                        }
                      }}
                      className="flex-1 min-w-0 px-2 py-1 text-xs font-semibold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                    <button
                      type="button"
                      onClick={() => handleSavePhaseName(phase.id)}
                      className="p-1 rounded-lg bg-teal-700 text-white"
                      title="Save name"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPhaseId(null)}
                      className="p-1 rounded-lg bg-slate-100 text-slate-600"
                      title="Cancel"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center gap-1 min-w-0">
                    <span className="text-xs font-semibold text-slate-800 truncate">
                      {phase.name}
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPhaseId(phase.id);
                          setPhaseNameDraft(phase.name);
                        }}
                        className="p-1 rounded text-slate-300 hover:text-teal-700"
                        title="Rename phase"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}

                <input
                  type="number"
                  inputMode="decimal"
                  disabled={!canEdit}
                  placeholder="Budget"
                  value={isDirty ? draft : phase.budget ?? ''}
                  onChange={(e) =>
                    setEditingBudgets((prev) => ({ ...prev, [phase.id]: e.target.value }))
                  }
                  className="w-24 px-2.5 py-1 text-xs text-right border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-50"
                />

                {isDirty && (
                  <button
                    type="button"
                    onClick={() => handleSaveBudget(phase.id)}
                    className="p-1.5 rounded-lg bg-teal-700 text-white"
                    title="Save budget"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => deletePhase(phase.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600"
                    title="Delete phase"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {canEdit && (
          <form onSubmit={handleAddPhase} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={newPhaseName}
              onChange={(e) => setNewPhaseName(e.target.value)}
              placeholder="New phase (e.g. Borewell)"
              className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <input
              type="number"
              inputMode="decimal"
              value={newPhaseBudget}
              onChange={(e) => setNewPhaseBudget(e.target.value)}
              placeholder="Budget"
              className="w-20 shrink-0 px-2.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              type="submit"
              className="shrink-0 px-3 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>
        )}
      </section>

      {/* Tags */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <TagIcon className="w-4 h-4 text-teal-700" />
            Tags &amp; Categories
          </h3>
        </div>

        <div className="space-y-3">
          {groupTagsByCategory(tags).map((group) => (
            <div key={group.category} className="space-y-1.5">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {group.category}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-white"
                    style={{ backgroundColor: tag.color }}
                  >
                    {tag.name}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => deleteTag(tag.id)}
                        className="hover:opacity-75"
                        title="Remove tag"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {canEdit && missingRecommendedTags.length > 0 && (
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                Recommended tags to add
              </span>
              <button
                type="button"
                disabled={addingRecommended}
                onClick={handleAddAllRecommendedTags}
                className="text-[11px] font-semibold text-teal-700 hover:underline disabled:opacity-50"
              >
                {addingRecommended ? 'Adding...' : `+ Add all (${missingRecommendedTags.length})`}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {missingRecommendedTags.map((rec) => (
                <button
                  key={rec.name}
                  type="button"
                  onClick={() => handleAddRecommendedTag(rec.name, rec.color)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-white border border-slate-200 text-slate-600 hover:border-teal-600 hover:text-teal-700 transition"
                >
                  <Plus className="w-3 h-3" />
                  {rec.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {canEdit && (
          <form onSubmit={handleAddTag} className="flex items-center gap-2">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="New tag (e.g. Granite)"
              className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              type="submit"
              className="shrink-0 px-3 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>
        )}
      </section>

      {/* Team / Multi-user Members */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-teal-700" />
          Team &amp; Family Access
        </h3>

        <div className="space-y-2">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 last:border-0"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">{m.email}</p>
                <p className="text-[10px] text-slate-400">
                  {m.user_id ? 'Active' : 'Pending sign-in'}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isOwner && m.user_id !== user?.id ? (
                  <>
                    <select
                      value={m.role}
                      onChange={(e) => updateMemberRole(m.id, e.target.value as MemberRole)}
                      className="px-2 py-1 text-[11px] font-semibold border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="editor">Editor</option>
                      <option value="viewer">Viewer</option>
                      <option value="owner">Owner</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeMember(m.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                      title="Remove member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-semibold text-slate-600 capitalize">
                    {m.role}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {isOwner && (
          <form onSubmit={handleInvite} className="space-y-2 pt-1">
            <div className="flex gap-2">
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="Invite email (family / supervisor)"
                className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as MemberRole)}
                className="shrink-0 px-2.5 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white"
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              Invite Member
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
