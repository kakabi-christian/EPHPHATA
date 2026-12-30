// src/services/utilisateurService.ts
import api from './api';
import type { Utilisateur, UserRole } from '../Models/Utilisateur';

// Si la variable du .env n'est pas lue, on utilise l'adresse locale de Laravel
const STORAGE_URL = String(
  import.meta.env.VITE_STORAGE_URL || 'http://127.0.0.1:8000/storage'
).replace(/\/$/, '');

/** Adresse complète de la photo, ou null s'il n'y en a pas */
export const photoSrc = (photo?: string | null): string | null =>
  photo ? `${STORAGE_URL}/${photo.replace(/^\//, '')}` : null;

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

export type ExportFormat = 'excel' | 'pdf';

// Filtres facultatifs de l'export
export interface ExportUtilisateursFilters {
  search?: string;
  role?: UserRole;
  status?: 'actif' | 'inactif';
}

// Mêmes règles que le backend
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PHOTO_TAILLE_MAX = 2 * 1024 * 1024; // 2 Mo

/** Retourne le message d'erreur, ou null si la photo est acceptée */
export const verifierPhoto = (fichier: File): string | null => {
  if (!PHOTO_TYPES.includes(fichier.type)) return 'Format non accepté. Utilisez JPG, PNG ou WEBP.';
  if (fichier.size > PHOTO_TAILLE_MAX) return 'Photo trop lourde : 2 Mo maximum.';
  return null;
};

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

  // Photo de profil : POST /api/utilisateurs/{id}/photo
  async uploadPhoto(id: number, fichier: File) {
    const erreur = verifierPhoto(fichier);
    if (erreur) throw new Error(erreur);

    const formData = new FormData();
    formData.append('photo', fichier);

    try {
      const response = await api.post<{ message: string; data: Utilisateur }>(
        `/utilisateurs/${id}/photo`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      return response.data;
    } catch (e: any) {
      const message =
        e?.response?.status === 413
          ? 'Photo trop lourde : 2 Mo maximum.'
          : e?.response?.data?.errors?.photo?.[0] ??
            e?.response?.data?.message ??
            "L'envoi de la photo a échoué.";
      throw new Error(message);
    }
  },

  // Retrait de la photo de profil : DELETE /api/utilisateurs/{id}/photo
  async deletePhoto(id: number) {
    try {
      const response = await api.delete<{ message: string; data: Utilisateur }>(
        `/utilisateurs/${id}/photo`,
      );
      return response.data;
    } catch (e: any) {
      const message =
        e?.response?.data?.message ?? 'Impossible de retirer la photo de profil.';
      throw new Error(message);
    }
  },

  // Suppression : DELETE /api/utilisateurs/{id}
  async remove(id: number) {
    const response = await api.delete<{ message: string }>(`/utilisateurs/${id}`);
    return response.data;
  },

  // Export (admin) : GET /api/utilisateurs/export/{excel|pdf}
  async exporter(format: ExportFormat, filters: ExportUtilisateursFilters = {}): Promise<void> {
    const response = await api.get<Blob>(`/utilisateurs/export/${format}`, {
      params: filters,
      responseType: 'blob', // indispensable pour recevoir un fichier
    });

    const url = URL.createObjectURL(response.data);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = `utilisateurs_${new Date().toLocaleDateString('fr-CA')}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    URL.revokeObjectURL(url);
  },
};