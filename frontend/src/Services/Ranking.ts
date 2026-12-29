// Services/Ranking.ts
import api from './api';
import type {
  Ranking,
  RankingFilters,
  RankingMessageResponse,
  RankingPage,
  RankingPeriode,
} from '../Models/Ranking';

export const rankingService = {
  // Liste filtrée et paginée : GET /api/rankings
  async getAll(filters: RankingFilters = {}): Promise<RankingPage> {
    // Les filtres vides ne sont pas envoyés
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const response = await api.get<RankingPage>('/rankings', { params });
    return response.data;
  },

  // Détail : GET /api/rankings/{id}
  async getById(id: number): Promise<Ranking> {
    const response = await api.get<{ data: Ranking }>(`/rankings/${id}`);
    return response.data.data;
  },

  // Recalculer une période : POST /api/rankings
  async refresh(periode: RankingPeriode, date?: string): Promise<RankingMessageResponse> {
    const response = await api.post<RankingMessageResponse>('/rankings', { periode, date });
    return response.data;
  },

  // Féliciter un berger : POST /api/rankings/{id}/feliciter
  async feliciter(id: number, message?: string): Promise<RankingMessageResponse> {
    const response = await api.post<RankingMessageResponse>(`/rankings/${id}/feliciter`, { message });
    return response.data;
  },

  // Encourager un berger : POST /api/rankings/{id}/encourager
  async encourager(id: number, message?: string): Promise<RankingMessageResponse> {
    const response = await api.post<RankingMessageResponse>(`/rankings/${id}/encourager`, { message });
    return response.data;
  },

  // Notifier tous les bergers : POST /api/rankings/notify
  async notifyAll(periode: RankingPeriode, date?: string): Promise<RankingMessageResponse> {
    const response = await api.post<RankingMessageResponse>('/rankings/notify', { periode, date });
    return response.data;
  },

  // Supprimer une ligne : DELETE /api/rankings/{id}
  async remove(id: number): Promise<RankingMessageResponse> {
    const response = await api.delete<RankingMessageResponse>(`/rankings/${id}`);
    return response.data;
  },
};