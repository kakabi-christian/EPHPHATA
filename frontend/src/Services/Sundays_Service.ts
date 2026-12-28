// Services/Sundays_Service.ts
import api from './api';
import type {
  PaginatedSundayServices,
  SundayService,
  SundayServiceFilters,
  SundayServicePayload,
  SundayServiceResponse,
  SundayServiceUpdatePayload,
} from '../Models/Sunday_Service';

const URL = '/sunday-services';

export const sundaysService = {
  // Liste paginée et filtrée : GET /api/sunday-services
  async getAll(filters: SundayServiceFilters = {}): Promise<PaginatedSundayServices> {
    // Les filtres vides ne sont pas envoyés
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined)
    );
    const response = await api.get<PaginatedSundayServices>(URL, { params });
    return response.data;
  },

  // Détail : GET /api/sunday-services/{id}
  async getById(id: number): Promise<SundayService> {
    const response = await api.get<{ data: SundayService }>(`${URL}/${id}`);
    return response.data.data;
  },

  // Création (admin) : POST /api/sunday-services
  async create(payload: SundayServicePayload): Promise<SundayServiceResponse> {
    const response = await api.post<SundayServiceResponse>(URL, payload);
    return response.data;
  },

  // Modification (admin) : PUT /api/sunday-services/{id}
  async update(id: number, payload: SundayServiceUpdatePayload): Promise<SundayServiceResponse> {
    const response = await api.put<SundayServiceResponse>(`${URL}/${id}`, payload);
    return response.data;
  },

  // Suppression (admin) : DELETE /api/sunday-services/{id}
  async remove(id: number): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`${URL}/${id}`);
    return response.data;
  },
};