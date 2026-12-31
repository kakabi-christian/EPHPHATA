import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdEmojiEvents, MdSearch, MdRestartAlt, MdChevronLeft, MdChevronRight, MdCelebration,
  MdVolunteerActivism, MdSend, MdClose, MdCheck,
} from 'react-icons/md';
import { rankingService } from '../../Services/Ranking';
import type { Ranking, RankingFilters, RankingPage, RankingPeriode } from '../../Models/Ranking';
//@ts-ignore
import '../../App.css';

type Fenetre = { type: 'feliciter' | 'encourager'; ligne: Ranking } | { type: 'tous' } | null;

const aujourdhui = () => new Date().toLocaleDateString('fr-CA');
const FILTRES: RankingFilters = {
  periode: 'semaine', date: aujourdhui(), search: '', presence: undefined,
  min_presents: undefined, min_brebis: undefined, tri: 'position', direction: 'asc', per_page: 10, page: 1,
};
const TRIS = [
  ['position|asc', 'Classement (1, 2, 3…)'],
  ['presents_count|asc', 'Moins de présences'],
  ['present_brebis|desc', 'Plus de brebis venues'],
  ['total_brebis|desc', 'Plus de brebis'],
  ['new_brebis|desc', 'Plus de nouvelles brebis'],
  ['absents_count|desc', 'Plus d’absences'],
  ['attendance_rate|desc', 'Meilleur taux'],
];
const MEDAILLES = ['🥇', '🥈', '🥉'];

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

export default function Ranking_Berger_Admin_Page() {
  const [filtres, setFiltres] = useState<RankingFilters>(FILTRES);
  const [resultat, setResultat] = useState<RankingPage | null>(null);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);
  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const requete = useRef(0);

  useEffect(() => { AOS.init({ duration: 700, once: true }); }, []);
  useEffect(() => { AOS.refreshHard(); }, [resultat, chargement]);

  const charger = useCallback(async () => {
    const numero = ++requete.current;
    setChargement(true);
    try {
      const res = await rankingService.getAll(filtres);
      if (numero === requete.current) setResultat(res);
    } catch (error) {
      if (numero === requete.current) {
        setResultat(null);
        setMessage({ type: 'danger', text: texteErreur(error, 'Impossible de charger le classement.') });
      }
    } finally {
      if (numero === requete.current) setChargement(false);
    }
  }, [filtres]);

  useEffect(() => {
    const attente = setTimeout(charger, 350);
    return () => clearTimeout(attente);
  }, [charger]);

  // Tout changement de filtre revient à la page 1
  const changer = (valeurs: Partial<RankingFilters>) => setFiltres((f) => ({ ...f, page: 1, ...valeurs }));
  const nombre = (v: string) => (v === '' ? undefined : Math.max(0, Number(v)));

  const ouvrir = (f: Fenetre) => { setTexte(''); setMessage(null); setFenetre(f); };

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fenetre) return;
    setEnvoi(true);
    try {
      const res = fenetre.type === 'tous'
        ? await rankingService.notifyAll(filtres.periode!, filtres.date)
        : await rankingService[fenetre.type](fenetre.ligne.id, texte.trim() || undefined);
      setMessage({ type: 'success', text: res.message });
      await charger();
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Envoi impossible.') });
    } finally {
      setEnvoi(false);
      setFenetre(null);
    }
  };

  const lignes = resultat?.data ?? [];
  const page = resultat?.current_page ?? 1;
  const lastPage = resultat?.last_page ?? 1;

  return (
    <div style={{ width: '100%', minWidth: 0 }}>
      <style>{`
        .rk-hero { padding: 20px; color: var(--eph-surface); border-radius: var(--eph-radius-lg);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux); }
        @media (min-width: 768px) { .rk-hero { padding: 28px; } }
        .rk-or { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 18px; border: 0;
          border-radius: var(--eph-radius-md); background: var(--eph-or-doux); color: var(--eph-bleu-nuit); font-weight: 700;
          width: 100%; cursor: pointer; }
        @media (min-width: 576px) { .rk-or { width: auto; } }

        .rk-ligne { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; padding: 14px; margin-bottom: 12px;
          background: var(--eph-surface); border: 1px solid var(--eph-border); border-radius: var(--eph-radius-lg);
          transition: box-shadow .2s, border-color .2s; }
        @media (min-width: 768px) { .rk-ligne { gap: 16px; padding: 16px; } }
        .rk-ligne:hover { box-shadow: var(--eph-shadow-md); border-color: var(--eph-or-doux); }
        .rk-ligne.podium { border-left: 5px solid var(--eph-or-doux); }
        .rk-rang { width: 48px; height: 48px; flex-shrink: 0; display: grid; place-items: center; font-size: 1.25rem;
          font-weight: 800; border-radius: 50%; background: var(--eph-bleu-nuit); color: var(--eph-or-doux); }
        @media (min-width: 768px) { .rk-rang { width: 56px; height: 56px; font-size: 1.4rem; } }

        .rk-identite { flex: 1 1 200px; min-width: 0; }
        .rk-stats { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; width: 100%; }
        @media (min-width: 1200px) { .rk-stats { display: flex; width: auto; gap: 12px; } }
        .rk-chiffre { min-width: 0; text-align: center; background: var(--eph-surface-subtle); padding: 6px 4px; border-radius: 8px; }
        @media (min-width: 1200px) { .rk-chiffre { min-width: 70px; background: transparent; padding: 0; } }
        .rk-chiffre strong { display: block; font-size: 1.15rem; color: var(--eph-bleu-nuit); line-height: 1.15; }
        @media (min-width: 1200px) { .rk-chiffre strong { font-size: 1.4rem; } }
        .rk-chiffre small { color: var(--eph-text-muted); font-size: 0.72rem; }

        .rk-actions { display: flex; gap: 8px; width: 100%; }
        .rk-actions > button { flex: 1 1 0; justify-content: center; }
        @media (min-width: 1200px) { .rk-actions { width: auto; margin-left: auto; } .rk-actions > button { flex: 0 0 auto; } }

        .rk-barre { height: 7px; margin-top: 6px; border-radius: 99px; overflow: hidden; background: var(--eph-surface-subtle); }
        .rk-barre span { display: block; height: 100%;
          background: linear-gradient(90deg, var(--eph-violet-royal), var(--eph-or-doux)); }
        .rk-fond { position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto;
          background: rgba(23, 37, 84, .65); backdrop-filter: blur(4px); }
        @media (min-width: 576px) { .rk-fond { padding: 16px; } }
        .rk-modal { max-height: calc(100dvh - 24px); overflow-y: auto; }
      `}</style>

      <div className="rk-hero mb-3 d-flex flex-column flex-sm-row flex-wrap justify-content-between align-items-sm-center gap-3" data-aos="fade-down">
        <div style={{ minWidth: 0 }}>
          <h1 className="fs-3 fw-bold mb-1"><MdEmojiEvents className="me-2" />Classement des bergers</h1>
          <p className="mb-0 small">Selon le nombre de présences de leurs brebis.</p>
        </div>
        <button type="button" className="rk-or" onClick={() => ouvrir({ type: 'tous' })}>
          <MdSend /> Notifier tous les bergers
        </button>
      </div>

      {message && <div role="alert" className={`alert alert-${message.type}`}>{message.text}</div>}

      <div className="eph-card mb-3">
        <div className="row g-2">
          <div className="col-6 col-md-3">
            <select className="form-select" aria-label="Période" value={filtres.periode}
                    onChange={(e) => changer({ periode: e.target.value as RankingPeriode })}>
              <option value="jour">Jour</option>
              <option value="semaine">Semaine</option>
              <option value="mois">Mois</option>
              <option value="annee">Année</option>
              <option value="tout">Depuis le début</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <input type="date" className="form-control" aria-label="Date" value={filtres.date}
                   disabled={filtres.periode === 'tout'}
                   onChange={(e) => e.target.value && changer({ date: e.target.value })} />
          </div>
          <div className="col-12 col-md-6">
            <div className="input-group">
              <span className="input-group-text"><MdSearch /></span>
              <input type="search" className="form-control" aria-label="Rechercher un berger" maxLength={100}
                     placeholder="Nom, prénom ou numéro" value={filtres.search}
                     onChange={(e) => changer({ search: e.target.value })} />
            </div>
          </div>
          <div className="col-6 col-md-3">
            <select className="form-select" aria-label="Présence" value={filtres.presence ?? ''}
                    onChange={(e) => changer({ presence: (e.target.value || undefined) as RankingFilters['presence'] })}>
              <option value="">Tous les bergers</option>
              <option value="avec">Avec des présents</option>
              <option value="sans">Sans présent</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <input type="number" min={0} className="form-control" aria-label="Minimum de présences"
                   placeholder="Min. présences" value={filtres.min_presents ?? ''}
                   onChange={(e) => changer({ min_presents: nombre(e.target.value) })} />
          </div>
          <div className="col-6 col-md-2">
            <input type="number" min={0} className="form-control" aria-label="Minimum de brebis"
                   placeholder="Min. brebis" value={filtres.min_brebis ?? ''}
                   onChange={(e) => changer({ min_brebis: nombre(e.target.value) })} />
          </div>
          <div className="col-6 col-md-3">
            <select className="form-select" aria-label="Trier par" value={`${filtres.tri}|${filtres.direction}`}
                    onChange={(e) => {
                      const [tri, direction] = e.target.value.split('|');
                      changer({ tri, direction } as Partial<RankingFilters>);
                    }}>
              {TRIS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </div>
          <div className="col-12 col-sm-6 col-md-2">
            <select className="form-select" aria-label="Lignes par page" value={filtres.per_page}
                    onChange={(e) => changer({ per_page: Number(e.target.value) })}>
              {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n} par page</option>)}
            </select>
          </div>
          <div className="col-12 d-flex justify-content-sm-end">
            <button type="button" className="eph-btn-secondary w-100 w-sm-auto justify-content-center" onClick={() => setFiltres(FILTRES)}>
              <MdRestartAlt /> Réinitialiser
            </button>
          </div>
        </div>
      </div>

      <p className="small fw-semibold" style={{ color: 'var(--eph-text-muted)' }}>{resultat?.total ?? 0} berger(s)</p>

      {chargement ? (
        <div className="text-center py-5"><span className="spinner-border" style={{ color: 'var(--eph-violet-royal)' }} /></div>
      ) : lignes.length === 0 ? (
        <div className="eph-card text-center py-5">Aucun berger pour ces critères.</div>
      ) : (
        lignes.map((l, i) => {
          const podium = l.presents_count > 0 && (l.position ?? 99) <= 3;
          return (
            <article key={l.id} className={`rk-ligne ${podium ? 'podium' : ''}`} data-aos="fade-up" data-aos-delay={(i % 5) * 60}>
              <div className="rk-rang">{podium ? MEDAILLES[l.position! - 1] : l.position}</div>
              <div className="rk-identite">
                <strong className="text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>{l.berger.prenom} {l.berger.nom}</strong>
                {podium && (
                  <span className="badge ms-2" style={{ background: 'var(--eph-or-doux)', color: 'var(--eph-bleu-nuit)' }}>
                    {MEDAILLES[l.position! - 1]} {l.position === 1 ? '1er' : `${l.position}e`}
                  </span>
                )}
                <div className="small text-break" style={{ color: 'var(--eph-text-muted)' }}>{l.berger.numero}</div>
                <div className="rk-barre"><span style={{ width: `${l.attendance_rate}%` }} /></div>
                <small>{l.attendance_rate} % de présence</small>
              </div>
              <div className="rk-stats">
                {([
                  ['Présences', l.presents_count], ['Brebis', l.total_brebis], ['Venues', l.present_brebis],
                  ['Nouvelles', l.new_brebis], ['Absences', l.absents_count],
                ] as const).map(([nom, valeur]) => (
                  <div key={nom} className="rk-chiffre"><strong>{valeur}</strong><small>{nom}</small></div>
                ))}
              </div>
              <div className="rk-actions">
                <button type="button" className="eph-btn-primary" disabled={l.felicite}
                        onClick={() => ouvrir({ type: 'feliciter', ligne: l })}>
                  {l.felicite ? <><MdCheck /> Félicité</> : <><MdCelebration /> Féliciter</>}
                </button>
                <button type="button" className="eph-btn-secondary" disabled={l.encourage}
                        onClick={() => ouvrir({ type: 'encourager', ligne: l })}>
                  {l.encourage ? <><MdCheck /> Encouragé</> : <><MdVolunteerActivism /> Encourager</>}
                </button>
              </div>
            </article>
          );
        })
      )}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
        <button type="button" className="eph-btn-secondary" disabled={page <= 1 || chargement}
                onClick={() => changer({ page: page - 1 })}><MdChevronLeft /> Précédent</button>
        <span className="small fw-semibold">Page {page} / {lastPage}</span>
        <button type="button" className="eph-btn-secondary" disabled={page >= lastPage || chargement}
                onClick={() => changer({ page: page + 1 })}>Suivant <MdChevronRight /></button>
      </div>

      {fenetre && createPortal(
        <div className="rk-fond" role="dialog" aria-modal="true">
          <form className="eph-card eph-card--gold-accent rk-modal m-auto w-100" style={{ maxWidth: 460 }} onSubmit={envoyer}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="fs-5 fw-bold mb-0" style={{ color: 'var(--eph-bleu-nuit)' }}>
                {fenetre.type === 'tous' ? 'Notifier tous les bergers'
                  : `${fenetre.type === 'feliciter' ? 'Féliciter' : 'Encourager'} ${fenetre.ligne.berger.prenom}`}
              </h2>
              <button type="button" className="eph-btn-secondary" aria-label="Fermer" disabled={envoi}
                      onClick={() => setFenetre(null)}><MdClose /></button>
            </div>
            {fenetre.type === 'tous' ? (
              <p>Les bergers à la moyenne ou au-dessus seront félicités, les autres encouragés, pour la période choisie.</p>
            ) : (
              <textarea className="form-control" rows={4} maxLength={1000} aria-label="Message"
                        placeholder="Votre message (vide : message automatique)"
                        value={texte} onChange={(e) => setTexte(e.target.value)} />
            )}
            <div className="d-flex justify-content-end mt-3">
              <button type="submit" className="eph-btn-primary w-100 w-sm-auto justify-content-center" disabled={envoi}>
                {envoi ? <span className="spinner-border spinner-border-sm" /> : <><MdSend /> Envoyer</>}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}