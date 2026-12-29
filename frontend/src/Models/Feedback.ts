// Models/Feedback.ts

export interface FeedbackUtilisateur {
  id: number;
  nom: string;
  prenom: string;
}

export interface Feedback {
  id: number;
  utilisateur_id: number;
  rating: number; // 1 à 5
  comment: string | null;
  created_at: string;
  updated_at: string;

  // Présent dans GET /api/feedbacks et GET /api/feedbacks/{id}
  utilisateur?: FeedbackUtilisateur;
}

// POST /api/feedbacks (crée ou met à jour) et PATCH /api/feedbacks/{id}
export interface FeedbackPayload {
  rating: number;
  comment?: string | null;
}

// GET /api/feedbacks
export interface FeedbackFilters {
  rating?: number;
  search?: string;
  per_page?: number;
  page?: number;
}

export interface PaginatedFeedbacks {
  data: Feedback[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  next_page_url: string | null;
  prev_page_url: string | null;
}

export const RATING_LABELS: Record<number, string> = {
  1: 'Très insatisfait',
  2: 'Insatisfait',
  3: 'Moyen',
  4: 'Satisfait',
  5: 'Très satisfait',
};