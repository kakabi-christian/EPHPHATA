// Models/sunday_service.ts
// Models/sunday_service.ts

export type SundayServiceStatus = 'scheduled' | 'cancelled' | 'completed';

export const STATUS_LABELS: Record<SundayServiceStatus, string> = {
  scheduled: 'Programmé',
  cancelled: 'Annulé',
  completed: 'Terminé',
};

export interface SundayService {
  id: number;
  service_date: string;        // AAAA-MM-JJ
  start_time: string | null;   // HH:MM:SS
  location: string;
  status: SundayServiceStatus;
  is_auto_generated: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// Création : POST /sunday-services
export interface SundayServicePayload {
  service_date: string;        // un dimanche, AAAA-MM-JJ
  start_time?: string | null;  // HH:MM
  location?: string;
  status?: SundayServiceStatus;
  notes?: string | null;
}

// Modification : PUT /sunday-services/{id}
export type SundayServiceUpdatePayload = Partial<SundayServicePayload>;

// Filtres de la liste : GET /sunday-services
export interface SundayServiceFilters {
  search?: string;
  status?: SundayServiceStatus;
  period?: 'upcoming' | 'past';
  from?: string;
  to?: string;
  is_auto_generated?: 0 | 1;
  sort?: 'asc' | 'desc';
  per_page?: number;
  page?: number;
}

// Réponse paginée de Laravel
export interface PaginatedSundayServices {
  data: SundayService[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

// Réponse après création ou modification
export interface SundayServiceResponse {
  message: string;
  data: SundayService;
}