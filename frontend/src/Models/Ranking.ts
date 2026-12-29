// Models/Ranking.ts

export type RankingPeriode = 'jour' | 'semaine' | 'mois' | 'annee' | 'tout';

export type RankingTri =
  | 'position'
  | 'presents_count'
  | 'present_brebis'
  | 'total_brebis'
  | 'new_brebis'
  | 'absents_count'
  | 'attendance_rate';

export interface RankingBerger {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  numero: string;
  photo: string | null;
  status: 'actif' | 'inactif' | 'suspendu';
}

export interface Ranking {
  id: number;
  berger_id: number;
  berger: RankingBerger;

  period_type: RankingPeriode;
  period_start: string;
  period_end: string;

  total_brebis: number;
  new_brebis: number;
  present_brebis: number;

  services_count: number;
  presents_count: number;
  absents_count: number;
  uncertain_count: number;

  attendance_rate: number;
  position: number | null;

  // Messages déjà envoyés (renvoyés par la liste)
  felicite: boolean;
  encourage: boolean;

  created_at: string;
  updated_at: string;
}

// Filtres envoyés à GET /api/rankings
export interface RankingFilters {
  periode?: RankingPeriode;
  date?: string; // AAAA-MM-JJ
  search?: string;
  presence?: 'avec' | 'sans';
  min_presents?: number;
  max_presents?: number;
  min_brebis?: number;
  tri?: RankingTri;
  direction?: 'asc' | 'desc';
  per_page?: number;
  page?: number;
}

// Réponse paginée de Laravel
export interface RankingPage {
  data: Ranking[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface RankingMessageResponse {
  message: string;
}