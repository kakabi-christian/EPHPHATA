// Models/Notification.ts

export type NotificationType =
  | 'system'
  | 'announcement'
  | 'sunday_service'
  | 'availability'
  | 'goal'
  | 'sheep'
  | 'prayer'
  | 'event';

export interface NotificationUtilisateur {
  id: number;
  nom: string;
  prenom: string;
}

export interface Notification {
  id: number;
  utilisateur_id: number;
  created_by: number | null;
  type: NotificationType;
  title: string;
  message: string;
  is_broadcast: boolean;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;

  // Selon la route appelée
  utilisateur?: NotificationUtilisateur;
  expediteur?: NotificationUtilisateur | null;
}

// POST /api/notifications (admin)
export interface CreateNotificationPayload {
  type: NotificationType;
  title: string;
  message: string;
  is_broadcast?: boolean;
  utilisateur_ids?: number[]; // obligatoire si is_broadcast est faux
}

// PATCH /api/notifications/{id} (admin)
export type UpdateNotificationPayload = Partial<
  Pick<CreateNotificationPayload, 'type' | 'title' | 'message'>
>;

export interface SendNotificationResponse {
  message: string;
  count: number;
}

// GET /api/notifications
export interface NotificationFilters {
  box?: 'inbox' | 'all'; // "all" : admin seulement
  type?: NotificationType;
  is_read?: 0 | 1;
  search?: string;
  per_page?: number;
  page?: number;
}

export interface PaginatedNotifications {
  data: Notification[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  next_page_url: string | null;
  prev_page_url: string | null;
}

// GET /api/notifications/counts
export interface NotificationCounts {
  total: number;
  unread: number;
  read: number;
  unread_by_type: Partial<Record<NotificationType, number>>;
}

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  system: 'Système',
  announcement: 'Annonce',
  sunday_service: 'Culte du dimanche',
  availability: 'Présences',
  goal: 'Objectifs',
  sheep: 'Brebis',
  prayer: 'Prière',
  event: 'Événement',
};