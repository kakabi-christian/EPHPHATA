// Services/stats.ts
import api from './api';
import type {
  PaginatedStatsBrebis,
  StatsBrebisFilters,
  StatsFilters,
  StatsOverview,
} from '../Models/Stats';
import type { StatGlobalFilters,StatGlobalResponse  } from '../Models/Stat_Gloabal';

// Les filtres vides ne sont pas envoyés
const nettoyer = (filters: object) =>
  Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined)
  );

/* ============================================================================
 * STATS PERSONNELLES : uniquement la personne connectée
 * ========================================================================== */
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

/* ============================================================================
 * STATS GLOBALES : toute l'application (admin uniquement)
 * ========================================================================== */
export const statsGlobalService = {
  // Toutes les sections filtrées : GET /api/stats-global
  async getAll(filters: StatGlobalFilters = {}): Promise<StatGlobalResponse> {
    const response = await api.get<StatGlobalResponse>('/stats-global', {
      params: nettoyer(filters),
    });
    return response.data;
  },

  // PDF avec les mêmes filtres : GET /api/stats-global/export/pdf
  async exportPdf(filters: StatGlobalFilters = {}): Promise<void> {
    const response = await api.get<Blob>('/stats-global/export/pdf', {
      params: nettoyer(filters),
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `statistiques_${new Date().toLocaleDateString('fr-CA')}.pdf`;
    link.click();
    window.URL.revokeObjectURL(url);
  },
};