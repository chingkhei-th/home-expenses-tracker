import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Expense, MemberRole, Phase, Project, ProjectMember, Tag } from '../types';

interface AppContextValue {
  session: Session | null;
  user: User | null;
  authLoading: boolean;
  projectsLoading: boolean;
  dataLoading: boolean;
  error: string | null;
  projects: Project[];
  activeProject: Project | null;
  setActiveProjectId: (id: string) => void;
  myRole: MemberRole | null;
  canEdit: boolean;
  isOwner: boolean;
  phases: Phase[];
  tags: Tag[];
  expenses: Expense[];
  members: ProjectMember[];
  lastUsedPhaseId: string | null;
  refreshProjectData: () => Promise<void>;
  createProject: (name: string, currency?: string) => Promise<void>;
  updateProject: (updates: { name?: string; currency?: string }) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  addExpense: (input: {
    amount: number;
    phase_id: string | null;
    expense_date: string;
    note: string;
    tag_ids: string[];
  }) => Promise<void>;
  updateExpense: (
    id: string,
    input: {
      amount: number;
      phase_id: string | null;
      expense_date: string;
      note: string;
      tag_ids: string[];
    }
  ) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addPhase: (name: string, budget: number | null) => Promise<void>;
  updatePhase: (id: string, updates: { name?: string; budget?: number | null; sort_order?: number }) => Promise<void>;
  deletePhase: (id: string) => Promise<void>;
  addTag: (name: string, color?: string) => Promise<Tag | null>;
  deleteTag: (id: string) => Promise<void>;
  inviteMember: (email: string, role: MemberRole) => Promise<void>;
  updateMemberRole: (id: string, role: MemberRole) => Promise<void>;
  removeMember: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const ACTIVE_PROJECT_KEY = 'buildtrack_active_project_id';
const LAST_PHASE_KEY = 'buildtrack_last_phase_id';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(() =>
    localStorage.getItem(ACTIVE_PROJECT_KEY)
  );
  const [lastUsedPhaseId, setLastUsedPhaseId] = useState<string | null>(() =>
    localStorage.getItem(LAST_PHASE_KEY)
  );

  const [phases, setPhases] = useState<Phase[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);

  const setActiveProjectId = useCallback((id: string) => {
    localStorage.setItem(ACTIVE_PROJECT_KEY, id);
    setActiveProjectIdState(id);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      setProjectsLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!data.session?.user) {
        setProjectsLoading(false);
      }
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession?.user) {
        setProjectsLoading(true);
      } else {
        setProjectsLoading(false);
      }
      setSession(nextSession);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProjects = useCallback(async () => {
    if (!supabase || !session?.user) {
      setProjects([]);
      setProjectsLoading(false);
      return;
    }

    setProjectsLoading(true);
    setError(null);
    try {
      // Claim any pending email invites for this logged-in user
      await supabase.rpc('claim_project_invites');

      const { data, error: projErr } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: true });

      if (projErr) {
        setError(projErr.message);
        return;
      }

      const list = (data ?? []) as Project[];
      setProjects(list);

      if (list.length > 0) {
        const savedExists = list.some((p) => p.id === activeProjectId);
        if (!savedExists) {
          setActiveProjectId(list[0].id);
        }
      }
    } finally {
      setProjectsLoading(false);
    }
  }, [session?.user, activeProjectId, setActiveProjectId]);

  useEffect(() => {
    if (session?.user) {
      loadProjects();
    } else {
      setProjects([]);
      setPhases([]);
      setTags([]);
      setExpenses([]);
      setMembers([]);
      setProjectsLoading(false);
    }
  }, [session?.user, loadProjects]);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

  const refreshProjectData = useCallback(async () => {
    if (!supabase || !activeProject) return;
    setDataLoading(true);
    setError(null);

    try {
      const [phasesRes, tagsRes, expensesRes, membersRes] = await Promise.all([
        supabase
          .from('phases')
          .select('*')
          .eq('project_id', activeProject.id)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('tags')
          .select('*')
          .eq('project_id', activeProject.id)
          .order('name', { ascending: true }),
        supabase
          .from('expenses')
          .select('*, expense_tags(tag_id)')
          .eq('project_id', activeProject.id)
          .order('expense_date', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase
          .from('project_members')
          .select('*')
          .eq('project_id', activeProject.id)
          .order('created_at', { ascending: true }),
      ]);

      if (phasesRes.error) throw phasesRes.error;
      if (tagsRes.error) throw tagsRes.error;
      if (expensesRes.error) throw expensesRes.error;
      if (membersRes.error) throw membersRes.error;

      setPhases(
        (phasesRes.data ?? []).map((ph) => ({
          ...ph,
          budget: ph.budget !== null ? Number(ph.budget) : null,
        }))
      );
      setTags((tagsRes.data ?? []) as Tag[]);
      setMembers((membersRes.data ?? []) as ProjectMember[]);

      const mappedExpenses: Expense[] = (expensesRes.data ?? []).map((e: Record<string, unknown>) => ({
        id: e.id as string,
        project_id: e.project_id as string,
        phase_id: (e.phase_id as string | null) ?? null,
        amount: Number(e.amount),
        expense_date: e.expense_date as string,
        note: (e.note as string | null) ?? null,
        created_by: e.created_by as string,
        created_by_email: (e.created_by_email as string | null) ?? null,
        created_at: e.created_at as string,
        tag_ids: Array.isArray(e.expense_tags)
          ? (e.expense_tags as { tag_id: string }[]).map((et) => et.tag_id)
          : [],
      }));
      setExpenses(mappedExpenses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load project data');
    } finally {
      setDataLoading(false);
    }
  }, [activeProject]);

  useEffect(() => {
    if (activeProject) {
      refreshProjectData();
    }
  }, [activeProject?.id, refreshProjectData]);

  const myMember = members.find((m) => m.user_id === session?.user?.id);
  const myRole: MemberRole | null = myMember?.role ?? null;
  const canEdit = myRole === 'owner' || myRole === 'editor';
  const isOwner = myRole === 'owner';

  const createProject = async (name: string, currency = '₹') => {
    if (!supabase) return;
    const { data, error: err } = await supabase.rpc('create_house_project', {
      project_name: name,
      project_currency: currency,
    });
    if (err) throw err;
    if (data) {
      setActiveProjectId(data as string);
    }
    await loadProjects();
  };

  const updateProject = async (updates: { name?: string; currency?: string }) => {
    if (!supabase || !activeProject) return;
    const { error: err } = await supabase
      .from('projects')
      .update(updates)
      .eq('id', activeProject.id);
    if (err) throw err;
    await loadProjects();
  };

  const deleteProject = async (id: string) => {
    if (!supabase) return;
    const { error: err } = await supabase.from('projects').delete().eq('id', id);
    if (err) throw err;
    if (activeProjectId === id) {
      localStorage.removeItem(ACTIVE_PROJECT_KEY);
      setActiveProjectIdState(null);
    }
    await loadProjects();
  };

  const addExpense = async (input: {
    amount: number;
    phase_id: string | null;
    expense_date: string;
    note: string;
    tag_ids: string[];
  }) => {
    if (!supabase || !activeProject || !session?.user) return;
    const { data: inserted, error: err } = await supabase
      .from('expenses')
      .insert({
        project_id: activeProject.id,
        phase_id: input.phase_id,
        amount: input.amount,
        expense_date: input.expense_date,
        note: input.note.trim() || null,
        created_by: session.user.id,
        created_by_email: session.user.email ?? null,
      })
      .select()
      .single();

    if (err) throw err;

    if (input.tag_ids.length > 0 && inserted) {
      const { error: tagErr } = await supabase.from('expense_tags').insert(
        input.tag_ids.map((tag_id) => ({
          expense_id: inserted.id,
          tag_id,
        }))
      );
      if (tagErr) throw tagErr;
    }

    if (input.phase_id) {
      localStorage.setItem(LAST_PHASE_KEY, input.phase_id);
      setLastUsedPhaseId(input.phase_id);
    }

    await refreshProjectData();
  };

  const updateExpense = async (
    id: string,
    input: {
      amount: number;
      phase_id: string | null;
      expense_date: string;
      note: string;
      tag_ids: string[];
    }
  ) => {
    if (!supabase) return;
    const { error: err } = await supabase
      .from('expenses')
      .update({
        phase_id: input.phase_id,
        amount: input.amount,
        expense_date: input.expense_date,
        note: input.note.trim() || null,
      })
      .eq('id', id);

    if (err) throw err;

    await supabase.from('expense_tags').delete().eq('expense_id', id);
    if (input.tag_ids.length > 0) {
      const { error: tagErr } = await supabase.from('expense_tags').insert(
        input.tag_ids.map((tag_id) => ({
          expense_id: id,
          tag_id,
        }))
      );
      if (tagErr) throw tagErr;
    }

    await refreshProjectData();
  };

  const deleteExpense = async (id: string) => {
    if (!supabase) return;
    const { error: err } = await supabase.from('expenses').delete().eq('id', id);
    if (err) throw err;
    await refreshProjectData();
  };

  const addPhase = async (name: string, budget: number | null) => {
    if (!supabase || !activeProject) return;
    const maxOrder = phases.reduce((max, p) => Math.max(max, p.sort_order), 0);
    const { error: err } = await supabase.from('phases').insert({
      project_id: activeProject.id,
      name: name.trim(),
      budget,
      sort_order: maxOrder + 1,
    });
    if (err) throw err;
    await refreshProjectData();
  };

  const updatePhase = async (
    id: string,
    updates: { name?: string; budget?: number | null; sort_order?: number }
  ) => {
    if (!supabase) return;
    const { error: err } = await supabase.from('phases').update(updates).eq('id', id);
    if (err) throw err;
    await refreshProjectData();
  };

  const deletePhase = async (id: string) => {
    if (!supabase) return;
    const { error: err } = await supabase.from('phases').delete().eq('id', id);
    if (err) throw err;
    await refreshProjectData();
  };

  const addTag = async (name: string, color = '#0f766e'): Promise<Tag | null> => {
    if (!supabase || !activeProject) return null;
    const { data, error: err } = await supabase
      .from('tags')
      .insert({
        project_id: activeProject.id,
        name: name.trim(),
        color,
      })
      .select()
      .single();
    if (err) throw err;
    await refreshProjectData();
    return data as Tag;
  };

  const deleteTag = async (id: string) => {
    if (!supabase) return;
    const { error: err } = await supabase.from('tags').delete().eq('id', id);
    if (err) throw err;
    await refreshProjectData();
  };

  const inviteMember = async (email: string, role: MemberRole) => {
    if (!supabase || !activeProject) return;
    const { error: err } = await supabase.from('project_members').insert({
      project_id: activeProject.id,
      email: email.trim().toLowerCase(),
      role,
    });
    if (err) throw err;
    await refreshProjectData();
  };

  const updateMemberRole = async (id: string, role: MemberRole) => {
    if (!supabase) return;
    const { error: err } = await supabase.from('project_members').update({ role }).eq('id', id);
    if (err) throw err;
    await refreshProjectData();
  };

  const removeMember = async (id: string) => {
    if (!supabase) return;
    const { error: err } = await supabase.from('project_members').delete().eq('id', id);
    if (err) throw err;
    await refreshProjectData();
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  return (
    <AppContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        authLoading,
        projectsLoading,
        dataLoading,
        error,
        projects,
        activeProject,
        setActiveProjectId,
        myRole,
        canEdit,
        isOwner,
        phases,
        tags,
        expenses,
        members,
        lastUsedPhaseId,
        refreshProjectData,
        createProject,
        updateProject,
        deleteProject,
        addExpense,
        updateExpense,
        deleteExpense,
        addPhase,
        updatePhase,
        deletePhase,
        addTag,
        deleteTag,
        inviteMember,
        updateMemberRole,
        removeMember,
        signOut,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
