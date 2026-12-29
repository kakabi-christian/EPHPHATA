// src/services/authService.ts

import api, { TOKEN_KEY } from './api';
import type {
  AuthResponse,
  ChangePasswordPayload,
  LoginPayload,
  RegisterBergerPayload,
  Utilisateur,
} from '../Models/Utilisateur';

const USER_KEY = 'eph_user';

export const authService = {
  // Connexion : POST /api/auth/login
  async login(credentials: LoginPayload): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/login', credentials);
    if (response.data.token) {
      localStorage.setItem(TOKEN_KEY, response.data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
    }
    return response.data;
  },

  // Inscription d'un berger (admin) : POST /api/auth/register
  async register(payload: RegisterBergerPayload) {
    const response = await api.post('/auth/register', payload);
    return response.data;
  },

  // Déconnexion : POST /api/auth/logout
  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  },

  // Mot de passe oublié : POST /api/auth/forgot-password
  async forgotPassword(email: string) {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  // Vérifier le code OTP : POST /api/auth/verify-otp
  async verifyOtp(email: string, code: string) {
    const response = await api.post('/auth/verify-otp', { email, code });
    return response.data;
  },

  // Nouveau mot de passe avec le code OTP : POST /api/auth/reset-password
  async resetPassword(payload: {
    email: string;
    code: string;
    password: string;
    password_confirmation: string;
  }) {
    const response = await api.post('/auth/reset-password', payload);
    return response.data;
  },

    // Profil de l'utilisateur connecté : GET /api/auth/profile
  async getProfile(): Promise<Utilisateur> {
    const response = await api.get<{ data: Utilisateur }>('/auth/profile');
    return response.data.data;
  },

  // Changer de mot de passe : POST /api/auth/change-password
  async changePassword(payload: ChangePasswordPayload) {
    const response = await api.post('/auth/change-password', payload);
    return response.data;
  },

  // Récupérer l'utilisateur connecté : GET /api/user
  async getCurrentUser(): Promise<Utilisateur> {
    const response = await api.get<Utilisateur>('/user');
    return response.data;
  },

  // Lire l'utilisateur stocké localement
  getStoredUser(): Utilisateur | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Utilisateur;
    } catch {
      return null;
    }
  },

  // Vérifier si l'utilisateur est authentifié
  isAuthenticated(): boolean {
    return !!localStorage.getItem(TOKEN_KEY);
  },
};