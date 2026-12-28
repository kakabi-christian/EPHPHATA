// src/Services/BrebisService.ts
import api from './api';
import type { Brebis, BrebisPayload, BrebisResponse } from '../Models/Brebis';
import type { PaginatedResponse } from './UtilisateurService';

export type ExportFormat = 'excel' | 'pdf';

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

export const brebisService = {
  // Toute la plateforme (admin) : GET /api/brebis
  async getAll(page = 1, perPage = 10, search = ''): Promise<PaginatedResponse<Brebis>> {
    const response = await api.get<PaginatedResponse<Brebis>>('/brebis', {
      params: { page, per_page: perPage, search: search.trim() || undefined },
    });
    return response.data;
  },

  // Mes brebis (berger connecté) : GET /api/mes-brebis
  async getMine(page = 1, perPage = 10, search = ''): Promise<PaginatedResponse<Brebis>> {
    const response = await api.get<PaginatedResponse<Brebis>>('/mes-brebis', {
      params: { page, per_page: perPage, search: search.trim() || undefined },
    });
    return response.data;
  },

  // Export de toutes les brebis (admin) : GET /api/brebis/export/{excel|pdf}
  async exportAll(format: ExportFormat, search = ''): Promise<void> {
    const response = await api.get<Blob>(`/brebis/export/${format}`, {
      params: { search: search.trim() || undefined },
      responseType: 'blob',
    });
    const ext = format === 'excel' ? 'xlsx' : 'pdf';
    downloadBlob(response.data, response.headers, `brebis.${ext}`);
  },

  // Export de mes brebis (berger connecté) : GET /api/mes-brebis/export/{excel|pdf}
  async exportMine(format: ExportFormat, search = ''): Promise<void> {
    const response = await api.get<Blob>(`/mes-brebis/export/${format}`, {
      params: { search: search.trim() || undefined },
      responseType: 'blob',
    });
    const ext = format === 'excel' ? 'xlsx' : 'pdf';
    downloadBlob(response.data, response.headers, `mes-brebis.${ext}`);
  },

  // Détail : GET /api/brebis/{id}
  async getById(id: number): Promise<Brebis> {
    const response = await api.get<{ data: Brebis }>(`/brebis/${id}`);
    return response.data.data;
  },

  // Création : POST /api/brebis
  async create(payload: BrebisPayload): Promise<BrebisResponse> {
    const response = await api.post<BrebisResponse>('/brebis', payload);
    return response.data;
  },

  // Modification : PUT /api/brebis/{id}
  async update(id: number, payload: BrebisPayload): Promise<BrebisResponse> {
    const response = await api.put<BrebisResponse>(`/brebis/${id}`, payload);
    return response.data;
  },

  // Suppression : DELETE /api/brebis/{id}
  async remove(id: number): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`/brebis/${id}`);
    return response.data;
  },

  // Lien WhatsApp préparé : POST /api/brebis/{id}/whatsapp
  async whatsapp(id: number, message?: string): Promise<string> {
    const response = await api.post<{ url: string }>(`/brebis/${id}/whatsapp`, {
      message: message?.trim() || undefined,
    });
    return response.data.url;
  },
};