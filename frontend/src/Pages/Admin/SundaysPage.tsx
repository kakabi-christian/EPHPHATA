import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdAdd, MdEdit, MdDelete, MdClose, MdSearch, MdRestartAlt, MdPlace, MdSchedule,
  MdEventAvailable, MdChevronLeft, MdChevronRight, MdWarningAmber, MdNotes,
} from 'react-icons/md';
import { authService } from '../../Services/AuthService';
import { sundaysService } from '../../Services/Sundays_Service';
import type {
  SundayService, SundayServiceFilters, SundayServiceStatus,
} from '../../Models/Sunday_Service';
//@ts-ignore
import '../../App.css';

const STATUTS: Record<SundayServiceStatus, string> = {
  scheduled: 'Programmé',
  cancelled: 'Annulé',
  completed: 'Terminé',
};

const LIEU_PAR_DEFAUT = '07 Rue Ferdinand Lassalle';

type Filtres = {
  search: string;
  status: '' | SundayServiceStatus;
  sort: 'asc' | 'desc';
};

type Formulaire = {
  service_date: string;
  start_time: string;
  location: string;
  status: SundayServiceStatus;
  notes: string;
};

type Fenetre =
  | { type: 'creer' }
  | { type: 'modifier' | 'supprimer'; service: SundayService }
  | null;

const FILTRES_DEFAUT: Filtres = { search: '', status: '', sort: 'asc' };

const lireDate = (valeur: string) => {
  const [a, m, j] = valeur.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, j);
};

const dateLongue = (valeur: string) =>
  lireDate(valeur).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

const aujourdhui = () => {
  const d = new Date();
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
};

const heure = (valeur: string | null) => (valeur ? valeur.slice(0, 5) : 'Heure à définir');

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

const lireEstAdmin = () => authService.getStoredUser()?.role === 'admin';

export default function SundaysPage() {
  const [estAdmin, setEstAdmin] = useState<boolean>(lireEstAdmin);

  const [liste, setListe] = useState<SundayService[]>([]);
  const [prochain, setProchain] = useState<SundayService | null>(null);
  const [filtres, setFiltres] = useState<Filtres>(FILTRES_DEFAUT);
  const [recherche, setRecherche] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);

  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [form, setForm] = useState<Formulaire>({
    service_date: '', start_time: '', location: '', status: 'scheduled', notes: '',
  });
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
  }, []);

  useEffect(() => {
    const syncRole = () => setEstAdmin(lireEstAdmin());
    window.addEventListener('eph:user-updated', syncRole);
    window.addEventListener('storage', syncRole);
    return () => {
      window.removeEventListener('eph:user-updated', syncRole);
      window.removeEventListener('storage', syncRole);
    };
  }, []);

  useEffect(() => {
    const delai = setTimeout(() => {
      setRecherche(filtres.search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(delai);
  }, [filtres.search]);

  const charger = useCallback(async () => {
    setChargement(true);
    try {
      const params: SundayServiceFilters = {
        search: recherche || undefined,
        status: filtres.status || undefined,
        period: 'upcoming',
        sort: filtres.sort,
        page,
        per_page: 9,
      };
      const [res, suivant] = await Promise.all([
        sundaysService.getAll(params),
        sundaysService.getAll({ period: 'upcoming', status: 'scheduled', sort: 'asc', per_page: 1 }),
      ]);
      setProchain(suivant.data[0] ?? null);
      if (page > res.last_page) {
        setPage(res.last_page);
        return;
      }
      setListe(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Impossible de charger les cultes.') });
    } finally {
      setChargement(false);
    }
  }, [recherche, filtres.status, filtres.sort, page]);

  useEffect(() => {
    charger();
  }, [charger]);

  useEffect(() => {
    AOS.refreshHard();
  }, [liste, prochain, chargement]);

  const changerFiltre = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFiltres((prev) => ({ ...prev, [name]: value }));
    if (name !== 'search') setPage(1);
  };

  const reinitialiser = () => {
    setFiltres(FILTRES_DEFAUT);
    setPage(1);
  };

  const ouvrir = (f: Exclude<Fenetre, null>) => {
    setErreur('');
    setMessage(null);
    if (f.type === 'creer') {
      setForm({ service_date: aujourdhui(), start_time: '', location: '', status: 'scheduled', notes: '' });
    }
    if (f.type === 'modifier') {
      setForm({
        service_date: f.service.service_date.slice(0, 10),
        start_time: f.service.start_time?.slice(0, 5) ?? '',
        location: f.service.location,
        status: f.service.status,
        notes: f.service.notes ?? '',
      });
    }
    setFenetre(f);
  };

  const fermer = () => {
    if (!envoi) setFenetre(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur('');
    if (form.service_date < aujourdhui()) {
      setErreur('Impossible de choisir un jour passé.');
      return;
    }

    setEnvoi(true);
    const donnees = {
      service_date: form.service_date,
      start_time: form.start_time || null,
      location: form.location.trim() || LIEU_PAR_DEFAUT,
      status: form.status,
      notes: form.notes.trim() || null,
    };
    try {
      const res = fenetre?.type === 'modifier'
        ? await sundaysService.update(fenetre.service.id, donnees)
        : await sundaysService.create(donnees);
      setMessage({ type: 'success', text: res.message });
      setFenetre(null);
      await charger();
    } catch (error) {
      setErreur(texteErreur(error, 'Enregistrement impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  const supprimer = async (id: number) => {
    setEnvoi(true);
    setErreur('');
    try {
      const res = await sundaysService.remove(id);
      setMessage({ type: 'success', text: res.message });
      setFenetre(null);
      await charger();
    } catch (error) {
      setErreur(texteErreur(error, 'Suppression impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div style={{ width: '100%', minWidth: 0, overflowX: 'clip' }}>
      <style>{`
        .sd-hero {
          position: relative; overflow: hidden; padding: 20px 18px; color: var(--eph-surface);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-radius: var(--eph-radius-lg); border-bottom: 4px solid var(--eph-or-doux);
        }
        @media (min-width: 768px) { .sd-hero { padding: 28px; } }
        .sd-hero::after {
          content: ''; position: absolute; width: 260px; height: 260px; right: -70px; top: -110px;
          border-radius: 50%; border: 36px solid var(--eph-or-doux-soft); pointer-events: none;
        }
        .sd-hero-titre { font-size: clamp(1.35rem, 3vw, 2.2rem); font-weight: 800; text-transform: capitalize; }
        .sd-bouton-or {
          position: relative; z-index: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          padding: 11px 18px; border: 0; border-radius: var(--eph-radius-md); cursor: pointer;
          background: var(--eph-or-doux); color: var(--eph-bleu-nuit); font-weight: 700; width: 100%;
        }
        @media (min-width: 576px) { .sd-bouton-or { width: auto; } }
        .sd-carte {
          display: flex; flex-direction: column; height: 100%; padding: 16px; min-width: 0;
          background: var(--eph-surface); border: 1px solid var(--eph-border);
          border-radius: var(--eph-radius-lg); transition: transform .2s, box-shadow .2s, border-color .2s;
        }
        @media (min-width: 768px) { .sd-carte { padding: 18px; } }
        .sd-carte:hover { transform: translateY(-4px); box-shadow: var(--eph-shadow-md); border-color: var(--eph-or-doux); }
        .sd-carte.cancelled { opacity: .7; }
        .sd-date {
          width: 60px; flex-shrink: 0; text-align: center; padding: 7px 0; color: var(--eph-surface);
          background: var(--eph-bleu-nuit); border-radius: var(--eph-radius-md);
          border-top: 4px solid var(--eph-or-doux); text-transform: uppercase;
        }
        @media (min-width: 768px) { .sd-date { width: 68px; padding: 8px 0; } }
        .sd-date strong { display: block; font-size: 1.45rem; line-height: 1.1; }
        @media (min-width: 768px) { .sd-date strong { font-size: 1.6rem; } }
        .sd-statut { font-size: .75rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; display: inline-block; }
        .sd-statut.scheduled { background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); }
        .sd-statut.completed { background: var(--eph-or-doux-soft); color: var(--eph-bleu-nuit); }
        .sd-statut.cancelled { background: #FEF2F2; color: #B91C1C; }
        .sd-ligne { display: flex; gap: 8px; margin-top: 10px; font-size: .9rem; color: var(--eph-text-muted); min-width: 0; }
        .sd-ligne svg { flex-shrink: 0; margin-top: 3px; color: var(--eph-or-doux); }
        .sd-actions {
          display: flex; align-items: center; justify-content: flex-end; gap: 8px;
          margin-top: auto; padding-top: 14px; border-top: 1px solid var(--eph-border);
        }
        .sd-action {
          display: inline-flex; align-items: center; justify-content: center;
          width: 38px; height: 38px; padding: 0; border: 0; flex-shrink: 0;
          cursor: pointer; border-radius: var(--eph-radius-sm);
          background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal);
        }
        .sd-action:hover { filter: brightness(0.95); }
        .sd-action.danger { background: #FEF2F2; color: #B91C1C; }
        .sd-fond {
          position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto;
          background: rgba(23, 37, 84, .65); backdrop-filter: blur(4px);
        }
        @media (min-width: 576px) { .sd-fond { padding: 16px; } }
        .sd-fenetre { width: 100%; max-width: 560px; margin: auto; animation: sd-zoom .25s ease; }
        .sd-fenetre .eph-card { max-height: calc(100dvh - 24px); overflow-y: auto; }
        @keyframes sd-zoom { from { opacity: 0; transform: scale(.92); } }
      `}</style>

      {/* Bannière : prochain culte */}
      <div className="sd-hero mb-3" data-aos="fade-down">
        <div className="d-flex flex-column flex-sm-row flex-wrap justify-content-between align-items-sm-end gap-3">
          <div style={{ minWidth: 0 }}>
            <div className="fw-bold small mb-2" style={{ color: 'var(--eph-or-doux)' }}>
              <MdEventAvailable className="me-2" size={18} />PROCHAIN CULTE
            </div>
            <h1 className="sd-hero-titre mb-2 text-break">
              {prochain ? dateLongue(prochain.service_date) : 'Aucun culte programmé'}
            </h1>
            {prochain && (
              <div className="d-flex flex-wrap gap-3 small">
                <span><MdSchedule className="me-1" />{heure(prochain.start_time)}</span>
                <span className="text-break"><MdPlace className="me-1" />{prochain.location}</span>
              </div>
            )}
          </div>
          {estAdmin && (
            <button type="button" className="sd-bouton-or" onClick={() => ouvrir({ type: 'creer' })}>
              <MdAdd size={20} /> Nouveau culte
            </button>
          )}
        </div>
      </div>

      {message && <div role="alert" className={`alert alert-${message.type} text-break`}>{message.text}</div>}

      {/* Recherche et filtres */}
      <div className="eph-card mb-3" data-aos="fade-up">
        <div className="row g-2 align-items-center">
          <div className="col-12 col-md">
            <div className="input-group">
              <span className="input-group-text"><MdSearch /></span>
              <input type="search" name="search" className="form-control" aria-label="Rechercher"
                     placeholder="Rechercher un lieu ou une note" maxLength={100}
                     value={filtres.search} onChange={changerFiltre} />
            </div>
          </div>
          <div className="col-6 col-md-auto">
            <select name="status" className="form-select" aria-label="Statut" value={filtres.status} onChange={changerFiltre}>
              <option value="">Tous les statuts</option>
              {Object.entries(STATUTS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-auto">
            <select name="sort" className="form-select" aria-label="Tri" value={filtres.sort} onChange={changerFiltre}>
              <option value="asc">Date croissante</option>
              <option value="desc">Date décroissante</option>
            </select>
          </div>
          <div className="col-12 col-md-auto d-grid">
            <button type="button" className="eph-btn-secondary justify-content-center" onClick={reinitialiser}>
              <MdRestartAlt /> Réinitialiser
            </button>
          </div>
        </div>
      </div>

      <p className="small fw-semibold mb-2" style={{ color: 'var(--eph-text-muted)' }}>{total} culte(s)</p>

      {/* Cartes */}
      {chargement ? (
        <div className="text-center py-5"><span className="spinner-border" style={{ color: 'var(--eph-violet-royal)' }} /></div>
      ) : liste.length === 0 ? (
        <div className="eph-card text-center py-5">
          <MdEventAvailable size={48} style={{ color: 'var(--eph-or-doux)' }} />
          <p className="mb-0 mt-2">Aucun culte pour ces critères.</p>
        </div>
      ) : (
        <div className="row g-3">
          {liste.map((s, i) => {
            const d = lireDate(s.service_date);
            return (
              <div className="col-12 col-md-6 col-xl-4" style={{ minWidth: 0 }} key={s.id} data-aos="fade-up" data-aos-delay={(i % 3) * 100}>
                <article className={`sd-carte ${s.status}`}>
                  <div className="d-flex align-items-start gap-3">
                    <div className="sd-date">
                      <small>{d.toLocaleDateString('fr-FR', { month: 'short' })}</small>
                      <strong>{d.getDate()}</strong>
                      <small>{d.getFullYear()}</small>
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h2 className="fs-6 fw-bold mb-2" style={{ color: 'var(--eph-bleu-nuit)' }}>Culte</h2>
                      <span className={`sd-statut ${s.status}`}>{STATUTS[s.status]}</span>
                    </div>
                  </div>
                  <div className="sd-ligne"><MdSchedule /><span className="text-break">{heure(s.start_time)}</span></div>
                  <div className="sd-ligne"><MdPlace /><span className="text-break">{s.location}</span></div>
                  {s.notes && <div className="sd-ligne"><MdNotes /><span className="text-break">{s.notes}</span></div>}
                  {estAdmin && (
                    <div className="sd-actions">
                      <button type="button" className="sd-action" aria-label="Modifier" title="Modifier"
                              onClick={() => ouvrir({ type: 'modifier', service: s })}>
                        <MdEdit size={18} />
                      </button>
                      <button type="button" className="sd-action danger" aria-label="Supprimer" title="Supprimer"
                              onClick={() => ouvrir({ type: 'supprimer', service: s })}>
                        <MdDelete size={18} />
                      </button>
                    </div>
                  )}
                </article>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
        <button type="button" className="eph-btn-secondary" disabled={page <= 1 || chargement} onClick={() => setPage(page - 1)}>
          <MdChevronLeft /> Précédent
        </button>
        <span className="small fw-semibold">Page {page} / {lastPage}</span>
        <button type="button" className="eph-btn-secondary" disabled={page >= lastPage || chargement} onClick={() => setPage(page + 1)}>
          Suivant <MdChevronRight />
        </button>
      </div>

      {/* Fenêtres */}
      {fenetre && createPortal(
        <div className="sd-fond" role="dialog" aria-modal="true">
          <div className="sd-fenetre">
            <div className="eph-card eph-card--gold-accent">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="fs-5 fw-bold mb-0" style={{ color: 'var(--eph-bleu-nuit)' }}>
                  {{ creer: 'Nouveau culte', modifier: 'Modifier le culte', supprimer: 'Confirmer la suppression' }[fenetre.type]}
                </h2>
                <button type="button" className="sd-action" aria-label="Fermer" onClick={fermer}><MdClose size={18} /></button>
              </div>

              {erreur && <div role="alert" className="alert alert-danger small text-break">{erreur}</div>}

              {fenetre.type === 'supprimer' ? (
                <div className="text-center">
                  <MdWarningAmber size={48} style={{ color: 'var(--eph-or-doux)' }} />
                  <p className="mt-2">Supprimer le culte du <strong>{dateLongue(fenetre.service.service_date)}</strong> ?</p>
                  <div className="d-flex flex-column flex-sm-row gap-2 justify-content-center">
                    <button type="button" className="eph-btn-secondary" onClick={fermer} disabled={envoi}>Annuler</button>
                    <button type="button" className="eph-btn-primary" style={{ background: '#B91C1C' }}
                            disabled={envoi} onClick={() => supprimer(fenetre.service.id)}>
                      {envoi ? <span className="spinner-border spinner-border-sm" /> : 'Oui, supprimer'}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={enregistrer}>
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label htmlFor="service_date" className="form-label small fw-bold">Date</label>
                      <input id="service_date" name="service_date" type="date" required className="form-control"
                             min={aujourdhui()}
                             value={form.service_date} onChange={handleChange} />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="start_time" className="form-label small fw-bold">Heure (facultatif)</label>
                      <input id="start_time" name="start_time" type="time" className="form-control"
                             value={form.start_time} onChange={handleChange} />
                    </div>
                    <div className="col-12">
                      <label htmlFor="location" className="form-label small fw-bold">Lieu</label>
                      <input id="location" name="location" className="form-control" maxLength={255}
                             required={fenetre.type === 'modifier'} placeholder={LIEU_PAR_DEFAUT}
                             value={form.location} onChange={handleChange} />
                    </div>
                    <div className="col-12">
                      <label htmlFor="status" className="form-label small fw-bold">Statut</label>
                      <select id="status" name="status" className="form-select" value={form.status} onChange={handleChange}>
                        {Object.entries(STATUTS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                      </select>
                    </div>
                    <div className="col-12">
                      <label htmlFor="notes" className="form-label small fw-bold">Notes</label>
                      <textarea id="notes" name="notes" rows={3} maxLength={2000} className="form-control"
                                value={form.notes} onChange={handleChange} />
                    </div>
                  </div>
                  <div className="d-flex flex-column-reverse flex-sm-row gap-2 justify-content-end mt-4">
                    <button type="button" className="eph-btn-secondary" onClick={fermer} disabled={envoi}>Annuler</button>
                    <button type="submit" className="eph-btn-primary" disabled={envoi}>
                      {envoi ? <span className="spinner-border spinner-border-sm" /> : 'Enregistrer'}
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