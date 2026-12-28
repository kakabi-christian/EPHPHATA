// Services/stats.ts
import api from './api';
import type {
  PaginatedStatsBrebis,
  StatsBrebisFilters,
  StatsFilters,
  StatsOverview,
} from '../Models/Stats';

// Les filtres vides ne sont pas envoyés
const nettoyer = (filters: object) =>
  Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined)
  );

export const statsService = {
  // Vue d'ensemble : GET /api/stats
  async getOverview(filters: StatsFilters = {}): Promise<StatsOverview> {
    const response = await api.get<StatsOverview>('/stats', { params: nettoyer(filters) });
    return response.data;
  },

  // Détail par brebis, paginé : GET /api/stats/brebis
  async getBrebis(filters: StatsBrebisFilters = {}): Promise<PaginatedStatsBrebis> {
    const response = await api.get<PaginatedStatsBrebis>('/stats/brebis', {
      params: nettoyer(filters),
    });
    return response.data;
  },
};