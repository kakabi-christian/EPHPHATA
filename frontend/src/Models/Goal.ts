// models/Goal.ts

export type GoalPeriod = 'day' | 'week' | 'month' | 'semester' | 'custom';

export type GoalStatus = 'in_progress' | 'achieved' | 'not_achieved' | 'cancelled';

export interface GoalUtilisateur {
  id: number;
  nom: string;
  prenom: string;
}

export interface Goal {
  id: number;
  utilisateur_id: number;
  title: string | null;
  period: GoalPeriod;
  start_date: string; // ex. "2026-01-01T00:00:00.000000Z"
  end_date: string;
  initial_count: number;
  target_count: number;
  final_count: number | null;
  status: GoalStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;

  // Calculés par l'API
  current_count: number;
  gained: number;
  remaining: number;
  progress: number; // 0 à 100

  utilisateur?: GoalUtilisateur;
}

// POST /api/goals
export interface CreateGoalPayload {
  title?: string | null;
  period?: GoalPeriod;
  start_date: string; // "YYYY-MM-DD"
  end_date: string;
  target_count: number;
  notes?: string | null;
}

// PATCH /api/goals/{id}
export type UpdateGoalPayload = Partial<CreateGoalPayload> & {
  status?: 'cancelled';
};

// GET /api/goals
export interface GoalFilters {
  search?: string;
  status?: GoalStatus;
  period?: GoalPeriod;
  from?: string;
  to?: string;
  overdue?: 0 | 1; // "true" en texte serait refusé par Laravel
  utilisateur_id?: number; // admin seulement
  sort?: 'start_date' | 'end_date' | 'target_count' | 'created_at';
  direction?: 'asc' | 'desc';
  per_page?: number;
  page?: number;
}

export interface PaginatedGoals {
  data: Goal[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  next_page_url: string | null;
  prev_page_url: string | null;
}

export const GOAL_PERIOD_LABELS: Record<GoalPeriod, string> = {
  day: 'Jour',
  week: 'Semaine',
  month: 'Mois',
  semester: 'Semestre',
  custom: 'Personnalisé',
};

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  in_progress: 'En cours',
  achieved: 'Atteint',
  not_achieved: 'Non atteint',
  cancelled: 'Annulé',
};