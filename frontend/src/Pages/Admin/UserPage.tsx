import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdPersonAdd, MdEdit, MdDelete, MdVisibility, MdClose,
  MdCheckCircleOutline, MdErrorOutline, MdWarningAmber,
  MdChevronLeft, MdChevronRight, MdSearch, MdRestartAlt, MdPictureAsPdf, MdTableView,
} from 'react-icons/md';
import { authService } from '../../Services/AuthService';
import { utilisateurService } from '../../Services/UtilisateurService';
import type { Utilisateur, UserRole } from '../../Models/Utilisateur';
//@ts-ignore
import '../../App.css';

type Formulaire = {
  nom: string;
  prenom: string;
  email: string;
  numero: string;
  role: UserRole;
  status: 'actif' | 'inactif';
};

type Filtres = {
  recherche: string;
  role: '' | UserRole;
  status: '' | 'actif' | 'inactif';
};

type Fenetre =
  | { type: 'creer' }
  | { type: 'voir' | 'modifier' | 'supprimer'; user: Utilisateur }
  | null;

type Message = { type: 'success' | 'warning' | 'danger'; text: string } | null;

const FORMULAIRE_VIDE: Formulaire = {
  nom: '', prenom: '', email: '', numero: '', role: 'berger', status: 'actif',
};

const FILTRES_VIDES: Filtres = { recherche: '', role: '', status: '' };

const PAR_PAGE = 10;

/* Ignore les majuscules et les accents pendant la recherche */
const normaliser = (texte: string) =>
  texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

/* Vérifie si le numéro commence par un indicatif international valide (ex. +33, +237) */
const aPrefixeInternational = (numero: string): boolean => {
  const propre = numero.replace(/[\s().-]/g, '');
  return /^\+[1-9]\d{6,14}$/.test(propre);
};

export default function UserPage() {
  const moi = authService.getStoredUser();

  const [users, setUsers] = useState<Utilisateur[]>([]);
  const [page, setPage] = useState(1);
  const [filtres, setFiltres] = useState<Filtres>(FILTRES_VIDES);
  const [chargement, setChargement] = useState(true);

  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [form, setForm] = useState<Formulaire>(FORMULAIRE_VIDE);
  const [erreurNumero, setErreurNumero] = useState('');
  const [focusNumero, setFocusNumero] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [erreurFenetre, setErreurFenetre] = useState('');
  const [exportEnCours, setExportEnCours] = useState<'excel' | 'pdf' | null>(null);

  useEffect(() => {
    AOS.init({ duration: 800, once: true });
  }, []);

  /* Chargement de tous les comptes, pour filtrer sur la liste complète */
  const charger = useCallback(async () => {
    setChargement(true);
    try {
      const premiere = await utilisateurService.getAll(1, 100);
      const suivantes = await Promise.all(
        Array.from({ length: Math.max(premiere.last_page - 1, 0) }, (_, i) =>
          utilisateurService.getAll(i + 2, 100)
        )
      );
      setUsers([premiere, ...suivantes].flatMap((res) => res.data));
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Impossible de charger les utilisateurs.') });
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  /* Filtrage et pagination */
  const terme = normaliser(filtres.recherche);
  const resultats = users.filter((u) => {
    const contenu = normaliser(
      `${u.prenom} ${u.nom} ${u.email} ${u.numero ?? ''}`
    );
    const statut = u.status === 'actif' ? 'actif' : 'inactif';
    return (
      contenu.includes(terme) &&
      (!filtres.role || u.role === filtres.role) &&
      (!filtres.status || statut === filtres.status)
    );
  });
  const lastPage = Math.max(1, Math.ceil(resultats.length / PAR_PAGE));
  const pageActuelle = Math.min(page, lastPage);
  const visibles = resultats.slice((pageActuelle - 1) * PAR_PAGE, pageActuelle * PAR_PAGE);
  const filtreActif = Boolean(filtres.recherche || filtres.role || filtres.status);

  const changerFiltre = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFiltres((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const reinitialiser = () => {
    setFiltres(FILTRES_VIDES);
    setPage(1);
  };

  /* Export Excel / PDF, avec les filtres affichés */
  const exporter = async (format: 'excel' | 'pdf') => {
    setExportEnCours(format);
    setMessage(null);
    try {
      await utilisateurService.exporter(format, {
        search: filtres.recherche.trim() || undefined,
        role: filtres.role || undefined,
        status: filtres.status || undefined,
      });
    } catch {
      setMessage({ type: 'danger', text: "L'export a échoué." });
    } finally {
      setExportEnCours(null);
    }
  };

  /* Ouverture et fermeture des fenêtres */
  const ouvrir = (f: Exclude<Fenetre, null>) => {
    setErreurFenetre('');
    setErreurNumero('');
    setFocusNumero(false);
    setMessage(null);
    if (f.type === 'creer') setForm(FORMULAIRE_VIDE);
    if (f.type === 'modifier') {
      setForm({
        nom: f.user.nom,
        prenom: f.user.prenom,
        email: f.user.email,
        numero: f.user.numero ?? '',
        role: f.user.role,
        status: f.user.status === 'actif' ? 'actif' : 'inactif',
      });
    }
    setFenetre(f);
  };

  const fermer = () => {
    if (!envoi) {
      setErreurNumero('');
      setFocusNumero(false);
      setFenetre(null);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'numero') {
      const sansEspaces = value.replace(/\s+/g, '');
      const prefixePlus = sansEspaces.startsWith('+') ? '+' : '';
      const chiffres = sansEspaces.replace(/\D/g, '');
      const nettoye = `${prefixePlus}${chiffres}`;
      setForm((prev) => ({ ...prev, numero: nettoye }));
      if (chiffres) setErreurNumero('');
      return;
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const numeroSaisi = form.numero.trim();
  const alertePrefixe = numeroSaisi.length > 0 && numeroSaisi !== '+' && !aPrefixeInternational(numeroSaisi);

  /* Création et modification */
  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeroNettoye = form.numero.trim();
    if (!numeroNettoye || numeroNettoye === '+') {
      setErreurNumero('Veuillez renseigner le numéro de téléphone.');
      return;
    }
    setErreurNumero('');
    setEnvoi(true);
    setErreurFenetre('');

    const donnees = {
      nom: form.nom.trim(),
      prenom: form.prenom.trim(),
      email: form.email.trim(),
      role: form.role,
    };

    try {
      if (fenetre?.type === 'modifier') {
        const res = await utilisateurService.update(fenetre.user.id, {
          ...donnees,
          numero: numeroNettoye,
          status: form.status,
        });
        setMessage({ type: 'success', text: res.message });
      } else {
        const res = await authService.register({
          ...donnees,
          numero: numeroNettoye,
        });
        setMessage({ type: res.mail_sent ? 'success' : 'warning', text: res.message });
      }
      setFenetre(null);
      await charger();
    } catch (error) {
      setErreurFenetre(texteErreur(error, 'Enregistrement impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  /* Suppression */
  const supprimer = async (id: number) => {
    setEnvoi(true);
    setErreurFenetre('');
    try {
      const res = await utilisateurService.remove(id);
      setMessage({ type: 'success', text: res.message });
      setFenetre(null);
      await charger();
    } catch (error) {
      setErreurFenetre(texteErreur(error, 'Suppression impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  const champ = (
    name: 'nom' | 'prenom' | 'email' | 'numero',
    label: string,
    type = 'text',
    required = true
  ) => (
    <div className="col-12 col-md-6">
      <label htmlFor={name} className="form-label small fw-bold">{label}</label>
      <input
        id={name} name={name} type={type} required={required}
        inputMode={name === 'numero' ? 'tel' : undefined}
        pattern={name === 'numero' ? '\\+?[0-9]*' : undefined}
        className={`form-control${name === 'numero' && erreurNumero ? ' is-invalid' : ''}`}
        value={form[name]}
        onChange={handleChange}
        onFocus={name === 'numero' ? () => setFocusNumero(true) : undefined}
        onBlur={name === 'numero' ? () => {
          setFocusNumero(false);
          const val = form.numero.trim();
          if (!val || val === '+') setErreurNumero('Veuillez renseigner le numéro de téléphone.');
        } : undefined}
      />
      {name === 'numero' && erreurNumero && (
        <div className="invalid-feedback d-block">{erreurNumero}</div>
      )}
      {name === 'numero' && !erreurNumero && (focusNumero || alertePrefixe) && (
        <div className="text-success small d-flex align-items-start gap-1 fw-semibold mt-1">
          <MdCheckCircleOutline size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            Ajoutez l’indicatif pays devant le numéro (ex. <strong>+33</strong> pour la France,{' '}
            <strong>+237</strong> pour le Cameroun) afin de faciliter WhatsApp.
          </span>
        </div>
      )}
    </div>
  );

  const badge = (texte: string, actif = true) => (
    <span className={actif ? 'eph-badge-gold' : 'badge rounded-pill text-bg-secondary'}>{texte}</span>
  );

  const soiMeme = fenetre?.type === 'modifier' && fenetre.user.id === moi?.id;

  return (
    <div style={{ width: '100%', minWidth: 0 }}>
      <style>{`
        .eph-table thead th { background: var(--eph-bleu-nuit); color: #fff; border: 0; padding: 12px; white-space: nowrap; }
        .eph-table td { padding: 12px; vertical-align: middle; }
        .eph-actions-cell { display: inline-flex; align-items: center; justify-content: flex-end; gap: 4px; }
        .eph-action {
          display: inline-flex; align-items: center; justify-content: center;
          padding: 7px; cursor: pointer; flex-shrink: 0;
          background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal);
          border: 0; border-radius: var(--eph-radius-sm);
        }
        .eph-action:disabled { opacity: 0.35; cursor: not-allowed; }
        .eph-action--danger { background: #FEF2F2; color: #B91C1C; }

        .eph-toolbar-actions { display: flex; flex-wrap: wrap; gap: 8px; width: 100%; }
        @media (min-width: 576px) { .eph-toolbar-actions { width: auto; } }
        .eph-toolbar-actions .eph-btn-secondary,
        .eph-toolbar-actions .eph-btn-primary { flex: 1 1 auto; justify-content: center; }
        @media (min-width: 576px) {
          .eph-toolbar-actions .eph-btn-secondary,
          .eph-toolbar-actions .eph-btn-primary { flex: 0 0 auto; }
        }

        .eph-fond {
          position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto;
          background: rgba(23, 37, 84, 0.65); backdrop-filter: blur(4px);
        }
        @media (min-width: 576px) { .eph-fond { padding: 16px; } }
        .eph-fenetre { width: 100%; max-width: 600px; margin: auto; animation: eph-zoom 0.25s ease; }
        .eph-fenetre .eph-card { max-height: calc(100dvh - 24px); overflow-y: auto; }
        @keyframes eph-zoom { from { opacity: 0; transform: scale(0.94); } }
      `}</style>

      {/* En-tête */}
      <div className="d-flex flex-column flex-sm-row flex-wrap justify-content-between align-items-sm-center gap-3 mb-4" data-aos="fade-down">
        <div style={{ minWidth: 0 }}>
          <h1 className="fs-3 fw-bold mb-1" style={{ color: 'var(--eph-bleu-nuit)' }}>Utilisateurs</h1>
          <p className="mb-0 small" style={{ color: 'var(--eph-text-muted)' }}>
            {filtreActif
              ? `${resultats.length} résultat(s) sur ${users.length} compte(s)`
              : `${users.length} compte(s) enregistré(s)`}
          </p>
        </div>
        <div className="eph-toolbar-actions">
          {([
            ['excel', 'Excel', MdTableView],
            ['pdf', 'PDF', MdPictureAsPdf],
          ] as const).map(([format, libelle, Icone]) => (
            <button
              key={format} type="button" className="eph-btn-secondary"
              title={`Exporter la liste en ${libelle}`}
              disabled={chargement || exportEnCours !== null || resultats.length === 0}
              onClick={() => exporter(format)}
            >
              {exportEnCours === format
                ? <span className="spinner-border spinner-border-sm" />
                : <Icone size={20} />} {libelle}
            </button>
          ))}
          <button type="button" className="eph-btn-primary" onClick={() => ouvrir({ type: 'creer' })}>
            <MdPersonAdd size={20} /> Nouvel utilisateur
          </button>
        </div>
      </div>

      {message && (
        <div role="alert" className={`alert alert-${message.type} d-flex align-items-start gap-2`}>
          {message.type === 'success'
            ? <MdCheckCircleOutline style={{ flexShrink: 0, marginTop: 2 }} />
            : <MdErrorOutline style={{ flexShrink: 0, marginTop: 2 }} />}
          <span className="text-break">{message.text}</span>
        </div>
      )}

      {/* Recherche et filtres */}
      <div className="eph-card mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-12 col-lg-5">
            <label htmlFor="recherche" className="form-label small fw-bold">Rechercher</label>
            <div className="input-group">
              <span className="input-group-text"><MdSearch /></span>
              <input
                id="recherche" name="recherche" type="search" className="form-control"
                placeholder="Nom, prénom, e-mail ou téléphone"
                value={filtres.recherche} onChange={changerFiltre}
              />
            </div>
          </div>
          <div className="col-6 col-lg-3">
            <label htmlFor="filtre-role" className="form-label small fw-bold">Rôle</label>
            <select id="filtre-role" name="role" className="form-select" value={filtres.role} onChange={changerFiltre}>
              <option value="">Tous les rôles</option>
              <option value="berger">Berger</option>
              <option value="admin">Administrateur</option>
            </select>
          </div>
          <div className="col-6 col-lg-2">
            <label htmlFor="filtre-status" className="form-label small fw-bold">Statut</label>
            <select id="filtre-status" name="status" className="form-select" value={filtres.status} onChange={changerFiltre}>
              <option value="">Tous</option>
              <option value="actif">Actif</option>
              <option value="inactif">Inactif</option>
            </select>
          </div>
          <div className="col-12 col-lg-2 d-grid">
            <button type="button" className="eph-btn-secondary justify-content-center" onClick={reinitialiser} disabled={!filtreActif}>
              <MdRestartAlt /> Réinitialiser
            </button>
          </div>
        </div>
      </div>

      {/* Tableau */}
      <div className="eph-card eph-card--gold-accent" data-aos="fade-up">
        <div className="table-responsive">
          <table className="table table-hover eph-table mb-0">
            <thead>
              <tr>
                <th>Nom</th>
                <th className="d-none d-md-table-cell">E-mail</th>
                <th className="d-none d-sm-table-cell">Rôle</th>
                <th className="d-none d-sm-table-cell">Statut</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {chargement ? (
                <tr><td colSpan={5} className="text-center py-4"><span className="spinner-border" /></td></tr>
              ) : visibles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-4">
                    {filtreActif ? 'Aucun résultat pour ces critères.' : 'Aucun utilisateur.'}
                  </td>
                </tr>
              ) : (
                visibles.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="fw-semibold text-break">{u.prenom} {u.nom}</div>
                      <div className="d-sm-none small mt-1 d-flex flex-wrap align-items-center gap-1" style={{ color: 'var(--eph-text-muted)' }}>
                        <span>{u.role === 'admin' ? 'Administrateur' : 'Berger'}</span>
                        <span>·</span>
                        <span>{u.status}</span>
                      </div>
                    </td>
                    <td className="d-none d-md-table-cell text-break">{u.email}</td>
                    <td className="d-none d-sm-table-cell">{badge(u.role === 'admin' ? 'Administrateur' : 'Berger')}</td>
                    <td className="d-none d-sm-table-cell">{badge(u.status, u.status === 'actif')}</td>
                    <td className="text-end">
                      <div className="eph-actions-cell">
                        <button type="button" className="eph-action" title="Voir" onClick={() => ouvrir({ type: 'voir', user: u })}>
                          <MdVisibility />
                        </button>
                        <button type="button" className="eph-action" title="Modifier" onClick={() => ouvrir({ type: 'modifier', user: u })}>
                          <MdEdit />
                        </button>
                        <button
                          type="button" className="eph-action eph-action--danger" title="Supprimer"
                          disabled={u.id === moi?.id}
                          onClick={() => ouvrir({ type: 'supprimer', user: u })}
                        >
                          <MdDelete />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
          <button type="button" className="eph-btn-secondary" disabled={pageActuelle <= 1 || chargement} onClick={() => setPage(pageActuelle - 1)}>
            <MdChevronLeft /> Précédent
          </button>
          <span className="small fw-semibold">Page {pageActuelle} / {lastPage}</span>
          <button type="button" className="eph-btn-secondary" disabled={pageActuelle >= lastPage || chargement} onClick={() => setPage(pageActuelle + 1)}>
            Suivant <MdChevronRight />
          </button>
        </div>
      </div>

      {/* Fenêtres */}
      {fenetre && createPortal(
        <div className="eph-fond" role="dialog" aria-modal="true">
          <div className="eph-fenetre">
            <div className="eph-card eph-card--gold-accent">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="fs-5 fw-bold mb-0" style={{ color: 'var(--eph-bleu-nuit)' }}>
                  {{ creer: 'Nouvel utilisateur', voir: 'Détail', modifier: 'Modifier', supprimer: 'Confirmer la suppression' }[fenetre.type]}
                </h2>
                <button type="button" className="eph-action" aria-label="Fermer" onClick={fermer}>
                  <MdClose />
                </button>
              </div>

              {erreurFenetre && <div role="alert" className="alert alert-danger small">{erreurFenetre}</div>}

              {fenetre.type === 'voir' && (
                <dl className="row mb-0 g-2">
                  {[
                    ['Nom', `${fenetre.user.prenom} ${fenetre.user.nom}`],
                    ['E-mail', fenetre.user.email],
                    ['Téléphone', fenetre.user.numero || '—'],
                    ['Rôle', fenetre.user.role === 'admin' ? 'Administrateur' : 'Berger'],
                    ['Statut', fenetre.user.status],
                    ['Dernière connexion', fenetre.user.last_login_at
                      ? new Date(fenetre.user.last_login_at).toLocaleString('fr-FR')
                      : 'Jamais'],
                  ].map(([titre, valeur]) => (
                    <React.Fragment key={titre}>
                      <dt className="col-sm-5 text-muted small">{titre}</dt>
                      <dd className="col-sm-7 text-break mb-1">{valeur}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              )}

              {fenetre.type === 'supprimer' && (
                <div className="text-center">
                  <MdWarningAmber size={48} style={{ color: 'var(--eph-or-doux)' }} />
                  <p className="mt-2 mb-1">
                    Supprimer <strong>{fenetre.user.prenom} {fenetre.user.nom}</strong> ?
                  </p>
                  <p className="small" style={{ color: 'var(--eph-text-muted)' }}>
                    Cette action est définitive. Pour garder la traçabilité, désactivez plutôt le compte.
                  </p>
                  <div className="d-flex flex-column flex-sm-row gap-2 justify-content-center mt-3">
                    <button type="button" className="eph-btn-secondary" onClick={fermer} disabled={envoi}>Annuler</button>
                    <button
                      type="button" className="eph-btn-primary" style={{ background: '#B91C1C' }}
                      disabled={envoi} onClick={() => supprimer(fenetre.user.id)}
                    >
                      {envoi ? <span className="spinner-border spinner-border-sm" /> : 'Oui, supprimer'}
                    </button>
                  </div>
                </div>
              )}

              {(fenetre.type === 'creer' || fenetre.type === 'modifier') && (
                <form onSubmit={enregistrer} noValidate>
                  <div className="row g-3">
                    {champ('nom', 'Nom')}
                    {champ('prenom', 'Prénom')}
                    {champ('email', 'Adresse e-mail', 'email')}
                    {champ('numero', 'Téléphone', 'tel', true)}

                    <div className="col-12 col-md-6">
                      <label htmlFor="role" className="form-label small fw-bold">Rôle</label>
                      <select id="role" name="role" className="form-select" value={form.role} onChange={handleChange} disabled={soiMeme}>
                        <option value="berger">Berger</option>
                        <option value="admin">Administrateur</option>
                      </select>
                    </div>

                    {fenetre.type === 'modifier' && (
                      <div className="col-12 col-md-6">
                        <label htmlFor="status" className="form-label small fw-bold">Statut</label>
                        <select id="status" name="status" className="form-select" value={form.status} onChange={handleChange} disabled={soiMeme}>
                          <option value="actif">Actif</option>
                          <option value="inactif">Inactif</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="d-flex flex-column-reverse flex-sm-row gap-2 justify-content-end mt-4">
                    <button type="button" className="eph-btn-secondary" onClick={fermer} disabled={envoi}>Annuler</button>
                    <button type="submit" className="eph-btn-primary" disabled={envoi}>
                      {envoi ? <span className="spinner-border spinner-border-sm" />
                        : fenetre.type === 'creer' ? 'Créer le compte' : 'Enregistrer'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}