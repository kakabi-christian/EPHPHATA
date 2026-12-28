// src/services/utilisateurService.ts
import api from './api';
import type { Utilisateur, UserRole } from '../Models/Utilisateur';

// Format renvoyé par paginate() de Laravel
export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface UpdateUtilisateurPayload {
  nom: string;
  prenom: string;
  email: string;
  numero?: string | null;
  role: UserRole;
  status: 'actif' | 'inactif';
}

export const utilisateurService = {
  // Liste paginée : GET /api/utilisateurs
  async getAll(page = 1, perPage = 10): Promise<PaginatedResponse<Utilisateur>> {
    const response = await api.get<PaginatedResponse<Utilisateur>>('/utilisateurs', {
      params: { page, per_page: perPage },
    });
    return response.data;
  },

  // Recherche par id : GET /api/utilisateurs/{id}
  async getById(id: number): Promise<Utilisateur> {
    const response = await api.get<{ data: Utilisateur }>(`/utilisateurs/${id}`);
    return response.data.data;
  },

  // Modification : PUT /api/utilisateurs/{id}
  async update(id: number, payload: UpdateUtilisateurPayload) {
    const response = await api.put<{ message: string; data: Utilisateur }>(`/utilisateurs/${id}`, payload);
    return response.data;
  },

  // Suppression : DELETE /api/utilisateurs/{id}
  async remove(id: number) {
    const response = await api.delete<{ message: string }>(`/utilisateurs/${id}`);
    return response.data;
  },
};