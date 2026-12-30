import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  MdAdd, MdEdit, MdDelete, MdBlock, MdFactCheck, MdClose, MdSearch, MdRestartAlt,
  MdChevronLeft, MdChevronRight, MdFlag,
} from 'react-icons/md';
import goalService from '../../Services/Goal';
import {
  Goal, GoalPeriod, GoalStatus, GOAL_PERIOD_LABELS, GOAL_STATUS_LABELS,
} from '../../Models/Goal';
//@ts-ignore
import '../../App.css';

type Formulaire = {
  title: string; period: GoalPeriod; start_date: string; end_date: string;
  target_count: string; notes: string;
};

type Fenetre =
  | { type: 'creer' }
  | { type: 'modifier' | 'annuler' | 'supprimer'; goal: Goal }
  | null;

const PAR_PAGE = 6;
const STATUTS: GoalStatus[] = ['in_progress', 'achieved', 'not_achieved', 'cancelled'];
const FILTRES_VIDES = { recherche: '', periode: '', tri: 'echeance' };

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const lireDate = (v: string) => {
  const [a, m, j] = v.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, j);
};

const afficher = (v: string) =>
  lireDate(v).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

const finPour = (debut: string, periode: GoalPeriod, actuelle: string) => {
  if (!debut || periode === 'custom') return actuelle;
  const d = lireDate(debut);
  if (periode === 'week') d.setDate(d.getDate() + 6);
  if (periode === 'month' || periode === 'semester') {
    const jour = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + (periode === 'month' ? 1 : 6));
    const dernier = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(jour - 1, dernier));
  }
  return iso(d);
};

const echeance = (g: Goal) => {
  const jours = Math.round((lireDate(g.end_date).getTime() - lireDate(iso(new Date())).getTime()) / 86400000);
  if (jours < 0) return 'Date dépassée, à vérifier';
  if (jours === 0) return "Se termine aujourd'hui";
  return `${jours} jour${jours > 1 ? 's' : ''} restant${jours > 1 ? 's' : ''}`;
};

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

const formulaireVide = (): Formulaire => {
  const debut = iso(new Date());
  return { title: '', period: 'month', start_date: debut, end_date: finPour(debut, 'month', ''), target_count: '', notes: '' };
};

export default function GoalBergerPage() {
  const [liste, setListe] = useState<Goal[]>([]);
  const [chargement, setChargement] = useState(true);
  const [statut, setStatut] = useState<'' | GoalStatus>('');
  const [filtres, setFiltres] = useState(FILTRES_VIDES);
  const [page, setPage] = useState(1);
  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [form, setForm] = useState<Formulaire>(formulaireVide);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);
  const [erreur, setErreur] = useState('');

  const charger = useCallback(async () => {
    try {
      const premiere = await goalService.getAll({ per_page: 100 });
      const suivantes = await Promise.all(
        Array.from({ length: premiere.last_page - 1 }, (_, i) =>
          goalService.getAll({ per_page: 100, page: i + 2 }))
      );
      setListe([premiere, ...suivantes].flatMap((r) => r.data));
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Impossible de charger les objectifs.') });
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  const terme = filtres.recherche.toLowerCase().trim();
  const resultats = liste
    .filter((g) =>
      `${g.title ?? ''} ${g.notes ?? ''}`.toLowerCase().includes(terme) &&
      (!statut || g.status === statut) &&
      (!filtres.periode || g.period === filtres.periode))
    .sort((a, b) =>
      filtres.tri === 'echeance'
        ? a.end_date.localeCompare(b.end_date)
        : b.created_at.localeCompare(a.created_at));

  const lastPage = Math.max(1, Math.ceil(resultats.length / PAR_PAGE));
  const pageActuelle = Math.min(page, lastPage);
  const visibles = resultats.slice((pageActuelle - 1) * PAR_PAGE, pageActuelle * PAR_PAGE);
  const principal = liste
    .filter((g) => g.status === 'in_progress')
    .sort((a, b) => a.end_date.localeCompare(b.end_date))[0];

  const ouvrir = (f: Exclude<Fenetre, null>) => {
    setErreur('');
    setMessage(null);
    if (f.type === 'creer') setForm(formulaireVide());
    if (f.type === 'modifier') {
      const g = f.goal;
      setForm({
        title: g.title ?? '', period: g.period,
        start_date: g.start_date.slice(0, 10), end_date: g.end_date.slice(0, 10),
        target_count: String(g.target_count), notes: g.notes ?? '',
      });
    }
    setFenetre(f);
  };

  const changer = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const suite = { ...prev, [name]: value } as Formulaire;
      if (name === 'period' || name === 'start_date') {
        suite.end_date = finPour(suite.start_date, suite.period, suite.end_date);
      }
      return suite;
    });
  };

  const executer = async (action: () => Promise<{ type: string; text: string }>) => {
    setEnvoi(true);
    setErreur('');
    setMessage(null);
    try {
      const resultat = await action();
      setFenetre(null);
      setMessage(resultat);
      await charger();
    } catch (error) {
      const text = texteErreur(error, 'Action impossible.');
      if (fenetre) setErreur(text);
      else setMessage({ type: 'danger', text });
    } finally {
      setEnvoi(false);
    }
  };

  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault();
    const donnees = {
      ...form,
      title: form.title.trim() || null,
      notes: form.notes.trim() || null,
      target_count: Number(form.target_count),
    };
    executer(async () => {
      if (fenetre?.type === 'modifier') {
        await goalService.update(fenetre.goal.id, donnees);
        return { type: 'success', text: 'Objectif modifié.' };
      }
      await goalService.create(donnees);
      return { type: 'success', text: 'Objectif enregistré.' };
    });
  };

  const verifier = (id: number) =>
    executer(async () => {
      const g = await goalService.verify(id);
      if (g.status === 'achieved') return { type: 'success', text: 'Gloire à Dieu, objectif atteint !' };
      if (g.status === 'not_achieved') {
        return { type: 'warning', text: `Objectif clôturé : il manquait ${g.remaining} brebis. Vous pouvez en fixer un nouveau.` };
      }
      return { type: 'info', text: `Encore ${g.remaining} brebis pour atteindre l'objectif. Courage !` };
    });

  const confirmer = (type: 'annuler' | 'supprimer', id: number) =>
    executer(async () => {
      if (type === 'annuler') await goalService.cancel(id);
      else await goalService.remove(id);
      return { type: 'success', text: type === 'annuler' ? 'Objectif annulé.' : 'Objectif supprimé.' };
    });

  const champ = (name: keyof Formulaire, label: string, type: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="mb-3">
      <label htmlFor={name} className="form-label small fw-bold">{label}</label>
      <input id={name} name={name} type={type} className="form-control" value={form[name]} onChange={changer} {...extra} />
    </div>
  );

  return (
    <div style={{ width: '100%', maxWidth: '100%' }}>
      <style>{`
        .ob-hero { display: flex; flex-wrap: wrap; align-items: center; gap: 18px; padding: 20px; color: var(--eph-surface);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux); border-radius: var(--eph-radius-lg); }
        @media (min-width: 768px) { .ob-hero { gap: 24px; padding: 24px; } }
        .ob-anneau { width: 116px; height: 116px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; margin: 0 auto; }
        .ob-anneau span { width: 92px; height: 92px; border-radius: 50%; display: grid; place-items: center;
          background: var(--eph-bleu-nuit); color: var(--eph-surface); font-size: 1.45rem; font-weight: 800; }
        @media (min-width: 768px) {
          .ob-anneau { width: 140px; height: 140px; margin: 0; }
          .ob-anneau span { width: 112px; height: 112px; font-size: 1.8rem; }
        }
        .ob-onglet { width: 100%; padding: 11px 12px; background: var(--eph-surface); border: 2px solid var(--eph-border);
          border-radius: var(--eph-radius-lg); color: var(--eph-bleu-nuit); min-width: 0;
          display: flex; align-items: center; gap: 6px; text-align: left; }
        .ob-onglet.actif { border-color: var(--eph-violet-royal); box-shadow: 0 0 0 3px var(--eph-violet-royal-soft); }
        .ob-carte { height: 100%; display: flex; flex-direction: column; gap: 12px; padding: 15px; background: var(--eph-surface);
          border: 1px solid var(--eph-border); border-left: 5px solid var(--eph-violet-royal); border-radius: var(--eph-radius-lg); min-width: 0; }
        @media (min-width: 768px) { .ob-carte { padding: 18px; } }
        .ob-carte.achieved { border-left-color: #15803D; }
        .ob-carte.not_achieved { border-left-color: #B91C1C; }
        .ob-carte.cancelled { border-left-color: var(--eph-border); }
        .ob-barre { height: 10px; border-radius: 999px; overflow: hidden; background: var(--eph-violet-royal-soft); }
        .ob-barre span { display: block; height: 100%; background: var(--eph-or-doux); }
        .ob-chiffres { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; text-align: center; color: var(--eph-bleu-nuit); }
        .ob-action { display: inline-flex; align-items: center; gap: 4px; padding: 7px 10px; border: 0;
          border-radius: var(--eph-radius-sm); background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); font-size: .88rem; }
        .ob-fond { position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto; background: rgba(23,37,84,.65); }
        .ob-fenetre { max-width: 500px; max-height: 92dvh; overflow-y: auto; margin: auto; width: 100%; }
      `}</style>

      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div className="min-w-0">
          <h1 className="fs-3 fw-bold mb-1" style={{ color: 'var(--eph-bleu-nuit)' }}>Mes objectifs</h1>
          <p className="mb-0 small" style={{ color: 'var(--eph-text-muted)' }}>Fixez un cap pour votre troupeau et suivez sa croissance.</p>
        </div>
        <button type="button" className="eph-btn-primary w-100 w-sm-auto justify-content-center" onClick={() => ouvrir({ type: 'creer' })}>
          <MdAdd size={20} /> Nouvel objectif
        </button>
      </div>

      {message && <div role="alert" className={`alert alert-${message.type}`}>{message.text}</div>}

      {principal && (
        <div className="ob-hero mb-3">
          <div className="ob-anneau" style={{ background: `conic-gradient(var(--eph-or-doux) ${principal.progress}%, rgba(255,255,255,.2) 0)` }}>
            <span>{principal.progress}%</span>
          </div>
          <div className="min-w-0 flex-grow-1 text-center text-md-start">
            <div className="small" style={{ color: 'var(--eph-or-doux)' }}>Prochaine échéance : {echeance(principal)}</div>
            <h2 className="fs-4 fw-bold my-1 text-break">{principal.title || 'Objectif sans titre'}</h2>
            <p className="mb-0 small">
              {principal.current_count} brebis sur {principal.target_count}.{' '}
              {principal.remaining > 0 ? `Il en reste ${principal.remaining} à accueillir.` : 'Le cap est atteint, pensez à vérifier.'}
            </p>
          </div>
        </div>
      )}

      <div className="row g-2 mb-3">
        {STATUTS.map((s) => (
          <div className="col-6 col-lg-3" key={s}>
            <button type="button" aria-pressed={statut === s} className={`ob-onglet ${statut === s ? 'actif' : ''}`}
                    onClick={() => { setStatut(statut === s ? '' : s); setPage(1); }}>
              <strong className="fs-4 flex-shrink-0">{liste.filter((g) => g.status === s).length}</strong>
              <span className="small text-truncate">{GOAL_STATUS_LABELS[s]}</span>
            </button>
          </div>
        ))}
      </div>

      <div className="row g-2 mb-3">
        <div className="col-12 col-lg">
          <div className="input-group">
            <span className="input-group-text"><MdSearch /></span>
            <input type="search" className="form-control" aria-label="Rechercher" placeholder="Rechercher un objectif"
                   value={filtres.recherche} onChange={(e) => { setFiltres({ ...filtres, recherche: e.target.value }); setPage(1); }} />
          </div>
        </div>
        <div className="col-6 col-lg-2">
          <select className="form-select" aria-label="Durée" value={filtres.periode}
                  onChange={(e) => { setFiltres({ ...filtres, periode: e.target.value }); setPage(1); }}>
            <option value="">Toutes les durées</option>
            {Object.entries(GOAL_PERIOD_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="col-6 col-lg-2">
          <select className="form-select" aria-label="Trier" value={filtres.tri}
                  onChange={(e) => setFiltres({ ...filtres, tri: e.target.value })}>
            <option value="echeance">Par échéance</option>
            <option value="recent">Plus récents</option>
          </select>
        </div>
        <div className="col-12 col-lg-auto d-grid">
          <button type="button" className="eph-btn-secondary justify-content-center"
                  onClick={() => { setFiltres(FILTRES_VIDES); setStatut(''); setPage(1); }}>
            <MdRestartAlt /> Réinitialiser
          </button>
        </div>
      </div>

      {chargement ? (
        <div className="text-center py-5"><span className="spinner-border" /></div>
      ) : visibles.length === 0 ? (
        <div className="eph-card text-center py-5">
          <MdFlag size={44} style={{ color: 'var(--eph-or-doux)' }} />
          <p className="mt-2 mb-0">
            {liste.length ? 'Aucun objectif pour ces critères.' : 'Fixez votre premier objectif avec « Nouvel objectif ».'}
          </p>
        </div>
      ) : (
        <div className="row g-3">
          {visibles.map((g) => (
            <div className="col-12 col-xl-6" key={g.id}>
              <article className={`ob-carte ${g.status}`}>
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div className="min-w-0">
                    <h2 className="fs-5 fw-bold mb-1 text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>{g.title || 'Objectif sans titre'}</h2>
                    <div className="small" style={{ color: 'var(--eph-text-muted)' }}>
                      {GOAL_PERIOD_LABELS[g.period]}, du {afficher(g.start_date)} au {afficher(g.end_date)}
                    </div>
                  </div>
                  <span className="eph-badge-gold align-self-start text-nowrap flex-shrink-0">{GOAL_STATUS_LABELS[g.status]}</span>
                </div>
                <div className="ob-barre" role="progressbar" aria-valuenow={g.progress} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{ width: `${g.progress}%` }} />
                </div>
                <div className="ob-chiffres">
                  <div><strong className="d-block fs-4">{g.initial_count}</strong><small>Au départ</small></div>
                  <div><strong className="d-block fs-4">{g.current_count}</strong><small>{g.final_count === null ? "Aujourd'hui" : 'À la clôture'}</small></div>
                  <div><strong className="d-block fs-4">{g.target_count}</strong><small>Visées</small></div>
                </div>
                {g.notes && <p className="small mb-0 text-break">{g.notes}</p>}
                <div className="d-flex flex-wrap align-items-center gap-2 mt-auto">
                  {g.status === 'in_progress' && (
                    <>
                      <span className="small fw-semibold w-100 w-sm-auto me-sm-auto">{echeance(g)}</span>
                      <button type="button" className="eph-btn-primary py-1" disabled={envoi} onClick={() => verifier(g.id)}>
                        <MdFactCheck /> Vérifier
                      </button>
                      <button type="button" className="ob-action" onClick={() => ouvrir({ type: 'modifier', goal: g })}><MdEdit /> Modifier</button>
                      <button type="button" className="ob-action" onClick={() => ouvrir({ type: 'annuler', goal: g })}><MdBlock /> Annuler</button>
                    </>
                  )}
                  <button type="button" className="ob-action ms-auto" aria-label="Supprimer" onClick={() => ouvrir({ type: 'supprimer', goal: g })}>
                    <MdDelete />
                  </button>
                </div>
              </article>
            </div>
          ))}
        </div>
      )}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
        <button type="button" className="eph-btn-secondary" disabled={pageActuelle <= 1} onClick={() => setPage(pageActuelle - 1)}>
          <MdChevronLeft /> Précédent
        </button>
        <span className="small fw-semibold">Page {pageActuelle} / {lastPage}</span>
        <button type="button" className="eph-btn-secondary" disabled={pageActuelle >= lastPage} onClick={() => setPage(pageActuelle + 1)}>
          Suivant <MdChevronRight />
        </button>
      </div>

      {fenetre && createPortal(
        <div className="ob-fond" role="dialog" aria-modal="true">
          <div className="eph-card eph-card--gold-accent ob-fenetre">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="fs-5 fw-bold mb-0">
                {{ creer: 'Nouvel objectif', modifier: "Modifier l'objectif", annuler: "Annuler l'objectif", supprimer: "Supprimer l'objectif" }[fenetre.type]}
              </h2>
              <button type="button" className="ob-action" aria-label="Fermer" disabled={envoi} onClick={() => setFenetre(null)}><MdClose /></button>
            </div>
            {erreur && <div role="alert" className="alert alert-danger small">{erreur}</div>}

            {fenetre.type === 'annuler' || fenetre.type === 'supprimer' ? (
              <>
                <p>
                  {fenetre.type === 'annuler'
                    ? 'Un objectif annulé ne peut plus être modifié ni vérifié.'
                    : 'Cette suppression est définitive.'}
                </p>
                <button type="button" className="eph-btn-primary w-100" style={{ background: '#B91C1C' }} disabled={envoi}
                        onClick={() => confirmer(fenetre.type as 'annuler' | 'supprimer', fenetre.goal.id)}>
                  {fenetre.type === 'annuler' ? "Annuler l'objectif" : "Supprimer l'objectif"}
                </button>
              </>
            ) : (
              <form onSubmit={enregistrer}>
                {champ('title', 'Titre (facultatif)', 'text', { maxLength: 150, placeholder: 'Ex. Faire grandir mon troupeau' })}
                <div className="mb-3">
                  <label htmlFor="period" className="form-label small fw-bold">Durée</label>
                  <select id="period" name="period" className="form-select" value={form.period} onChange={changer}>
                    {Object.entries(GOAL_PERIOD_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                <div className="row g-2">
                  <div className="col-6">{champ('start_date', 'Début', 'date', { required: true })}</div>
                  <div className="col-6">{champ('end_date', 'Fin', 'date', { required: true, min: form.start_date, readOnly: form.period !== 'custom' })}</div>
                </div>
                {champ('target_count', 'Nombre total de brebis visé', 'number', { required: true, min: 1, step: 1 })}
                <div className="mb-3">
                  <label htmlFor="notes" className="form-label small fw-bold">Notes et sujets de prière</label>
                  <textarea id="notes" name="notes" rows={3} maxLength={2000} className="form-control" value={form.notes} onChange={changer} />
                </div>
                <button type="submit" className="eph-btn-primary w-100" disabled={envoi}>Enregistrer l'objectif</button>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}