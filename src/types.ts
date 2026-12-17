export type MemberRole = 'owner' | 'editor' | 'viewer';

export interface Project {
  id: string;
  name: string;
  currency: string;
  created_by: string;
  created_at: string;
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string | null;
  email: string;
  role: MemberRole;
  created_at: string;
}

export interface Phase {
  id: string;
  project_id: string;
  name: string;
  budget: number | null;
  sort_order: number;
}

export interface Tag {
  id: string;
  project_id: string;
  name: string;
  color: string;
}

export interface Expense {
  id: string;
  project_id: string;
  phase_id: string | null;
  amount: number;
  expense_date: string; // YYYY-MM-DD
  note: string | null;
  created_by: string;
  created_by_email: string | null;
  created_at: string;
  tag_ids: string[];
}

export type TabKey = 'home' | 'expenses' | 'summary' | 'settings';
