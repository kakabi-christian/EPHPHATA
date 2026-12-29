// Services/Department_Member.ts
import api from './api';
import type {
  DepartmentCandidat,
  DepartmentMember,
  DepartmentMemberFilters,
  DepartmentMemberPage,
  DepartmentMemberPayload,
  DepartmentMemberResponse,
} from '../Models/Department_Member';

export const departmentMemberService = {
  // Liste filtrée et paginée : GET /api/department-members
  async getAll(filters: DepartmentMemberFilters = {}): Promise<DepartmentMemberPage> {
    const response = await api.get<DepartmentMemberPage>('/department-members', {
      params: { per_page: 5, ...filters },
    });
    return response.data;
  },

  // Détail : GET /api/department-members/{id}
  async getById(id: number): Promise<DepartmentMember> {
    const response = await api.get<{ data: DepartmentMember }>(`/department-members/${id}`);
    return response.data.data;
  },

  // Ajout (compte ou externe) : POST /api/department-members
  async create(payload: DepartmentMemberPayload): Promise<DepartmentMemberResponse> {
    const response = await api.post<DepartmentMemberResponse>('/department-members', payload);
    return response.data;
  },

  // Modification : PUT /api/department-members/{id}
  async update(id: number, payload: DepartmentMemberPayload): Promise<DepartmentMemberResponse> {
    const response = await api.put<DepartmentMemberResponse>(`/department-members/${id}`, payload);
    return response.data;
  },

  // Retrait du département : DELETE /api/department-members/{id}
  async remove(id: number): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`/department-members/${id}`);
    return response.data;
  },

  // Utilisateurs pas encore membres : GET /api/departments/{id}/disponibles
  async getDisponibles(departmentId: number): Promise<DepartmentCandidat[]> {
    const response = await api.get<{ data: DepartmentCandidat[] }>(`/departments/${departmentId}/disponibles`);
    return response.data.data;
  },

  // Affectation en un clic : POST /api/departments/{id}/affecter/{utilisateur}
  async affecter(departmentId: number, utilisateurId: number): Promise<DepartmentMemberResponse> {
    const response = await api.post<DepartmentMemberResponse>(
      `/departments/${departmentId}/affecter/${utilisateurId}`
    );
    return response.data;
  },

  // Export avec les filtres actifs : GET /api/department-members/export/{excel|pdf}
  async export(format: 'excel' | 'pdf', filters: DepartmentMemberFilters = {}): Promise<void> {
    const response = await api.get<Blob>(`/department-members/export/${format}`, {
      params: filters,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `membres.${format === 'excel' ? 'xlsx' : 'pdf'}`;
    link.click();
    window.URL.revokeObjectURL(url);
  },
};