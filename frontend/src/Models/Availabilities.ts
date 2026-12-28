// Models/Availabilities.ts
// Models/Availabilities.ts
import type { Brebis } from './Brebis';
import type { SundayService } from './Sunday_Service';
import type { Utilisateur } from './Utilisateur';

export type AvailabilityStatus = 'pending' | 'present' | 'absent' | 'uncertain';

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  pending: 'En attente',
  present: 'Présent',
  absent: 'Absent',
  uncertain: 'Incertain',
};

export interface Availability {
  id: number;
  brebis_id: number;
  sunday_service_id: number;
  status: AvailabilityStatus;
  absence_reason: string | null;
  // La relation Laravel « updatedBy » remplace l'identifiant par l'utilisateur
  updated_by: Utilisateur | null;
  created_at: string;
  updated_at: string;
  brebis?: Brebis;
  sunday_service?: SundayService;
}

// Création : POST /availabilities
export interface AvailabilityPayload {
  brebis_id: number;
  sunday_service_id: number;
  status?: AvailabilityStatus;
  absence_reason?: string | null;
}

// Modification : PUT /availabilities/{id}
export interface AvailabilityUpdatePayload {
  status: AvailabilityStatus;
  absence_reason?: string | null;
}

// Filtres : GET /availabilities
export interface AvailabilityFilters {
  sunday_service_id?: number;
  brebis_id?: number;
  status?: AvailabilityStatus;
  search?: string;
  per_page?: number;
  page?: number;
}

export interface PaginatedAvailabilities {
  data: Availability[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface AvailabilityResponse {
  message: string;
  data: Availability;
}