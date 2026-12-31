import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdStar, MdStarBorder, MdSend, MdSearch, MdRestartAlt, MdPictureAsPdf,
  MdDelete, MdClose, MdChevronLeft, MdChevronRight, MdRateReview, MdWarningAmber,
} from 'react-icons/md';
import feedbackService from '../../Services/Feedback';
import {
  Feedback, FeedbackFilters, PaginatedFeedbacks, RATING_LABELS,
} from '../../Models/Feedback';
//@ts-ignore
import '../../App.css';

const FILTRES_VIDES: FeedbackFilters = { search: '', rating: undefined };
const PAR_PAGE = 6;
const TAILLE_VAGUE = 3;

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

export default function Feedback_Admin_Page() {
  // Formulaire : mon propre avis (réinitialisé après envoi, non pré-rempli au retour)
  const [note, setNote] = useState(0);
  const [survol, setSurvol] = useState(0);
  const [commentaire, setCommentaire] = useState('');
  const [envoi, setEnvoi] = useState(false);

  // Liste, filtres, pagination
  const [filtres, setFiltres] = useState<FeedbackFilters>(FILTRES_VIDES);
  const [page, setPage] = useState(1);
  const [resultat, setResultat] = useState<PaginatedFeedbacks | null>(null);
  const [chargement, setChargement] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Modale suppression & retours
  const [aSupprimer, setASupprimer] = useState<Feedback | null>(null);
  const [suppressionEnCours, setSuppressionEnCours] = useState(false);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);
  const [ouvertes, setOuvertes] = useState<number[]>([]);
  const requete = useRef(0);

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
  }, []);

  useEffect(() => {
    AOS.refreshHard();
  }, [chargement]);

  const filtresNettoyes = useCallback((): FeedbackFilters => {
    const clean: FeedbackFilters = { per_page: PAR_PAGE, page };
    if (filtres.search?.trim()) clean.search = filtres.search.trim();
    if (filtres.rating !== undefined) clean.rating = Number(filtres.rating);
    return clean;
  }, [filtres, page]);

  const charger = useCallback(async () => {
    const numero = ++requete.current;
    setChargement(true);
    try {
      const res = await feedbackService.getAll(filtresNettoyes());
      if (numero !== requete.current) return;
      if (page > res.last_page) {
        setPage(res.last_page);
        return;
      }
      setResultat(res);
    } catch (error) {
      if (numero === requete.current) {
        setMessage({ type: 'danger', text: texteErreur(error, 'Impossible de charger les avis.') });
      }
    } finally {
      if (numero === requete.current) setChargement(false);
    }
  }, [filtresNettoyes, page]);

  useEffect(() => {
    const attente = setTimeout(charger, 300);
    return () => clearTimeout(attente);
  }, [charger]);

  const envoyerAvis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note) {
      setMessage({ type: 'warning', text: 'Choisissez une note avant d’envoyer.' });
      return;
    }
    setEnvoi(true);
    setMessage(null);
    try {
      await feedbackService.save({ rating: note, comment: commentaire.trim() || null });
      setNote(0);
      setSurvol(0);
      setCommentaire('');
      setMessage({ type: 'success', text: 'Votre avis a bien été enregistré.' });
      setPage(1);
      await charger();
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Envoi impossible.') });
    } finally {
      setEnvoi(false);
    }
  };

  const exporterPdf = async () => {
    setExporting(true);
    setMessage(null);
    try {
      const params: FeedbackFilters = {};
      if (filtres.search?.trim()) params.search = filtres.search.trim();
      if (filtres.rating !== undefined) params.rating = Number(filtres.rating);
      await feedbackService.exportPdf(params);
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Export PDF impossible.') });
    } finally {
      setExporting(false);
    }
  };

  const confirmerSuppression = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aSupprimer) return;
    setSuppressionEnCours(true);
    setMessage(null);
    try {
      await feedbackService.remove(aSupprimer.id);
      setASupprimer(null);
      setMessage({ type: 'success', text: 'Avis supprimé.' });
      await charger();
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Suppression impossible.') });
    } finally {
      setSuppressionEnCours(false);
    }
  };

  const avis = resultat?.data ?? [];
  const total = resultat?.total ?? 0;
  const lastPage = Math.max(1, resultat?.last_page ?? 1);
  const moyenne = avis.length
    ? (avis.reduce((acc, item) => acc + item.rating, 0) / avis.length).toFixed(1)
    : '0.0';
  const avecCommentaire = avis.filter((item) => Boolean(item.comment?.trim())).length;

  const debutVague = Math.floor((page - 1) / TAILLE_VAGUE) * TAILLE_VAGUE + 1;
  const finVague = Math.min(lastPage, debutVague + TAILLE_VAGUE - 1);
  const pagesVague = Array.from({ length: finVague - debutVague + 1 }, (_, i) => debutVague + i);

  const affichee = survol || note;
  const filtreActif = Boolean(filtres.search?.trim() || filtres.rating !== undefined);

  return (
    <div className="fba-page" style={{ width: '100%', minWidth: 0, overflowX: 'clip' }}>
      <style>{`
        .fba-page, .fba-page * { box-sizing: border-box; }
        .fba-hero { display: flex; flex-direction: column; align-items: stretch; gap: 16px;
          padding: 20px 18px; color: var(--eph-surface); border-radius: var(--eph-radius-lg);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux); box-shadow: var(--eph-shadow-md); }
        @media (min-width: 768px) {
          .fba-hero { flex-direction: row; flex-wrap: wrap; justify-content: space-between; align-items: center; padding: 24px; }
        }
        .fba-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
        @media (min-width: 768px) { .fba-stats { display: flex; gap: 18px; } }
        .fba-stat { text-align: center; min-width: 72px; padding: 6px 8px; border-radius: var(--eph-radius-sm);
          background: rgba(255, 255, 255, 0.08); font-size: .82rem; }
        @media (min-width: 768px) { .fba-stat { background: transparent; padding: 0; } }
        .fba-stat strong { display: block; font-size: 1.45rem; line-height: 1.1; color: var(--eph-or-doux); }
        @media (min-width: 768px) { .fba-stat strong { font-size: 1.8rem; } }

        .fba-etoiles { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; }
        .fba-etoiles button { padding: 4px; background: none; border: 0; color: var(--eph-or-doux);
          cursor: pointer; line-height: 1; transition: transform .15s; }
        .fba-etoiles button:hover { transform: scale(1.15); }
        .fba-mention { display: inline-block; padding: 4px 14px; border-radius: 999px; font-weight: 700;
          font-size: .85rem; background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); max-width: 100%; }
        .fba-champ { background-color: var(--eph-surface-subtle); border: 1px solid var(--eph-border);
          border-radius: var(--eph-radius-sm); }
        .fba-champ:focus { border-color: var(--eph-violet-royal); box-shadow: 0 0 0 3px var(--eph-violet-royal-soft); }

        .fba-grille { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr); }
        @media (min-width: 640px) { .fba-grille { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

        .fba-carte { display: flex; flex-direction: column; min-width: 0; padding: 16px;
          background: var(--eph-surface); border: 1px solid var(--eph-border);
          border-left: 5px solid var(--eph-or-doux); border-radius: var(--eph-radius-lg); }
        .fba-texte { white-space: pre-line; }
        .fba-texte.replie { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
        .fba-voir { padding: 0; margin-bottom: 8px; border: 0; background: none; align-self: flex-start;
          color: var(--eph-violet-royal); font-weight: 600; font-size: .85rem; cursor: pointer; }
        .fba-action { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px;
          padding: 0; border: 0; flex-shrink: 0; border-radius: var(--eph-radius-sm);
          background: #FEF2F2; color: #B91C1C; cursor: pointer; }

        .fba-pagination { display: flex; flex-wrap: wrap; justify-content: center; align-items: center;
          gap: 10px; margin-top: 16px; }
        @media (min-width: 576px) { .fba-pagination { justify-content: space-between; } }
        .fba-vague { display: inline-flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px; }
        .fba-page-btn { min-width: 36px; height: 36px; padding: 0 9px; border-radius: var(--eph-radius-sm);
          border: 1px solid var(--eph-border); background: var(--eph-surface); color: var(--eph-bleu-nuit);
          font-weight: 700; cursor: pointer; }
        .fba-page-btn.actif { background: var(--eph-bleu-nuit); border-color: var(--eph-or-doux); color: var(--eph-surface); }

        .fba-fond { position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto;
          background: rgba(23, 37, 84, .65); backdrop-filter: blur(4px); }
        @media (min-width: 576px) { .fba-fond { padding: 16px; } }
        .fba-modal { max-height: calc(100dvh - 24px); overflow-y: auto; }
        @media (prefers-reduced-motion: reduce) {
          .fba-page [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important; }
        }
      `}</style>

      <div className="fba-hero mb-3" data-aos="fade-down">
        <div style={{ minWidth: 0 }}>
          <h1 className="fs-3 fw-bold mb-1"><MdRateReview className="me-2" />Avis &amp; retours</h1>
          <p className="mb-0 small">Partagez votre avis, consultez ceux des bergers et exportez en PDF.</p>
        </div>
        <div className="fba-stats">
          <div className="fba-stat"><strong>{total}</strong>Avis</div>
          <div className="fba-stat"><strong>{moyenne}</strong>Moy. page</div>
          <div className="fba-stat"><strong>{avecCommentaire}</strong>Commentés</div>
        </div>
      </div>

      {message && <div role="alert" className={`alert alert-${message.type} text-break`}>{message.text}</div>}

      <div className="row g-3">
        {/* Laisser son feedback (admin) */}
        <div className="col-12 col-xl-4" style={{ minWidth: 0 }} data-aos="fade-right">
          <form className="eph-card eph-card--gold-accent" onSubmit={envoyerAvis}>
            <h2 className="fs-5 fw-bold mb-3" style={{ color: 'var(--eph-bleu-nuit)' }}>Laisser mon avis</h2>

            <div className="text-center mb-3">
              <div className="fba-etoiles mb-2" onMouseLeave={() => setSurvol(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={note === n}
                    aria-label={`${n} sur 5 : ${RATING_LABELS[n]}`}
                    onMouseEnter={() => setSurvol(n)}
                    onClick={() => { setNote(n); setMessage(null); }}
                  >
                    {n <= affichee ? <MdStar size={36} /> : <MdStarBorder size={36} />}
                  </button>
                ))}
              </div>
              <span className="fba-mention text-break">{RATING_LABELS[affichee] ?? 'Touchez une étoile'}</span>
            </div>

            <label htmlFor="admin-commentaire" className="form-label small fw-bold">
              Commentaire (facultatif)
            </label>
            <textarea
              id="admin-commentaire"
              className="form-control fba-champ"
              rows={4}
              maxLength={1000}
              placeholder="Votre retour sur l’application..."
              value={commentaire}
              onChange={(e) => setCommentaire(e.target.value)}
            />
            <div className="small text-end mt-1 mb-3" style={{ color: 'var(--eph-text-muted)' }}>
              {commentaire.length} / 1000
            </div>

            <button type="submit" className="eph-btn-primary w-100 justify-content-center" disabled={envoi}>
              {envoi ? <span className="spinner-border spinner-border-sm" /> : <><MdSend /> Envoyer mon avis</>}
            </button>
          </form>
        </div>

        {/* Liste de tous les avis + filtres + export PDF */}
        <div className="col-12 col-xl-8" style={{ minWidth: 0 }} data-aos="fade-left">
          <div className="eph-card mb-3">
            <div className="row g-2 align-items-center">
              <div className="col-12 col-md-6">
                <div className="input-group">
                  <span className="input-group-text"><MdSearch /></span>
                  <input
                    type="search"
                    className="form-control fba-champ"
                    aria-label="Rechercher un avis"
                    placeholder="Nom, prénom ou commentaire"
                    value={filtres.search ?? ''}
                    onChange={(e) => { setFiltres((prev) => ({ ...prev, search: e.target.value })); setPage(1); }}
                  />
                </div>
              </div>
              <div className="col-12 col-sm-6 col-md-3">
                <select
                  className="form-select fba-champ"
                  aria-label="Filtrer par note"
                  value={filtres.rating ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFiltres((prev) => ({ ...prev, rating: val === '' ? undefined : Number(val) }));
                    setPage(1);
                  }}
                >
                  <option value="">Toutes les notes</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} étoile{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-sm-6 col-md-3 d-flex gap-2 justify-content-end">
                <button
                  type="button"
                  className="eph-btn-secondary flex-grow-1 flex-sm-grow-0 justify-content-center"
                  disabled={!filtreActif || chargement}
                  aria-label="Réinitialiser les filtres"
                  onClick={() => { setFiltres(FILTRES_VIDES); setPage(1); }}
                >
                  <MdRestartAlt />
                </button>
                <button
                  type="button"
                  className="eph-btn-secondary flex-grow-1 flex-sm-grow-0 justify-content-center"
                  disabled={exporting || chargement}
                  onClick={exporterPdf}
                >
                  {exporting ? <span className="spinner-border spinner-border-sm" /> : <MdPictureAsPdf />}
                  <span>PDF</span>
                </button>
              </div>
            </div>
          </div>

          {chargement ? (
            <div className="text-center py-5"><span className="spinner-border" /></div>
          ) : avis.length === 0 ? (
            <div className="eph-card text-center py-5">
              <MdRateReview size={44} style={{ color: 'var(--eph-or-doux)' }} />
              <p className="mt-2 mb-0">Aucun avis pour ces critères.</p>
            </div>
          ) : (
            <div className="fba-grille">
              {avis.map((item) => {
                const nomComplet = item.utilisateur
                  ? `${item.utilisateur.prenom} ${item.utilisateur.nom}`
                  : 'Utilisateur';
                const estOuvert = ouvertes.includes(item.id);
                const texte = item.comment?.trim() || 'Aucun commentaire.';

                return (
                  <article key={item.id} className="fba-carte">
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                      <div style={{ minWidth: 0 }}>
                        <h3 className="fs-6 fw-bold mb-0 text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>
                          {nomComplet}
                        </h3>
                        <span className="small" style={{ color: 'var(--eph-text-muted)' }}>
                          {new Date(item.updated_at).toLocaleString('fr-FR', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>
                      <span className="eph-badge-gold flex-shrink-0">
                        {item.rating} / 5 · {RATING_LABELS[item.rating] ?? ''}
                      </span>
                    </div>

                    <p className={`fba-texte small mb-2 text-break ${estOuvert ? '' : 'replie'}`}>
                      {texte}
                    </p>
                    {texte.length > 130 && (
                      <button
                        type="button"
                        className="fba-voir"
                        aria-expanded={estOuvert}
                        onClick={() =>
                          setOuvertes((prev) =>
                            prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
                          )
                        }
                      >
                        {estOuvert ? 'Voir moins' : 'Voir plus'}
                      </button>
                    )}

                    <div className="d-flex justify-content-end mt-auto pt-2" style={{ borderTop: '1px solid var(--eph-border)' }}>
                      <button
                        type="button"
                        className="fba-action"
                        title="Supprimer l’avis"
                        aria-label="Supprimer l’avis"
                        onClick={() => setASupprimer(item)}
                      >
                        <MdDelete size={18} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="fba-pagination">
            <button
              type="button"
              className="eph-btn-secondary"
              disabled={page <= 1 || chargement}
              onClick={() => setPage(page - 1)}
            >
              <MdChevronLeft /> Précédent
            </button>

            <div className="fba-vague" aria-label="Pagination par vague de 3">
              {debutVague > 1 && (
                <button
                  type="button"
                  className="fba-page-btn"
                  disabled={chargement}
                  title="Vague précédente"
                  onClick={() => setPage(debutVague - 1)}
                >
                  …
                </button>
              )}
              {pagesVague.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={chargement}
                  aria-current={p === page ? 'page' : undefined}
                  className={`fba-page-btn ${p === page ? 'actif' : ''}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
              {finVague < lastPage && (
                <button
                  type="button"
                  className="fba-page-btn"
                  disabled={chargement}
                  title="Vague suivante"
                  onClick={() => setPage(finVague + 1)}
                >
                  …
                </button>
              )}
              <span className="small fw-semibold ms-1">/ {lastPage}</span>
            </div>

            <button
              type="button"
              className="eph-btn-secondary"
              disabled={page >= lastPage || chargement}
              onClick={() => setPage(page + 1)}
            >
              Suivant <MdChevronRight />
            </button>
          </div>
        </div>
      </div>

      {aSupprimer && createPortal(
        <div className="fba-fond" role="dialog" aria-modal="true">
          <form className="eph-card eph-card--gold-accent fba-modal m-auto w-100" style={{ maxWidth: 440 }} onSubmit={confirmerSuppression}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="fs-5 fw-bold mb-0" style={{ color: 'var(--eph-bleu-nuit)' }}>Supprimer l’avis</h2>
              <button
                type="button"
                className="fba-action"
                style={{ background: 'var(--eph-violet-royal-soft)', color: 'var(--eph-violet-royal)' }}
                aria-label="Fermer"
                disabled={suppressionEnCours}
                onClick={() => setASupprimer(null)}
              >
                <MdClose size={18} />
              </button>
            </div>
            <div className="text-center">
              <MdWarningAmber size={48} style={{ color: 'var(--eph-or-doux)' }} />
              <p className="mt-2 mb-0 text-break">
                Supprimer l’avis de{' '}
                <strong>
                  {aSupprimer.utilisateur
                    ? `${aSupprimer.utilisateur.prenom} ${aSupprimer.utilisateur.nom}`
                    : 'cet utilisateur'}
                </strong>{' '}
                ({aSupprimer.rating}/5) ?
              </p>
            </div>
            <div className="d-flex flex-column-reverse flex-sm-row justify-content-end gap-2 mt-4">
              <button
                type="button"
                className="eph-btn-secondary"
                disabled={suppressionEnCours}
                onClick={() => setASupprimer(null)}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="eph-btn-primary justify-content-center"
                disabled={suppressionEnCours}
                style={{ background: '#B91C1C' }}
              >
                {suppressionEnCours ? <span className="spinner-border spinner-border-sm" /> : 'Supprimer'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}