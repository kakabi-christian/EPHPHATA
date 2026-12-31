// Goal_Sunday_Service_Admin_Page.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdFlag, MdAdd, MdEdit, MdDelete, MdClose, MdSearch, MdRestartAlt,
  MdChevronLeft, MdChevronRight, MdArrowUpward, MdArrowDownward, MdWarningAmber,
  MdPictureAsPdf, MdPlace, MdGroups,
} from 'react-icons/md';
import { goalSundayService } from '../../Services/Goal_Sunday_Service';
import type {
  GoalSundayCulte, GoalSundayService, GoalSundayServiceFilters,
  GoalSundayServicePage, GoalSundayStatus,
} from '../../Models/Goal_Sunday_Service';
import Goal_Sunday_Details from './Goal_Sunday_Details';
//@ts-ignore
import '../../App.css';

type Saisie = { sunday_service_id: string; target_count: string };
type Fenetre = { type: 'modifier' | 'supprimer'; objectif: GoalSundayService } | null;

const SAISIE_VIDE: Saisie = { sunday_service_id: '', target_count: '' };
const FILTRES_VIDES = { search: '', status: '', from: '', to: '' };

const STATUTS: Record<GoalSundayStatus, { texte: string; fond: string; couleur: string }> = {
  in_progress: { texte: 'En cours', fond: 'var(--eph-violet-royal-soft)', couleur: 'var(--eph-violet-royal)' },
  achieved: { texte: 'Atteint', fond: '#ECFDF5', couleur: '#047857' },
  not_achieved: { texte: 'Expiré, non atteint', fond: '#FEF2F2', couleur: '#B91C1C' },
  cancelled: { texte: 'Annulé', fond: 'var(--eph-surface-subtle)', couleur: 'var(--eph-text-muted)' },
};

const aujourdhui = () => new Date().toLocaleDateString('fr-CA'); // AAAA-MM-JJ
const estPasse = (date: string) => date.slice(0, 10) < aujourdhui();
const dateLongue = (date: string) =>
  new Date(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

export default function Goal_Sunday_Service_Admin_Page() {
  const [cultes, setCultes] = useState<GoalSundayCulte[]>([]);
  const [nbBergers, setNbBergers] = useState<number | null>(null);
  const [saisie, setSaisie] = useState<Saisie>(SAISIE_VIDE);
  const [edition, setEdition] = useState<Saisie>(SAISIE_VIDE);
  const [filtres, setFiltres] = useState(FILTRES_VIDES);
  const [tri, setTri] = useState<NonNullable<GoalSundayServiceFilters['sort']>>('service_date');
  const [sens, setSens] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [resultat, setResultat] = useState<GoalSundayServicePage | null>(null);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [exportId, setExportId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);
  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [detail, setDetail] = useState<GoalSundayService | null>(null);
  const [erreurFenetre, setErreurFenetre] = useState('');
  const requete = useRef(0);

  useEffect(() => { AOS.init({ duration: 700, once: true }); }, []);
  useEffect(() => { AOS.refreshHard(); }, [chargement]);

  useEffect(() => {
    goalSundayService.getCultes()
      .then(setCultes)
      .catch((e) => setMessage({ type: 'danger', text: texteErreur(e, 'Impossible de charger les cultes.') }));
  }, []);

  useEffect(() => {
    goalSundayService.getBergersCount()
      .then(setNbBergers)
      .catch(() => setNbBergers(null));
  }, []);

  const charger = useCallback(async () => {
    const numero = ++requete.current;
    setChargement(true);
    try {
      const remplis = Object.fromEntries(Object.entries(filtres).filter(([, v]) => v !== ''));
      const res = await goalSundayService.getAll({
        ...(remplis as GoalSundayServiceFilters), sort: tri, direction: sens, page,
      });
      if (numero !== requete.current) return;
      if (page > res.last_page) { setPage(res.last_page); return; }
      setResultat(res);
    } catch (e) {
      if (numero === requete.current) {
        setMessage({ type: 'danger', text: texteErreur(e, 'Impossible de charger les objectifs.') });
      }
    } finally {
      if (numero === requete.current) setChargement(false);
    }
  }, [filtres, tri, sens, page]);

  useEffect(() => {
    const attente = setTimeout(charger, 300);
    return () => clearTimeout(attente);
  }, [charger]);

  const filtrer = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFiltres((f) => ({ ...f, [e.target.name]: e.target.value }));
    setPage(1);
  };

  const versPayload = (s: Saisie) => ({
    sunday_service_id: Number(s.sunday_service_id),
    target_count: Number(s.target_count),
  });

  const creer = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    setMessage(null);
    try {
      const res = await goalSundayService.create(versPayload(saisie));
      setMessage({ type: 'success', text: res.message });
      setSaisie(SAISIE_VIDE);
      await charger();
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Création impossible.') });
    } finally {
      setEnvoi(false);
    }
  };

  const ouvrir = (type: 'modifier' | 'supprimer', objectif: GoalSundayService) => {
    setErreurFenetre('');
    setMessage(null);
    setEdition({
      sunday_service_id: String(objectif.sunday_service_id),
      target_count: String(objectif.target_count),
    });
    setFenetre({ type, objectif });
  };

  const valider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fenetre) return;
    setEnvoi(true);
    setErreurFenetre('');
    try {
      const res = fenetre.type === 'modifier'
        ? await goalSundayService.update(fenetre.objectif.id, versPayload(edition))
        : await goalSundayService.remove(fenetre.objectif.id);
      setMessage({ type: 'success', text: res.message });
      setFenetre(null);
      await charger();
    } catch (error) {
      setErreurFenetre(texteErreur(error, 'Action impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  const exporter = async (o: GoalSundayService) => {
    setMessage(null);
    setExportId(o.id);
    try {
      await goalSundayService.exportPresents(o.id, o.sunday_service.service_date);
    } catch {
      setMessage({ type: 'danger', text: 'Export PDF impossible.' });
    } finally {
      setExportId(null);
    }
  };

  const champs = (v: Saisie, changer: (s: Saisie) => void, p: string) => (
    <>
      <label htmlFor={`${p}-culte`} className="form-label small fw-bold">Culte</label>
      <select id={`${p}-culte`} className="form-select obj-champ mb-3" required value={v.sunday_service_id}
              onChange={(e) => changer({ ...v, sunday_service_id: e.target.value })}>
        <option value="">Choisir un culte à venir</option>
        {cultes
          .filter((c) => c.status !== 'cancelled' && !estPasse(c.service_date))
          .map((c) => <option key={c.id} value={c.id}>{dateLongue(c.service_date)}</option>)}
      </select>
      <label htmlFor={`${p}-cible`} className="form-label small fw-bold">Nombre de personnes attendues</label>
      <input id={`${p}-cible`} type="number" min={1} max={100000} required placeholder="200"
             className="form-control obj-champ obj-cible" value={v.target_count}
             onChange={(e) => changer({ ...v, target_count: e.target.value })} />
      {nbBergers !== null && Number(v.target_count) > 0 && (
        <div className="mt-2 p-3 small" role="status"
             style={{ background: 'var(--eph-violet-royal-soft)', color: 'var(--eph-bleu-nuit)',
                      borderLeft: '4px solid var(--eph-or-doux)', borderRadius: 'var(--eph-radius-sm)' }}>
          {nbBergers === 0 ? 'Aucun berger actif pour le moment.' : (
            <>
              <strong>{nbBergers} berger(s)</strong> actif(s), soit{' '}
              <strong>{Math.ceil(Number(v.target_count) / nbBergers)} personne(s) par berger</strong>
              {' '}({Math.ceil(Number(v.target_count) / nbBergers) * nbBergers} au total).
            </>
          )}
        </div>
      )}
    </>
  );

  const objectifs = resultat?.data ?? [];
  const lastPage = resultat?.last_page ?? 1;
  const filtreActif = Object.values(filtres).some(Boolean);

  return (
    <div style={{ width: '100%', minWidth: 0, overflowX: 'clip' }}>
      <style>{`
        .obj-hero { padding: 20px 18px; color: var(--eph-surface); border-radius: var(--eph-radius-lg);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux); box-shadow: var(--eph-shadow-md); }
        @media (min-width: 768px) { .obj-hero { padding: 26px 24px; } }
        .obj-champ { background-color: var(--eph-surface-subtle); border: 1px solid var(--eph-border);
          border-radius: var(--eph-radius-sm); }
        .obj-champ:focus { border-color: var(--eph-violet-royal); box-shadow: 0 0 0 3px var(--eph-violet-royal-soft); }
        .obj-cible { font-size: 1.5rem; font-weight: 700; color: var(--eph-bleu-nuit); }
        @media (min-width: 768px) { .obj-cible { font-size: 1.8rem; } }

        .obj-carte { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
        .obj-haut { display: flex; align-items: flex-start; gap: 14px; min-width: 0; }
        .obj-part { width: 84px; flex-shrink: 0; padding: 10px 8px; text-align: center;
          border-radius: var(--eph-radius-md); background: var(--eph-bleu-nuit); color: var(--eph-surface);
          border-top: 3px solid var(--eph-or-doux); }
        @media (min-width: 768px) { .obj-part { width: 98px; padding: 12px 10px; } }
        .obj-part strong { display: block; font-size: 1.65rem; line-height: 1.05; color: var(--eph-or-doux); }
        @media (min-width: 768px) { .obj-part strong { font-size: 1.95rem; } }
        .obj-part small { font-size: .72rem; opacity: .9; }

        .obj-meta { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: .85rem;
          color: var(--eph-text-muted); margin-top: 6px; }
        .obj-meta span { display: inline-flex; align-items: center; gap: 4px; }

        .obj-progression { padding: 10px 12px; border-radius: var(--eph-radius-md);
          background: var(--eph-surface-subtle); border: 1px solid var(--eph-border); }
        .obj-barre { height: 8px; border-radius: 99px; overflow: hidden; background: var(--eph-border); margin-top: 8px; }
        .obj-barre span { display: block; height: 100%;
          background: linear-gradient(90deg, var(--eph-violet-royal), var(--eph-or-doux)); }

        .obj-pied { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
          gap: 10px; padding-top: 12px; border-top: 1px solid var(--eph-border); }
        .obj-actions { display: flex; align-items: center; gap: 8px; margin-left: auto; }
        .obj-action { display: inline-flex; align-items: center; justify-content: center;
          width: 38px; height: 38px; padding: 0; border: 0; cursor: pointer; flex-shrink: 0;
          border-radius: var(--eph-radius-sm); background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); }
        .obj-action:hover { filter: brightness(0.96); }
        .obj-action:disabled { opacity: .4; cursor: not-allowed; }

        .obj-fond { position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto;
          background: rgba(23, 37, 84, .65); backdrop-filter: blur(4px); }
        @media (min-width: 576px) { .obj-fond { padding: 16px; } }
        .obj-modal { max-height: calc(100dvh - 24px); overflow-y: auto; }
      `}</style>

      <div className="obj-hero mb-3" data-aos="fade-down">
        <h1 className="fs-3 fw-bold mb-1"><MdFlag className="me-2" />Objectifs du culte</h1>
        <p className="mb-0 small">Fixez le nombre attendu : chaque berger reçoit sa part par notification.</p>
      </div>

      {message && <div role="alert" className={`alert alert-${message.type} text-break`}>{message.text}</div>}

      <div className="row g-3">
        <div className="col-12 col-xl-4" style={{ minWidth: 0 }} data-aos="fade-right">
          <form className="eph-card eph-card--gold-accent" onSubmit={creer}>
            <h2 className="fs-5 fw-bold mb-3" style={{ color: 'var(--eph-bleu-nuit)' }}>Nouvel objectif</h2>
            {champs(saisie, setSaisie, 'new')}
            <button type="submit" className="eph-btn-primary w-100 justify-content-center mt-3" disabled={envoi}>
              {envoi ? <span className="spinner-border spinner-border-sm" /> : <><MdAdd /> Créer et notifier</>}
            </button>
          </form>
        </div>

        <div className="col-12 col-xl-8" style={{ minWidth: 0 }}>
          <div className="eph-card mb-3" data-aos="fade-left">
            <div className="row g-2">
              <div className="col-12 col-md-8">
                <div className="input-group">
                  <span className="input-group-text"><MdSearch /></span>
                  <input name="search" type="search" className="form-control obj-champ" aria-label="Lieu du culte"
                         placeholder="Rechercher par lieu" value={filtres.search} onChange={filtrer} />
                </div>
              </div>
              <div className="col-12 col-md-4">
                <select name="status" className="form-select obj-champ" aria-label="Statut"
                        value={filtres.status} onChange={filtrer}>
                  <option value="">Tous les statuts</option>
                  {Object.entries(STATUTS).map(([v, s]) => <option key={v} value={v}>{s.texte}</option>)}
                </select>
              </div>
              <div className="col-6 col-md-3">
                <input name="from" type="date" className="form-control obj-champ" aria-label="Du"
                       title="Du" value={filtres.from} onChange={filtrer} />
              </div>
              <div className="col-6 col-md-3">
                <input name="to" type="date" className="form-control obj-champ" aria-label="Au"
                       title="Au" value={filtres.to} onChange={filtrer} />
              </div>
              <div className="col-12 col-sm-8 col-md-4">
                <div className="input-group">
                  <select className="form-select obj-champ" aria-label="Trier par" value={tri}
                          onChange={(e) => { setTri(e.target.value as typeof tri); setPage(1); }}>
                    <option value="service_date">Date du culte</option>
                    <option value="target_count">Objectif</option>
                    <option value="created_at">Date de création</option>
                  </select>
                  <button type="button" className="eph-btn-secondary" aria-label="Inverser l’ordre"
                          onClick={() => { setSens(sens === 'asc' ? 'desc' : 'asc'); setPage(1); }}>
                    {sens === 'asc' ? <MdArrowUpward /> : <MdArrowDownward />}
                  </button>
                </div>
              </div>
              <div className="col-12 col-sm-4 col-md-2 d-grid">
                <button type="button" className="eph-btn-secondary justify-content-center" disabled={!filtreActif}
                        aria-label="Effacer les filtres"
                        onClick={() => { setFiltres(FILTRES_VIDES); setPage(1); }}>
                  <MdRestartAlt />
                </button>
              </div>
            </div>
          </div>

          {chargement ? (
            <div className="text-center py-5"><span className="spinner-border" /></div>
          ) : objectifs.length === 0 ? (
            <div className="eph-card text-center py-5">
              {filtreActif ? 'Aucun objectif pour ces critères.' : 'Créez votre premier objectif de culte.'}
            </div>
          ) : (
            objectifs.map((o, i) => {
              const statut = STATUTS[o.status];
              const presents = o.final_count ?? 0;
              const taux = Math.round((presents * 100) / o.target_count);
              return (
                <article key={o.id} className="eph-card eph-card--gold-accent obj-carte mb-3"
                         data-aos="fade-up" data-aos-delay={i * 60}>
                  <div className="obj-haut">
                    <div className="obj-part">
                      <strong>{o.count_per_berger}</strong>
                      <small>par berger</small>
                    </div>
                    <div className="flex-grow-1" style={{ minWidth: 0 }}>
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <h3 className="fs-6 fw-bold mb-0 text-capitalize text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>
                          {dateLongue(o.sunday_service.service_date)}
                        </h3>
                        <span className="badge" style={{ background: statut.fond, color: statut.couleur }}>
                          {statut.texte}
                        </span>
                      </div>
                      <div className="obj-meta">
                        <span className="text-break"><MdPlace size={15} />{o.sunday_service.location}</span>
                        <span><MdGroups size={15} />{o.bergers_count} berger(s)</span>
                      </div>
                    </div>
                  </div>

                  <div className="obj-progression">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-1 small">
                      <span className="fw-semibold" style={{ color: 'var(--eph-bleu-nuit)' }}>
                        {presents} / {o.target_count} présent(s)
                      </span>
                      <span className="fw-bold" style={{ color: 'var(--eph-violet-royal)' }}>{taux} %</span>
                    </div>
                    <div className="obj-barre">
                      <span style={{ width: `${Math.min(taux, 100)}%` }} />
                    </div>
                  </div>

                  <div className="obj-pied">
                    <button type="button" className="eph-btn-secondary" onClick={() => setDetail(o)}>
                      Voir plus
                    </button>
                    <div className="obj-actions">
                      <button type="button" className="obj-action" aria-label="Exporter les présents en PDF"
                              title="Exporter les présents en PDF" disabled={exportId !== null}
                              onClick={() => exporter(o)}>
                        {exportId === o.id ? <span className="spinner-border spinner-border-sm" /> : <MdPictureAsPdf size={18} />}
                      </button>
                      <button type="button" className="obj-action" aria-label="Modifier" title="Modifier"
                              disabled={estPasse(o.sunday_service.service_date)}
                              onClick={() => ouvrir('modifier', o)}><MdEdit size={18} /></button>
                      <button type="button" className="obj-action" aria-label="Supprimer" title="Supprimer"
                              style={{ background: '#FEF2F2', color: '#B91C1C' }}
                              onClick={() => ouvrir('supprimer', o)}><MdDelete size={18} /></button>
                    </div>
                  </div>
                </article>
              );
            })
          )}

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <button type="button" className="eph-btn-secondary" disabled={page <= 1 || chargement}
                    onClick={() => setPage(page - 1)}><MdChevronLeft /> Précédent</button>
            <span className="small fw-semibold">Page {page} / {lastPage}</span>
            <button type="button" className="eph-btn-secondary" disabled={page >= lastPage || chargement}
                    onClick={() => setPage(page + 1)}>Suivant <MdChevronRight /></button>
          </div>
        </div>
      </div>

      {detail && <Goal_Sunday_Details objectif={detail} onClose={() => setDetail(null)} />}

      {fenetre && createPortal(
        <div className="obj-fond" role="dialog" aria-modal="true">
          <form className="eph-card eph-card--gold-accent obj-modal m-auto w-100" style={{ maxWidth: 440 }} onSubmit={valider}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="fs-5 fw-bold mb-0" style={{ color: 'var(--eph-bleu-nuit)' }}>
                {fenetre.type === 'modifier' ? 'Modifier l’objectif' : 'Supprimer l’objectif'}
              </h2>
              <button type="button" className="obj-action" aria-label="Fermer" disabled={envoi}
                      onClick={() => setFenetre(null)}><MdClose size={18} /></button>
            </div>

            {erreurFenetre && <div role="alert" className="alert alert-danger small text-break">{erreurFenetre}</div>}

            {fenetre.type === 'modifier' ? champs(edition, setEdition, 'edit') : (
              <div className="text-center">
                <MdWarningAmber size={48} style={{ color: 'var(--eph-or-doux)' }} />
                <p className="mt-2">
                  Supprimer l’objectif de <strong>{fenetre.objectif.target_count} personnes</strong> du{' '}
                  {dateLongue(fenetre.objectif.sunday_service.service_date)} ?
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