import api from "./api";
import {
  Feedback,
  FeedbackPayload,
  FeedbackFilters,
  PaginatedFeedbacks,
} from "../Models/Feedback";

export const feedbackService = {
  // Liste paginée (tous les avis pour l'admin, seulement le sien sinon)
  async getAll(filters: FeedbackFilters = {}): Promise<PaginatedFeedbacks> {
    const { data } = await api.get<PaginatedFeedbacks>("/feedbacks", { params: filters });
    return data;
  },

  // L'avis de l'utilisateur connecté, ou null s'il n'a pas encore noté
  async getMine(): Promise<Feedback | null> {
    const { data } = await api.get<PaginatedFeedbacks>("/feedbacks", {
      params: { mine: 1 },
    });
    return data.data[0] ?? null;
  },

  async getById(id: number): Promise<Feedback> {
    const { data } = await api.get<Feedback>(`/feedbacks/${id}`);
    return data;
  },

  // Crée l'avis, ou met à jour celui qui existe déjà
  async save(payload: FeedbackPayload): Promise<Feedback> {
    const { data } = await api.post<Feedback>("/feedbacks", payload);
    return data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/feedbacks/${id}`);
  },
};

export default feedbackService;