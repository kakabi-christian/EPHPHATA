// Models/Stat_Global.ts
// Models/Stat_Global.ts
export type StatSectionKey =
  | 'utilisateurs'
  | 'brebis'
  | 'presences'
  | 'cultes'
  | 'objectifs'
  | 'bergers'
  | 'departements'
  | 'communication'
  | 'avis';

export interface StatTableau {
  titre: string;
  colonnes: string[];
  lignes: (string | number | null)[][];
}

export interface StatSection {
  titre: string;
  // Laravel renvoie [] quand la section n'a aucun chiffre (ex. bergers)
  chiffres: Record<string, number | string> | [];
  tableaux: StatTableau[];
}

export interface StatGlobalFilters {
  from?: string; // AAAA-MM-JJ
  to?: string;
  berger_id?: number | string;
  department_id?: number | string;
  sections?: StatSectionKey[]; // vide = toutes les sections
}

export interface StatGlobalResponse {
  filtres: StatGlobalFilters;
  sections: Partial<Record<StatSectionKey, StatSection>>;
}