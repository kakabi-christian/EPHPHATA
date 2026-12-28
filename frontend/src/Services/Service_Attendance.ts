// src/Services/Service_Attendance.ts
import api from './api';
import type {
  ServiceAttendance,
  ServiceAttendanceFilters,
  ServiceAttendancePage,
  ServiceAttendancePayload,
} from '../Models/Service_Attendance';

const URL = '/service-attendances';

// Laravel attend "HH:MM" mais renvoie "HH:MM:SS"
const formaterHeure = <T extends Partial<ServiceAttendancePayload>>(payload: T): T =>
  payload.counted_at ? { ...payload, counted_at: payload.counted_at.slice(0, 5) } : payload;

export const serviceAttendanceService = {
  // Liste paginée, filtrée et triée, avec le résumé
  async getAll(filters: ServiceAttendanceFilters = {}): Promise<ServiceAttendancePage> {
    const response = await api.get<ServiceAttendancePage>(URL, { params: filters });
    return response.data;
  },

  // Détail d'un comptage
  async getById(id: number): Promise<ServiceAttendance> {
    const response = await api.get<{ data: ServiceAttendance }>(`${URL}/${id}`);
    return response.data.data;
  },

  // Nouveau comptage
  async create(payload: ServiceAttendancePayload) {
    const response = await api.post<{ message: string; data: ServiceAttendance }>(URL, formaterHeure(payload));
    return response.data;
  },

  // Correction
  async update(id: number, payload: Partial<ServiceAttendancePayload>) {
    const response = await api.put<{ message: string; data: ServiceAttendance }>(
      `${URL}/${id}`,
      formaterHeure(payload),
    );
    return response.data;
  },

  // Suppression
  async remove(id: number) {
    const response = await api.delete<{ message: string }>(`${URL}/${id}`);
    return response.data;
  },
};