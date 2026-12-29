import api from './api';
import type {
  GoalSundayCulte,
  GoalSundayService,
  GoalSundayServiceFilters,
  GoalSundayServicePage,
  GoalSundayServicePayload,
  GoalSundayServiceResponse,
  GoalSundayDetails,
} from '../Models/Goal_Sunday_Service';

export type {
  GoalSundayCulte,
  GoalSundayService,
  GoalSundayServiceFilters,
  GoalSundayServicePage,
  GoalSundayServicePayload,
  GoalSundayServiceResponse,
  GoalSundayDetails,
};

// Objectif vu par le berger connecté
export interface MonObjectif {
  id: number;
  target_count: number;      // objectif de toute l'église
  count_per_berger: number;  // ma part
  present_count: number;     // mes brebis pointées « Présent »
  sunday_service: {
    id: number;
    service_date: string;
    start_time: string | null;
    location: string;
  };
}

export const goalSundayService = {
  // Liste filtrée et paginée : GET /api/sunday-goals
  async getAll(filters: GoalSundayServiceFilters = {}): Promise<GoalSundayServicePage> {
    const response = await api.get<GoalSundayServicePage>('/sunday-goals', {
      params: { per_page: 5, ...filters },
    });
    return response.data;
  },

  // Détail : GET /api/sunday-goals/{id}
  async getById(id: number): Promise<GoalSundayService> {
    const response = await api.get<{ data: GoalSundayService }>(`/sunday-goals/${id}`);
    return response.data.data;
  },

  // Création (notifie les bergers) : POST /api/sunday-goals
  async create(payload: GoalSundayServicePayload): Promise<GoalSundayServiceResponse> {
    const response = await api.post<GoalSundayServiceResponse>('/sunday-goals', payload);
    return response.data;
  },

  // Modification : PUT /api/sunday-goals/{id}
  async update(id: number, payload: GoalSundayServicePayload): Promise<GoalSundayServiceResponse> {
    const response = await api.put<GoalSundayServiceResponse>(`/sunday-goals/${id}`, payload);
    return response.data;
  },

  // Suppression : DELETE /api/sunday-goals/{id}
  async remove(id: number): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`/sunday-goals/${id}`);
    return response.data;
  },

  // Tous les cultes, pour le menu déroulant : GET /api/sunday-services
  async getCultes(): Promise<GoalSundayCulte[]> {
    let cultes: GoalSundayCulte[] = [];
    let page = 1;
    let dernier = 1;
    do {
      const { data } = await api.get('/sunday-services', { params: { per_page: 100, page } });
      cultes = cultes.concat(Array.isArray(data) ? data : data.data);
      dernier = data.last_page ?? data.meta?.last_page ?? 1;
      page++;
    } while (page <= dernier);

    return cultes.sort((a, b) => b.service_date.localeCompare(a.service_date));
  },

  // Présents par berger : GET /api/sunday-goals/{id}/details
  async getDetails(id: number): Promise<GoalSundayDetails> {
    const response = await api.get<GoalSundayDetails>(`/sunday-goals/${id}/details`);
    return response.data;
  },

  // PDF des présents : GET /api/sunday-goals/{id}/export/pdf
  async exportPresents(id: number, date: string): Promise<void> {
    const response = await api.get<Blob>(`/sunday-goals/${id}/export/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `presents_${date.slice(0, 10)}.pdf`;
    link.click();
    window.URL.revokeObjectURL(url);
  },

  // Nombre de bergers actifs : GET /api/sunday-goals/bergers-count
  async getBergersCount(): Promise<number> {
    const response = await api.get<{ total: number }>('/sunday-goals/bergers-count');
    return response.data.total;
  },

  // Mes objectifs (berger connecté) : GET /api/sunday-goals/mine
  async getMine(): Promise<MonObjectif[]> {
    const response = await api.get<{ data: MonObjectif[] }>('/sunday-goals/mine');
    return response.data.data;
  },
};