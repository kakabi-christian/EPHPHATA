// Services/AvailabilitiesService.ts
import api from './api';
import type {
  Availability,
  AvailabilityFilters,
  AvailabilityPayload,
  AvailabilityResponse,
  AvailabilityUpdatePayload,
  PaginatedAvailabilities,
} from '../Models/Availabilities';

export type ExportFormat = 'excel' | 'pdf';

const URL = '/availabilities';

// Les filtres vides ne sont pas envoyés
const nettoyer = (filters: AvailabilityFilters) =>
  Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined)
  );

// Déclenche le téléchargement du fichier renvoyé par Laravel
const downloadBlob = (data: Blob, headers: Record<string, any>, fallbackName: string) => {
  const disposition = headers?.['content-disposition'] as string | undefined;
  const match = disposition?.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
  const filename = match?.[1] ? decodeURIComponent(match[1]) : fallbackName;

  const url = window.URL.createObjectURL(new Blob([data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const availabilitiesService = {
  // Toute la plateforme (admin) : GET /api/availabilities
  async getAll(filters: AvailabilityFilters = {}): Promise<PaginatedAvailabilities> {
    const response = await api.get<PaginatedAvailabilities>(URL, { params: nettoyer(filters) });
    return response.data;
  },

  // Mes brebis (berger connecté) : GET /api/mes-availabilities
  async getMine(filters: AvailabilityFilters = {}): Promise<PaginatedAvailabilities> {
    const response = await api.get<PaginatedAvailabilities>('/mes-availabilities', {
      params: nettoyer(filters),
    });
    return response.data;
  },

  // Export de toutes les disponibilités (admin) : GET /api/availabilities/export/{excel|pdf}
  async exportAll(format: ExportFormat, filters: AvailabilityFilters = {}): Promise<void> {
    const response = await api.get<Blob>(`${URL}/export/${format}`, {
      params: nettoyer(filters),
      responseType: 'blob',
    });
    const ext = format === 'excel' ? 'xlsx' : 'pdf';
    downloadBlob(response.data, response.headers, `disponibilites.${ext}`);
  },

  // Export des disponibilités de mes brebis (berger) : GET /api/mes-availabilities/export/{excel|pdf}
  async exportMine(format: ExportFormat, filters: AvailabilityFilters = {}): Promise<void> {
    const response = await api.get<Blob>(`/mes-availabilities/export/${format}`, {
      params: nettoyer(filters),
      responseType: 'blob',
    });
    const ext = format === 'excel' ? 'xlsx' : 'pdf';
    downloadBlob(response.data, response.headers, `mes-disponibilites.${ext}`);
  },

  // Détail : GET /api/availabilities/{id}
  async getById(id: number): Promise<Availability> {
    const response = await api.get<{ data: Availability }>(`${URL}/${id}`);
    return response.data.data;
  },

  // Enregistrer une réponse : POST /api/availabilities
  async create(payload: AvailabilityPayload): Promise<AvailabilityResponse> {
    const response = await api.post<AvailabilityResponse>(URL, payload);
    return response.data;
  },

  // Changer le statut ou le motif : PUT /api/availabilities/{id}
  async update(id: number, payload: AvailabilityUpdatePayload): Promise<AvailabilityResponse> {
    const response = await api.put<AvailabilityResponse>(`${URL}/${id}`, payload);
    return response.data;
  },

  // Supprimer : DELETE /api/availabilities/{id}
  async remove(id: number): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`${URL}/${id}`);
    return response.data;
  },
};