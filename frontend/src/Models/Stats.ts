// Models/Stats.ts
import type { Brebis } from './Brebis';

export type StatsPeriod = 'day' | 'week' | 'month' | 'semester' | 'year' | 'all' | 'custom';

export interface StatsFilters {
  period?: StatsPeriod;
  from?: string;               // AAAA-MM-JJ, obligatoire si period = custom
  to?: string;
  sunday_service_id?: number;  // vue d'ensemble uniquement
  brebis_id?: number;
}

export interface StatsBrebisFilters extends Omit<StatsFilters, 'sunday_service_id'> {
  search?: string;
  sort?: 'nom' | 'presents' | 'absents';
  per_page?: number;
  page?: number;
}

export interface StatsObjectif {
  id: number;
  title: string | null;
  period: 'day' | 'week' | 'month' | 'semester' | 'custom';
  start_date: string;
  end_date: string;
  status: 'in_progress' | 'achieved' | 'not_achieved' | 'cancelled';
  initial_count: number;
  target_count: number;
  actuel: number;
  reste: number;
  progression: number;         // de 0 à 100
  echu: boolean;
}

export interface StatsOverview {
  periode: { nom: StatsPeriod; from: string | null; to: string | null };
  brebis: {
    total: number;
    nouvelles: number;
    avec_adresse: number;
    sans_adresse: number;
    evolution: { mois: string; nouvelles: number; total: number }[];
  };
  presences: {
    present: number;
    absent: number;
    uncertain: number;
    pending: number;
    taux_presence: number;
    par_culte: {
      sunday_service_id: number;
      date: string;
      present: number;
      absent: number;
      uncertain: number;
      pending: number;
    }[];
    motifs_absence: { motif: string; total: number }[];
    plus_absentes: { id: number; nom: string; numero: string; absences: number }[];
  };
  cultes: {
    prochain: {
      id: number;
      date: string;
      start_time: string | null;
      location: string;
      brebis_pointees: number;
    } | null;
  };
  objectifs: {
    total: number;
    en_cours: number;
    atteints: number;
    non_atteints: number;
    annules: number;
    taux_reussite: number;
    liste: StatsObjectif[];
  };
  notifications: { total: number; non_lues: number };
  mon_avis: number | null;
}

export type StatsBrebisRow = Brebis & {
  presents: number;
  absents: number;
  incertains: number;
  taux_presence: number;
};

export interface PaginatedStatsBrebis {
  data: StatsBrebisRow[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}