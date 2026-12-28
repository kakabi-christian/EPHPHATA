// Services/Notification.ts
import api from "./api";
import {
  Notification,
  NotificationCounts,
  NotificationFilters,
  PaginatedNotifications,
  CreateNotificationPayload,
  UpdateNotificationPayload,
  SendNotificationResponse,
} from "../Models/Notification";

export const notificationService = {
  // Liste paginée avec filtres
  async getAll(filters: NotificationFilters = {}): Promise<PaginatedNotifications> {
    const { data } = await api.get<PaginatedNotifications>("/notifications", { params: filters });
    return data;
  },

  // Ouvrir sa propre notification la marque comme lue
  async getById(id: number): Promise<Notification> {
    const { data } = await api.get<Notification>(`/notifications/${id}`);
    return data;
  },

  // Envoi à tous ou à des utilisateurs choisis (admin)
  async send(payload: CreateNotificationPayload): Promise<SendNotificationResponse> {
    const { data } = await api.post<SendNotificationResponse>("/notifications", payload);
    return data;
  },

  async update(id: number, payload: UpdateNotificationPayload): Promise<Notification> {
    const { data } = await api.patch<Notification>(`/notifications/${id}`, payload);
    return data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/notifications/${id}`);
  },

  async markAsRead(id: number): Promise<Notification> {
    const { data } = await api.patch<Notification>(`/notifications/${id}/read`);
    return data;
  },

  async markAllAsRead(): Promise<number> {
    const { data } = await api.patch<{ updated: number }>("/notifications/read-all");
    return data.updated;
  },

  // Compteur de la sidebar
  async getUnreadCount(): Promise<number> {
    const { data } = await api.get<{ unread: number }>("/notifications/unread-count");
    return data.unread;
  },

  // Total, lues, non lues et non lues par type
  async getCounts(): Promise<NotificationCounts> {
    const { data } = await api.get<NotificationCounts>("/notifications/counts");
    return data;
  },
};

export default notificationService;