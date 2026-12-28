// Models/Goal_Sunday_Service.ts
import type { PaginatedResponse } from '../Services/UtilisateurService';

export type GoalSundayStatus = 'in_progress' | 'achieved' | 'not_achieved' | 'cancelled';

export interface GoalSundayCulte {
  id: number;
  service_date: string;
  start_time: string | null;
  location: string | null;
  status: 'scheduled' | 'cancelled' | 'completed';
}

export interface GoalSundayService {
  id: number;
  sunday_service_id: number;
  created_by: number | null;
  target_count: number;       // objectif de personnes
  bergers_count: number;      // bergers actifs au moment du partage
  count_per_berger: number;   // part de chaque berger (arrondie au-dessus)
  final_count: number | null; // meilleur comptage du culte
  status: GoalSundayStatus;
  created_at: string;
  updated_at: string;
  sunday_service: GoalSundayCulte;
}

export interface GoalSundayServicePayload {
  sunday_service_id: number;
  target_count: number;
}

export interface GoalSundayDetails {
  total: number;
  bergers: {
    id: number;
    nom: string;
    prenom: string;
    presents: number;
    brebis: { id: number; nom: string; numero: string }[];
  }[];
}

export interface GoalSundayServiceFilters {
  sunday_service_id?: number | string;
  status?: GoalSundayStatus;
  from?: string;
  to?: string;
  search?: string; // lieu du culte
  sort?: 'service_date' | 'target_count' | 'created_at';
  direction?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
}

export type GoalSundayServicePage = PaginatedResponse<GoalSundayService>;

export interface GoalSundayServiceResponse {
  message: string;
  data: GoalSundayService;
}
