import React, { useEffect, useState } from 'react';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdStar, MdStarBorder, MdSend, MdFavorite,
  MdSentimentVeryDissatisfied, MdSentimentDissatisfied, MdSentimentNeutral,
  MdSentimentSatisfied, MdSentimentVerySatisfied,
} from 'react-icons/md';
import feedbackService from '../../Services/Feedback';
import { RATING_LABELS } from '../../Models/Feedback';
//@ts-ignore
import '../../App.css';

const VISAGES = [
  MdSentimentVeryDissatisfied, MdSentimentDissatisfied, MdSentimentNeutral,
  MdSentimentSatisfied, MdSentimentVerySatisfied,
];

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

export default function FeedbackBergerPage() {
  const [note, setNote] = useState(0);
  const [survol, setSurvol] = useState(0);
  const [commentaire, setCommentaire] = useState('');
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
  }, []);

  useEffect(() => {
    AOS.refreshHard();
  }, [chargement]);

  /* Reprend l'avis déjà donné, s'il existe */
  useEffect(() => {
    feedbackService.getMine()
      .then((mien) => {
        setNote(mien?.rating ?? 0);
        setCommentaire(mien?.comment ?? '');
      })
      .catch((error) => setMessage({ type: 'danger', text: texteErreur(error, 'Impossible de charger votre avis.') }))
      .finally(() => setChargement(false));
  }, []);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note) {
      setMessage({ type: 'warning', text: 'Choisissez une note avant d’envoyer.' });
      return;
    }
    setEnvoi(true);
    setMessage(null);
    try {
      await feedbackService.save({ rating: note, comment: commentaire.trim() || null });
      setMessage({ type: 'success', text: 'Merci pour votre avis, que Dieu vous bénisse !' });
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Envoi impossible.') });
    } finally {
      setEnvoi(false);
    }
  };

  const affichee = survol || note;
  const Visage = affichee ? VISAGES[affichee - 1] : MdFavorite;

  return (
    <div className="fb-page">
      <style>{`
        .fb-page { width: 100%; }
        .fb-hero {
          padding: 36px 28px 76px;
          text-align: center;
          color: var(--eph-surface);
          background: linear-gradient(135deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux);
          border-radius: var(--eph-radius-lg);
          box-shadow: var(--eph-shadow-md);
        }
        .fb-carte {
          position: relative;
          margin: -46px 0 0;
          padding: 66px 28px 28px;
          background: var(--eph-surface);
          border: 1px solid var(--eph-border);
          border-radius: var(--eph-radius-lg);
          box-shadow: var(--eph-shadow-md);
        }
        .fb-medaillon {
          position: absolute;
          top: -46px;
          left: calc(50% - 46px);
          width: 92px;
          height: 92px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: var(--eph-bleu-nuit);
          border: 4px solid var(--eph-or-doux);
          color: var(--eph-or-doux);
          box-shadow: var(--eph-shadow-md);
        }
        .fb-etoiles { display: flex; justify-content: center; gap: 6px; flex-wrap: wrap; }
        .fb-etoiles button {
          padding: 6px;
          background: none;
          border: 0;
          color: var(--eph-or-doux);
          line-height: 1;
          cursor: pointer;
          transition: transform .15s ease, filter .15s ease;
        }
        .fb-etoiles button:hover { transform: scale(1.18); filter: drop-shadow(0 4px 10px rgba(212, 168, 83, 0.35)); }
        .fb-etoiles button:focus-visible { outline: 3px solid var(--eph-violet-royal); border-radius: 50%; }
        .fb-mention {
          display: inline-block;
          padding: 5px 18px;
          border-radius: 999px;
          font-weight: 700;
          font-size: .92rem;
          background: var(--eph-violet-royal-soft);
          color: var(--eph-violet-royal);
        }
        .fb-zone {
          background: var(--eph-surface-subtle);
          border: 1px solid var(--eph-border);
          border-radius: var(--eph-radius-sm);
          resize: vertical;
        }
        .fb-zone:focus {
          background: var(--eph-surface);
          border-color: var(--eph-violet-royal);
          box-shadow: 0 0 0 3px var(--eph-violet-royal-soft);
        }
        @media (max-width: 576px) {
          .fb-hero { padding: 28px 18px 68px; }
          .fb-carte { padding: 62px 18px 20px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .fb-etoiles button { transition: none; }
          .fb-page [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important; }
        }
      `}</style>

      <div className="fb-hero" data-aos="fade-down">
        <h1 className="fs-2 fw-bold mb-2">Comment trouvez-vous l’application ?</h1>
        <p className="mb-0" style={{ opacity: 0.92 }}>
          Votre avis nous aide à mieux servir les bergers de notre église.
        </p>
      </div>

      {chargement ? (
        <div className="text-center py-5"><span className="spinner-border" /></div>
      ) : (
        <div data-aos="fade-up">
          <form className="fb-carte" onSubmit={envoyer}>
            <div className="fb-medaillon"><Visage size={52} /></div>

            <div className="text-center mb-4">
              <div className="fb-etoiles mb-2" onMouseLeave={() => setSurvol(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} data-aos="zoom-in" data-aos-delay={n * 100}>
                    <button
                      type="button"
                      aria-pressed={note === n}
                      aria-label={`${n} sur 5 : ${RATING_LABELS[n]}`}
                      onMouseEnter={() => setSurvol(n)}
                      onClick={() => { setNote(n); setMessage(null); }}
                    >
                      {n <= affichee ? <MdStar size={48} /> : <MdStarBorder size={48} />}
                    </button>
                  </span>
                ))}
              </div>
              <span className="fb-mention">{RATING_LABELS[affichee] ?? 'Touchez une étoile'}</span>
            </div>

            <label htmlFor="commentaire" className="form-label fw-bold" style={{ color: 'var(--eph-bleu-nuit)' }}>
              Un mot à nous dire ? (facultatif)
            </label>
            <textarea
              id="commentaire"
              className="form-control fb-zone"
              rows={5}
              maxLength={1000}
              placeholder="Ce qui vous aide, ce qui vous gêne, ce que vous aimeriez voir"
              value={commentaire}
              onChange={(e) => setCommentaire(e.target.value)}
            />
            <div className="small text-end mt-1 mb-3" style={{ color: 'var(--eph-text-muted)' }}>
              {commentaire.length} / 1000
            </div>

            {message && (
              <div role="alert" className={`alert alert-${message.type} text-center`}>
                {message.text}
              </div>
            )}

            <button type="submit" className="eph-btn-primary w-100 justify-content-center py-2" disabled={envoi}>
              {envoi ? <span className="spinner-border spinner-border-sm" /> : <><MdSend /> Envoyer</>}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}