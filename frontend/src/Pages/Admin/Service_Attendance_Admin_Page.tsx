import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdGroups, MdAdd, MdEdit, MdDelete, MdClose, MdSearch, MdRestartAlt, MdSchedule,
  MdChevronLeft, MdChevronRight, MdEmojiEvents, MdEvent, MdFactCheck, MdTrendingUp,
  MdWarningAmber, MdArrowUpward, MdArrowDownward,
} from 'react-icons/md';
import api from '../../Services/api';
import { serviceAttendanceService } from '../../Services/Service_Attendance';
import type {
  ServiceAttendance, ServiceAttendanceFilters, ServiceAttendancePage,
} from '../../Models/Service_Attendance';
//@ts-ignore
import '../../App.css';

type Culte = { id: number; service_date: string; location: string; status: string };
type Fenetre = { type: 'modifier' | 'supprimer'; comptage: ServiceAttendance } | null;
type Saisie = { sunday_service_id: string; counted_at: string; present_count: string; notes: string };

const FILTRES_VIDES = {
  search: '', sunday_service_id: '', status: '', from: '', to: '',
  time_from: '', time_to: '', min_count: '', max_count: '',
};
type Filtres = typeof FILTRES_VIDES;

const STATUTS: Record<string, string> = {
  scheduled: 'Programmé', completed: 'Terminé', cancelled: 'Annulé',
};

const heureActuelle = () => new Date().toTimeString().slice(0, 5);
const jourLocal = (valeur: string | Date) => new Date(valeur).toLocaleDateString('fr-CA'); // AAAA-MM-JJ
const dateLongue = (valeur: string) =>
  new Date(valeur).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

export default function Service_Attendance_Admin_Page() {
  const [cultes, setCultes] = useState<Culte[]>([]);
  const [saisie, setSaisie] = useState<Saisie>({
    sunday_service_id: '', counted_at: heureActuelle(), present_count: '', notes: '',
  });

  const [filtres, setFiltres] = useState<Filtres>(FILTRES_VIDES);
  const [tri, setTri] = useState<NonNullable<ServiceAttendanceFilters['sort']>>('service_date');
  const [sens, setSens] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [parPage, setParPage] = useState(5);

  const [resultat, setResultat] = useState<ServiceAttendancePage | null>(null);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);
  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [edition, setEdition] = useState<Saisie>(saisie);
  const [erreurFenetre, setErreurFenetre] = useState('');
  const requete = useRef(0);

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
  }, []);

  useEffect(() => {
    AOS.refreshHard();
  }, [chargement]);

  /* Liste des cultes pour les menus déroulants */
  useEffect(() => {
    const lire = async () => {
      let tous: Culte[] = [];
      let p = 1;
      let dernier = 1;
      do {
        const { data } = await api.get('/sunday-services', { params: { per_page: 100, page: p } });
        tous = tous.concat(Array.isArray(data) ? data : data.data);
        dernier = data.last_page ?? data.meta?.last_page ?? 1;
        p++;
      } while (p <= dernier);

      tous.sort((a, b) => b.service_date.localeCompare(a.service_date));
      setCultes(tous);

      const aujourdhui = jourLocal(new Date());
      const propose = tous.find((c) => c.status !== 'cancelled' && jourLocal(c.service_date) <= aujourdhui);
      if (propose) setSaisie((s) => ({ ...s, sunday_service_id: s.sunday_service_id || String(propose.id) }));
    };
    lire().catch((e) => setMessage({ type: 'danger', text: texteErreur(e, 'Impossible de charger les cultes.') }));
  }, []);

  const charger = useCallback(async () => {
    const numero = ++requete.current;
    setChargement(true);
    try {
      const remplis = Object.fromEntries(Object.entries(filtres).filter(([, v]) => v !== ''));
      const res = await serviceAttendanceService.getAll({
        ...(remplis as ServiceAttendanceFilters),
        sort: tri, direction: sens, page, per_page: parPage,
      });
      if (numero !== requete.current) return;
      if (page > res.last_page) {
        setPage(res.last_page);
        return;
      }
      setResultat(res);
    } catch (e) {
      if (numero === requete.current) {
        setMessage({ type: 'danger', text: texteErreur(e, 'Impossible de charger les effectifs.') });
      }
    } finally {
      if (numero === requete.current) setChargement(false);
    }
  }, [filtres, tri, sens, page, parPage]);

  useEffect(() => {
    const attente = setTimeout(charger, 300);
    return () => clearTimeout(attente);
  }, [charger]);

  const filtrer = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFiltres((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const versPayload = (s: Saisie) => ({
    sunday_service_id: Number(s.sunday_service_id),
    counted_at: s.counted_at,
    present_count: Number(s.present_count),
    notes: s.notes.trim() || null,
  });

  const ajouter = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    setMessage(null);
    try {
      const res = await serviceAttendanceService.create(versPayload(saisie));
      setMessage({ type: 'success', text: res.message });
      setSaisie((s) => ({ ...s, counted_at: heureActuelle(), present_count: '', notes: '' }));
      await charger();
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Enregistrement impossible.') });
    } finally {
      setEnvoi(false);
    }
  };

  const ouvrir = (type: 'modifier' | 'supprimer', c: ServiceAttendance) => {
    setErreurFenetre('');
    setMessage(null);
    setEdition({
      sunday_service_id: String(c.sunday_service_id),
      counted_at: c.counted_at.slice(0, 5),
      present_count: String(c.present_count),
      notes: c.notes ?? '',
    });
    setFenetre({ type, comptage: c });
  };

  const valider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fenetre) return;
    setEnvoi(true);
    setErreurFenetre('');
    try {
      const res = fenetre.type === 'modifier'
        ? await serviceAttendanceService.update(fenetre.comptage.id, versPayload(edition))
        : await serviceAttendanceService.remove(fenetre.comptage.id);
      setMessage({ type: 'success', text: res.message });
      setFenetre(null);
      await charger();
    } catch (error) {
      setErreurFenetre(texteErreur(error, 'Action impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  const lignes = resultat?.data ?? [];
  const resume = resultat?.resume;
  const lastPage = resultat?.last_page ?? 1;
  const filtreActif = Object.values(filtres).some(Boolean);
  const groupe = tri === 'service_date';

  const formulaire = (valeurs: Saisie, changer: (v: Saisie) => void, prefixe: string) => {
    const maj = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      changer({ ...valeurs, [e.target.name]: e.target.value });

    return (
      <div className="row g-2">
        <div className="col-12">
          <label htmlFor={`${prefixe}-culte`} className="form-label att-label">Culte</label>
          <select id={`${prefixe}-culte`} name="sunday_service_id" className="form-select att-champ"
                  value={valeurs.sunday_service_id} onChange={maj} required>
            <option value="">Choisir un culte</option>
            {cultes
              .filter((c) => c.status !== 'cancelled' || String(c.id) === valeurs.sunday_service_id)
              .map((c) => <option key={c.id} value={c.id}>{dateLongue(c.service_date)}</option>)}
          </select>
        </div>
        <div className="col-6">
          <label htmlFor={`${prefixe}-heure`} className="form-label att-label">Heure</label>
          <input id={`${prefixe}-heure`} type="time" name="counted_at" className="form-control att-champ"
                 value={valeurs.counted_at} onChange={maj} required />
        </div>
        <div className="col-6">
          <label htmlFor={`${prefixe}-effectif`} className="form-label att-label">Présents</label>
          <input id={`${prefixe}-effectif`} type="number" name="present_count" min={0} max={100000} step={1}
                 inputMode="numeric" placeholder="45" className="form-control att-champ att-nombre"
                 value={valeurs.present_count} onChange={maj} required />
        </div>
        <div className="col-12">
          <label htmlFor={`${prefixe}-note`} className="form-label att-label">Note (facultatif)</label>
          <input id={`${prefixe}-note`} name="notes" maxLength={255} className="form-control att-champ"
                 value={valeurs.notes} onChange={maj} />
        </div>
      </div>
    );
  };

  const champFiltre = (nom: keyof Filtres, titre: string, type: string, classe = 'col-6 col-md-4 col-lg-3') => (
    <div className={classe}>
      <label htmlFor={`f-${nom}`} className="form-label att-label">{titre}</label>
      <input id={`f-${nom}`} name={nom} type={type} min={type === 'number' ? 0 : undefined}
             className="form-control att-champ" value={filtres[nom]} onChange={filtrer} />
    </div>
  );

  return (
    <div className="att-page">
      <style>{`
        .att-page { width: 100%; min-width: 0; overflow-x: clip; }
        .att-hero {
          padding: 20px 18px; color: var(--eph-surface); border-radius: var(--eph-radius-lg);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux); box-shadow: var(--eph-shadow-md);
        }
        @media (min-width: 768px) { .att-hero { padding: 26px 24px; } }
        .att-stat { display: flex; align-items: center; gap: 12px; height: 100%; padding: 14px; min-width: 0;
          background: var(--eph-surface); border: 1px solid var(--eph-border);
          border-radius: var(--eph-radius-lg); box-shadow: var(--eph-shadow-md); }
        @media (min-width: 768px) { .att-stat { gap: 14px; padding: 16px; } }
        .att-stat-icone { display: grid; place-items: center; width: 42px; height: 42px; flex-shrink: 0;
          border-radius: var(--eph-radius-sm); background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); }
        @media (min-width: 768px) { .att-stat-icone { width: 48px; height: 48px; } }
        .att-stat > div { min-width: 0; }
        .att-stat strong { display: block; font-size: 1.35rem; line-height: 1.1; color: var(--eph-bleu-nuit); }
        @media (min-width: 768px) { .att-stat strong { font-size: 1.6rem; } }
        .att-stat small { color: var(--eph-text-muted); font-size: 0.78rem; display: block; line-height: 1.25; }
        .att-titre { display: flex; align-items: center; gap: 8px; font-size: 1.1rem; font-weight: 700;
          color: var(--eph-bleu-nuit); margin-bottom: 16px; }
        .att-label { font-size: .72rem; font-weight: 700; text-transform: uppercase;
          color: var(--eph-text-muted); margin-bottom: 4px; }
        .att-champ { background-color: var(--eph-surface-subtle); border: 1px solid var(--eph-border);
          border-radius: var(--eph-radius-sm); font-size: .9rem; }
        .att-champ:focus { border-color: var(--eph-violet-royal); box-shadow: 0 0 0 3px var(--eph-violet-royal-soft); }
        .att-nombre { font-weight: 700; color: var(--eph-bleu-nuit); }
        .att-table thead th { background: var(--eph-bleu-nuit); color: var(--eph-surface); border: 0;
          padding: 12px; font-size: .8rem; text-transform: uppercase; white-space: nowrap; }
        .att-table td { padding: 11px 12px; vertical-align: middle; }
        .att-groupe td { background: var(--eph-violet-royal-soft); border-left: 4px solid var(--eph-or-doux); }
        .att-barre { height: 6px; border-radius: 99px; background: var(--eph-surface-subtle); overflow: hidden; }
        .att-barre span { display: block; height: 100%;
          background: linear-gradient(90deg, var(--eph-violet-royal), var(--eph-or-doux)); }
        .att-action { display: inline-flex; align-items: center; justify-content: center;
          width: 36px; height: 36px; padding: 0; margin-left: 4px; border: 0; cursor: pointer; flex-shrink: 0;
          border-radius: var(--eph-radius-sm); background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); }
        .att-action--danger { background: #FEF2F2; color: #B91C1C; }
        .att-fond { position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto;
          background: rgba(23, 37, 84, .65); backdrop-filter: blur(4px); }
        @media (min-width: 576px) { .att-fond { padding: 16px; } }
        .att-modal { max-height: calc(100dvh - 24px); overflow-y: auto; }
        @media (prefers-reduced-motion: reduce) {
          .att-page [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important; }
        }
      `}</style>

      {/* En-tête */}
      <div className="att-hero mb-3" data-aos="fade-down">
        <h1 className="fs-3 fw-bold mb-1"><MdGroups className="me-2" />Effectif des cultes</h1>
        <p className="mb-0 small">Notez le nombre de personnes présentes, à différentes heures d’un même culte.</p>
      </div>

      {/* Résumé des résultats filtrés */}
      <div className="row g-2 g-md-3 mb-3">
        {[
          { titre: 'Record de présence', valeur: resume?.record, Icone: MdEmojiEvents },
          { titre: 'Pic moyen par culte', valeur: resume?.moyenne_pic, Icone: MdTrendingUp },
          { titre: 'Cultes comptés', valeur: resume?.cultes, Icone: MdEvent },
          { titre: 'Comptages saisis', valeur: resume?.comptages, Icone: MdFactCheck },
        ].map(({ titre, valeur, Icone }, i) => (
          <div className="col-6 col-xl-3" style={{ minWidth: 0 }} key={titre} data-aos="zoom-in" data-aos-delay={i * 80}>
            <div className="att-stat">
              <span className="att-stat-icone"><Icone size={24} /></span>
              <div><strong>{valeur ?? '—'}</strong><small>{titre}</small></div>
            </div>
          </div>
        ))}
      </div>

      {message && <div role="alert" className={`alert alert-${message.type} text-break`}>{message.text}</div>}

      <div className="row g-3">
        {/* Saisie */}
        <div className="col-12 col-xl-3" style={{ minWidth: 0 }} data-aos="fade-right">
          <form className="eph-card eph-card--gold-accent" onSubmit={ajouter}>
            <h2 className="att-titre"><MdSchedule size={22} /> Nouveau comptage</h2>
            {formulaire(saisie, setSaisie, 'new')}
            <button type="submit" className="eph-btn-primary w-100 justify-content-center mt-3" disabled={envoi}>
              {envoi ? <span className="spinner-border spinner-border-sm" /> : <><MdAdd /> Enregistrer</>}
            </button>
          </form>
        </div>

        <div className="col-12 col-xl-9" style={{ minWidth: 0 }} data-aos="fade-left">
          {/* Filtres */}
          <div className="eph-card mb-3">
            <div className="row g-2 align-items-end">
              <div className="col-12 col-md-6">
                <label htmlFor="f-search" className="form-label att-label">Rechercher</label>
                <div className="input-group">
                  <span className="input-group-text"><MdSearch /></span>
                  <input id="f-search" name="search" type="search" className="form-control att-champ"
                         placeholder="Note, lieu ou nom" value={filtres.search} onChange={filtrer} />
                </div>
              </div>
              <div className="col-12 col-sm-8 col-md-4">
                <label htmlFor="f-culte" className="form-label att-label">Culte</label>
                <select id="f-culte" name="sunday_service_id" className="form-select att-champ"
                        value={filtres.sunday_service_id} onChange={filtrer}>
                  <option value="">Tous les cultes</option>
                  {cultes.map((c) => <option key={c.id} value={c.id}>{dateLongue(c.service_date)}</option>)}
                </select>
              </div>
              <div className="col-12 col-sm-4 col-md-2">
                <label htmlFor="f-status" className="form-label att-label">Statut</label>
                <select id="f-status" name="status" className="form-select att-champ"
                        value={filtres.status} onChange={filtrer}>
                  <option value="">Tous</option>
                  {Object.entries(STATUTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>

              {champFiltre('from', 'Du', 'date')}
              {champFiltre('to', 'Au', 'date')}
              {champFiltre('time_from', 'Heure de', 'time')}
              {champFiltre('time_to', 'Heure à', 'time')}
              {champFiltre('min_count', 'Effectif min.', 'number', 'col-6 col-md-3')}
              {champFiltre('max_count', 'Effectif max.', 'number', 'col-6 col-md-3')}

              <div className="col-12 col-sm-8 col-md-4">
                <label htmlFor="f-tri" className="form-label att-label">Trier par</label>
                <div className="input-group">
                  <select id="f-tri" className="form-select att-champ" value={tri}
                          onChange={(e) => { setTri(e.target.value as typeof tri); setPage(1); }}>
                    <option value="service_date">Date du culte</option>
                    <option value="counted_at">Heure</option>
                    <option value="present_count">Effectif</option>
                    <option value="created_at">Date de saisie</option>
                  </select>
                  <button type="button" className="eph-btn-secondary"
                          aria-label={sens === 'asc' ? 'Ordre croissant' : 'Ordre décroissant'}
                          title={sens === 'asc' ? 'Ordre croissant' : 'Ordre décroissant'}
                          onClick={() => { setSens(sens === 'asc' ? 'desc' : 'asc'); setPage(1); }}>
                    {sens === 'asc' ? <MdArrowUpward /> : <MdArrowDownward />}
                  </button>
                </div>
              </div>
              <div className="col-12 col-sm-4 col-md-2 d-grid">
                <button type="button" className="eph-btn-secondary justify-content-center" disabled={!filtreActif}
                        onClick={() => { setFiltres(FILTRES_VIDES); setPage(1); }}>
                  <MdRestartAlt /> Effacer
                </button>
              </div>
            </div>
          </div>

          {/* Tableau */}
          <div className="eph-card eph-card--gold-accent">
            <div className="table-responsive">
              <table className="table table-hover att-table mb-0">
                <thead>
                  <tr>
                    <th>{groupe ? 'Heure' : 'Culte et heure'}</th>
                    <th style={{ minWidth: 120 }}>Présents</th>
                    <th className="d-none d-lg-table-cell">Note</th>
                    <th className="d-none d-md-table-cell">Saisi par</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {chargement ? (
                    <tr><td colSpan={5} className="text-center py-4"><span className="spinner-border" /></td></tr>
                  ) : lignes.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-4">
                        {filtreActif ? 'Aucun résultat pour ces critères.' : 'Aucun comptage pour le moment.'}
                      </td>
                    </tr>
                  ) : (
                    lignes.map((c, i) => {
                      const culte = c.sunday_service;
                      const pic = culte.attendances_max_present_count || 0;
                      const nouveauGroupe = groupe && lignes[i - 1]?.sunday_service_id !== c.sunday_service_id;

                      return (
                        <React.Fragment key={c.id}>
                          {nouveauGroupe && (
                            <tr className="att-groupe">
                              <td colSpan={5}>
                                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                                  <div style={{ minWidth: 0 }}>
                                    <strong className="text-capitalize text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>
                                      {dateLongue(culte.service_date)}
                                    </strong>
                                    <div className="small text-break" style={{ color: 'var(--eph-text-muted)' }}>{culte.location}</div>
                                  </div>
                                  <span className="eph-badge-gold">
                                    Pic : {pic} · {culte.attendances_count} comptage{culte.attendances_count > 1 ? 's' : ''}
                                  </span>
                                </div>
                              </td>
                            </tr>
                          )}
                          <tr>
                            <td>
                              {!groupe && <div className="small text-capitalize text-break">{dateLongue(culte.service_date)}</div>}
                              <span className="fw-semibold text-nowrap"><MdSchedule className="me-1" />{c.counted_at.slice(0, 5)}</span>
                              <div className="d-lg-none small mt-1" style={{ color: 'var(--eph-text-muted)' }}>
                                {c.notes && <div className="text-break">{c.notes}</div>}
                                {c.auteur && (
                                  <div className="d-md-none text-break">
                                    Par {c.auteur.prenom} {c.auteur.nom}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td>
                              <div className="d-flex align-items-center gap-2 mb-1">
                                <strong style={{ color: 'var(--eph-bleu-nuit)' }}>{c.present_count}</strong>
                                {pic > 0 && c.present_count === pic && culte.attendances_count > 1 && (
                                  <span className="eph-badge-gold">Pic</span>
                                )}
                              </div>
                              <div className="att-barre">
                                <span style={{ width: `${pic ? (c.present_count * 100) / pic : 0}%` }} />
                              </div>
                            </td>
                            <td className="d-none d-lg-table-cell small text-break">{c.notes || '—'}</td>
                            <td className="d-none d-md-table-cell small">
                              {c.auteur ? `${c.auteur.prenom} ${c.auteur.nom}` : '—'}
                            </td>
                            <td className="text-end text-nowrap">
                              <button type="button" className="att-action" title="Modifier" aria-label="Modifier"
                                      onClick={() => ouvrir('modifier', c)}><MdEdit size={18} /></button>
                              <button type="button" className="att-action att-action--danger" title="Supprimer"
                                      aria-label="Supprimer" onClick={() => ouvrir('supprimer', c)}><MdDelete size={18} /></button>
                            </td>
                          </tr>
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
              <button type="button" className="eph-btn-secondary" disabled={page <= 1 || chargement}
                      onClick={() => setPage(page - 1)}>
                <MdChevronLeft /> Précédent
              </button>
              <div className="d-flex flex-wrap align-items-center justify-content-center gap-2">
                <span className="small fw-semibold">Page {page} / {lastPage} · {resultat?.total ?? 0} résultat(s)</span>
                <select className="form-select form-select-sm w-auto" aria-label="Lignes par page" value={parPage}
                        onChange={(e) => { setParPage(Number(e.target.value)); setPage(1); }}>
                  {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n} par page</option>)}
                </select>
              </div>
              <button type="button" className="eph-btn-secondary" disabled={page >= lastPage || chargement}
                      onClick={() => setPage(page + 1)}>
                Suivant <MdChevronRight />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fenêtre de modification / suppression */}
      {fenetre && createPortal(
        <div className="att-fond" role="dialog" aria-modal="true">
          <form className="eph-card eph-card--gold-accent att-modal m-auto w-100" style={{ maxWidth: 460 }} onSubmit={valider}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="fs-5 fw-bold mb-0" style={{ color: 'var(--eph-bleu-nuit)' }}>
                {fenetre.type === 'modifier' ? 'Modifier le comptage' : 'Supprimer le comptage'}
              </h2>
              <button type="button" className="att-action" aria-label="Fermer" disabled={envoi}
                      onClick={() => setFenetre(null)}><MdClose size={18} /></button>
            </div>

            {erreurFenetre && <div role="alert" className="alert alert-danger small text-break">{erreurFenetre}</div>}

            {fenetre.type === 'modifier' ? formulaire(edition, setEdition, 'edit') : (
              <div className="text-center">
                <MdWarningAmber size={48} style={{ color: 'var(--eph-or-doux)' }} />
                <p className="mt-2">
                  Supprimer le comptage de <strong>{fenetre.comptage.counted_at.slice(0, 5)}</strong>{' '}
                  ({fenetre.comptage.present_count} présents) du {dateLongue(fenetre.comptage.sunday_service.service_date)} ?
                </p>
              </div>
            )}

            <div className="d-flex flex-column-reverse flex-sm-row justify-content-end gap-2 mt-3">
              <button type="button" className="eph-btn-secondary" disabled={envoi}
                      onClick={() => setFenetre(null)}>Annuler</button>
              <button type="submit" className="eph-btn-primary" disabled={envoi}
                      style={fenetre.type === 'supprimer' ? { background: '#B91C1C' } : undefined}>
                {envoi ? <span className="spinner-border spinner-border-sm" />
                  : fenetre.type === 'modifier' ? 'Enregistrer' : 'Supprimer'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}