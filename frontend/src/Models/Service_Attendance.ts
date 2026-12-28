// src/Models/Service_Attendance.ts

export type CulteStatus = 'scheduled' | 'cancelled' | 'completed';

export interface CulteCompte {
  id: number;
  service_date: string;             // "2027-01-03T00:00:00.000000Z"
  start_time: string | null;
  location: string;
  status: CulteStatus;
  attendances_count: number;        // nombre de comptages du culte
  attendances_max_present_count: number; // pic du culte
}

export interface ServiceAttendance {
  id: number;
  sunday_service_id: number;
  counted_at: string;               // "10:30:00"
  present_count: number;
  notes: string | null;
  recorded_by: number | null;
  created_at: string;
  updated_at: string;
  sunday_service: CulteCompte;
  auteur: { id: number; nom: string; prenom: string } | null;
}

export interface ServiceAttendancePayload {
  sunday_service_id: number;
  counted_at: string;               // "HH:MM"
  present_count: number;
  notes?: string | null;
}

export interface ServiceAttendanceFilters {
  sunday_service_id?: number;
  status?: CulteStatus;
  from?: string;                    // "AAAA-MM-JJ"
  to?: string;
  time_from?: string;               // "HH:MM"
  time_to?: string;
  min_count?: number;
  max_count?: number;
  search?: string;
  sort?: 'service_date' | 'counted_at' | 'present_count' | 'created_at';
  direction?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
}

export interface ServiceAttendancePage {
  data: ServiceAttendance[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
  resume: {
    comptages: number;
    cultes: number;
    record: number;
    moyenne_pic: number;
  };
}