import api from "./api";
import {
  Goal,
  CreateGoalPayload,
  UpdateGoalPayload,
  GoalFilters,
  PaginatedGoals,
} from "../Models/Goal";

export const goalService = {
  // Liste avec filtres, recherche et pagination
  async getAll(filters: GoalFilters = {}): Promise<PaginatedGoals> {
    const { data } = await api.get<PaginatedGoals>("/goals", { params: filters });
    return data;
  },

  async getById(id: number): Promise<Goal> {
    const { data } = await api.get<Goal>(`/goals/${id}`);
    return data;
  },

  async create(payload: CreateGoalPayload): Promise<Goal> {
    const { data } = await api.post<Goal>("/goals", payload);
    return data;
  },

  async update(id: number, payload: UpdateGoalPayload): Promise<Goal> {
    const { data } = await api.patch<Goal>(`/goals/${id}`, payload);
    return data;
  },

  async cancel(id: number): Promise<Goal> {
    return this.update(id, { status: "cancelled" });
  },

  // Vérifie si l'objectif est atteint et le clôture si nécessaire
  async verify(id: number): Promise<Goal> {
    const { data } = await api.patch<Goal>(`/goals/${id}/verify`);
    return data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/goals/${id}`);
  },
};

export default goalService;