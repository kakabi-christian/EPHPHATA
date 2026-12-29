// src/Models/Brebis.ts
export interface BergerResume {
  id: number;
  nom: string;
  prenom: string;
}

export interface Brebis {
  id: number;
  utilisateur_id: number;
  nom: string;
  numero: string;
  adresse?: string | null;
  created_at?: string;
  updated_at?: string;
  utilisateur?: BergerResume; // renvoyé par la liste et le détail
}

// Création et modification (le berger est ajouté par Laravel)
export interface BrebisPayload {
  nom: string;
  numero: string;
  adresse?: string | null;
}

// Réponse après création ou modification
export interface BrebisResponse {
  message: string;
  doublon: boolean; // true si le numéro existe déjà
  data: Brebis;
}