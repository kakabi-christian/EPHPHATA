import api from "./api";
import {
  Feedback,
  FeedbackPayload,
  FeedbackFilters,
  PaginatedFeedbacks,
} from "../Models/Feedback";

const nettoyer = (filters: FeedbackFilters = {}) =>
  Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== "" && value !== undefined)
  );

const downloadBlob = (data: Blob, headers: Record<string, any>, fallbackName: string) => {
  const disposition = headers?.["content-disposition"] as string | undefined;
  const match = disposition?.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
  const filename = match?.[1] ? decodeURIComponent(match[1]) : fallbackName;

  const url = window.URL.createObjectURL(new Blob([data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const feedbackService = {
  // Liste paginée (tous les avis pour l'admin, seulement le sien sinon)
  async getAll(filters: FeedbackFilters = {}): Promise<PaginatedFeedbacks> {
    const { data } = await api.get<PaginatedFeedbacks>("/feedbacks", {
      params: nettoyer(filters),
    });
    return data;
  },

  // Export PDF (tous les avis pour l'admin, seulement le sien sinon, avec filtres)
  async exportPdf(filters: FeedbackFilters = {}): Promise<void> {
    const response = await api.get<Blob>("/feedbacks/export/pdf", {
      params: nettoyer(filters),
      responseType: "blob",
    });
    downloadBlob(response.data, response.headers, "feedbacks.pdf");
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