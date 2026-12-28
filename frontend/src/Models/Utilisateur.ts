// src/Models/Utilisateur.ts

// src/Models/Utilisateur.ts

export type UserRole = 'admin' | 'berger';
export type UserStatus = 'actif' | 'inactif' | string;

export interface Utilisateur {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  numero?: string | null;
  status: UserStatus;
  role: UserRole;
  last_login_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AuthResponse {
  message: string;
  user: Utilisateur;
  token: string;
  token_type: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterBergerPayload {
  nom: string;
  prenom: string;
  email: string;
  numero?: string;
  role?: UserRole;
}

export interface ChangePasswordPayload {
  current_password: string;
  password: string;
  password_confirmation: string;
}