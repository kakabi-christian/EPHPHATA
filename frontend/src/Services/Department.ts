// Services/Department.ts
import api from './api';
import type {
  Department,
  DepartmentFilters,
  DepartmentPage,
  DepartmentPayload,
  DepartmentResponsable,
  DepartmentResponse,
} from '../Models/Department';

export const departmentService = {
  // Liste filtrée et paginée : GET /api/departments
  async getAll(filters: DepartmentFilters = {}): Promise<DepartmentPage> {
    const response = await api.get<DepartmentPage>('/departments', {
      params: { per_page: 5, ...filters },
    });
    return response.data;
  },

  // Détail : GET /api/departments/{id}
  async getById(id: number): Promise<Department> {
    const response = await api.get<{ data: Department }>(`/departments/${id}`);
    return response.data.data;
  },

  // Création (notifie le responsable) : POST /api/departments
  async create(payload: DepartmentPayload): Promise<DepartmentResponse> {
    const response = await api.post<DepartmentResponse>('/departments', payload);
    return response.data;
  },

  // Modification : PUT /api/departments/{id}
  async update(id: number, payload: DepartmentPayload): Promise<DepartmentResponse> {
    const response = await api.put<DepartmentResponse>(`/departments/${id}`, payload);
    return response.data;
  },

  // Suppression : DELETE /api/departments/{id}
  async remove(id: number): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`/departments/${id}`);
    return response.data;
  },

  // Utilisateurs actifs, pour choisir le responsable : GET /api/utilisateurs
  async getResponsables(): Promise<DepartmentResponsable[]> {
    let utilisateurs: (DepartmentResponsable & { status: string })[] = [];
    let page = 1;
    let dernier = 1;
    do {
      const { data } = await api.get('/utilisateurs', { params: { per_page: 100, page } });
      utilisateurs = utilisateurs.concat(Array.isArray(data) ? data : data.data);
      dernier = data.last_page ?? data.meta?.last_page ?? 1;
      page++;
    } while (page <= dernier);

    return utilisateurs
      .filter((u) => u.status === 'actif')
      .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  },
};