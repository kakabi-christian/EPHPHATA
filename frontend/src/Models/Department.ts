// Models/Department.ts
// Models/Department.ts
import type { PaginatedResponse } from '../Services/UtilisateurService';

export interface DepartmentResponsable {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  numero: string;
  photo: string | null;
  photo_url: string | null;
}

export interface Department {
  id: number;
  nom: string;
  intitule: string | null;
  responsable_id: number | null;
  responsable: DepartmentResponsable | null;
  created_at: string;
  updated_at: string;
}

export interface DepartmentPayload {
  nom: string;
  intitule?: string | null;
  responsable_id?: number | null;
}

export interface DepartmentFilters {
  search?: string; // nom, intitulé ou responsable
  responsable_id?: number;
  page?: number;
  per_page?: number;
}

export type DepartmentPage = PaginatedResponse<Department>;

export interface DepartmentResponse {
  message: string;
  data: Department;
}