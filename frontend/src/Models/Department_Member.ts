// Models/Department_Member.ts
import type { PaginatedResponse } from '../Services/UtilisateurService';

export interface DepartmentMember {
  id: number;
  department_id: number;
  utilisateur_id: number | null; // null = personne sans compte
  nom: string;
  telephone: string | null;
  email: string | null;
  adresse: string | null;
  created_at: string;
  updated_at: string;
  department: { id: number; nom: string } | null;
  utilisateur: {
    id: number;
    nom: string;
    prenom: string;
    photo: string | null;
    photo_url: string | null;
    role: 'admin' | 'berger';
    status: 'actif' | 'inactif' | 'suspendu';
  } | null;
}

export interface DepartmentMemberPayload {
  department_id: number;
  utilisateur_id?: number | null;
  nom?: string | null; // obligatoire sans compte
  telephone?: string | null;
  email?: string | null;
  adresse?: string | null;
}

export interface DepartmentMemberFilters {
  department_id?: number | string;
  search?: string; // nom, téléphone, e-mail ou adresse
  type?: 'compte' | 'externe';
  page?: number;
  per_page?: number;
}

// Utilisateur actif pas encore membre du département
export interface DepartmentCandidat {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  numero: string;
  photo_url: string | null;
  role: 'admin' | 'berger';
}

export type DepartmentMemberPage = PaginatedResponse<DepartmentMember>;

export interface DepartmentMemberResponse {
  message: string;
  data: DepartmentMember;
}