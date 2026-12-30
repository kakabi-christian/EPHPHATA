import React, { useEffect, useState } from 'react';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdNotificationsActive, MdSettings, MdCampaign, MdChurch, MdHowToReg, MdFlag,
  MdGroups, MdVolunteerActivism, MdEvent, MdSearch, MdChevronLeft, MdChevronRight,
} from 'react-icons/md';
import notificationService from '../../Services/Notification';
import { Notification, NotificationType, NOTIFICATION_TYPE_LABELS } from '../../Models/Notification';
//@ts-ignore
import '../../App.css';

const ICONES: Record<NotificationType, typeof MdSettings> = {
  system: MdSettings,
  announcement: MdCampaign,
  sunday_service: MdChurch,
  availability: MdHowToReg,
  goal: MdFlag,
  sheep: MdGroups,
  prayer: MdVolunteerActivism,
  event: MdEvent,
};

const jourDe = (valeur: string) => {
  const date = new Date(valeur);
  const hier = new Date();
  hier.setDate(hier.getDate() - 1);

  if (date.toDateString() === new Date().toDateString()) return "Aujourd'hui";
  if (date.toDateString() === hier.toDateString()) return 'Hier';

  return date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export default function NotificationBergerPage() {
  const [liste, setListe] = useState<Notification[]>([]);
  const [type, setType] = useState<'' | NotificationType>('');
  const [recherche, setRecherche] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
  }, []);

  useEffect(() => {
    AOS.refreshHard();
  }, [chargement]);

  useEffect(() => {
    let annule = false;

    const attente = setTimeout(async () => {
      setChargement(true);
      setErreur('');

      try {
        const res = await notificationService.getAll({
          box: 'inbox',
          page,
          per_page: 10,
          type: type || undefined,
          search: recherche.trim() || undefined,
        });

        if (annule) return;

        setListe(res.data);
        setLastPage(res.last_page);

        const nouveaux = res.data.filter((n) => !n.is_read);

        if (nouveaux.length) {
          Promise.all(nouveaux.map((n) => notificationService.markAsRead(n.id)))
            .then(() => window.dispatchEvent(new Event('notifications:read')))
            .catch(() => {});
        }
      } catch {
        if (!annule) {
          setErreur('Impossible de charger les notifications. Rechargez la page.');
        }
      } finally {
        if (!annule) setChargement(false);
      }
    }, 300);

    return () => {
      annule = true;
      clearTimeout(attente);
    };
  }, [page, type, recherche]);

  return (
    <div className="nb-page">
      <style>{`
        .nb-page {
          width: 100%;
          max-width: 100%;
          margin: 0;
          padding: 0;
        }

        .nb-hero {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 14px;
          padding: 18px;
          color: var(--eph-surface);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux);
          border-radius: var(--eph-radius-lg);
        }

        .nb-cloche {
          width: 52px;
          height: 52px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 50%;
          border: 3px solid var(--eph-or-doux);
          color: var(--eph-or-doux);
        }

        .nb-carte {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 14px;
          margin-bottom: 8px;
          background: var(--eph-surface);
          border: 1px solid var(--eph-border);
          border-left: 4px solid var(--eph-border);
          border-radius: var(--eph-radius-lg);
          width: 100%;
          min-width: 0;
        }

        .nb-carte.nouveau {
          border-left-color: var(--eph-or-doux);
          box-shadow: var(--eph-shadow-md);
        }

        .nb-icone {
          width: 40px;
          height: 40px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: var(--eph-violet-royal-soft);
          color: var(--eph-violet-royal);
        }

        .nb-texte {
          white-space: pre-line;
          overflow-wrap: anywhere;
        }

        @media (max-width: 576px) {
          .nb-hero {
            padding: 14px;
          }

          .nb-cloche {
            width: 44px;
            height: 44px;
          }

          .nb-carte {
            padding: 12px;
            gap: 10px;
          }

          .nb-icone {
            width: 36px;
            height: 36px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .nb-page [data-aos] {
            opacity: 1 !important;
            transform: none !important;
            transition: none !important;
          }
        }
      `}</style>

      {/* En-tête */}
      <div className="nb-hero mb-3" data-aos="fade-down">
        <div className="nb-cloche">
          <MdNotificationsActive size={26} />
        </div>

        <div className="min-w-0 flex-grow-1">
          <h1 className="fs-3 fw-bold mb-1">Mes notifications</h1>
          <p className="mb-0 small">Les annonces et les rappels de votre église.</p>
        </div>
      </div>

      {/* Recherche et filtres */}
      <div className="row g-2 mb-3" data-aos="fade-up">
        <div className="col-12 col-md-8">
          <div className="input-group">
            <span className="input-group-text">
              <MdSearch />
            </span>

            <input
              type="search"
              className="form-control"
              aria-label="Rechercher"
              placeholder="Rechercher un message"
              value={recherche}
              onChange={(e) => {
                setRecherche(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="col-12 col-md-4">
          <select
            className="form-select"
            aria-label="Type"
            value={type}
            onChange={(e) => {
              setType(e.target.value as '' | NotificationType);
              setPage(1);
            }}
          >
            <option value="">Tous les types</option>
            {Object.entries(NOTIFICATION_TYPE_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Erreur */}
      {erreur && (
        <div role="alert" className="alert alert-danger">
          {erreur}
        </div>
      )}

      {/* Liste des notifications */}
      {chargement ? (
        <div className="text-center py-5">
          <span className="spinner-border" />
        </div>
      ) : !erreur && liste.length === 0 ? (
        <div className="eph-card text-center py-5">
          <MdNotificationsActive
            size={44}
            style={{ color: 'var(--eph-or-doux)' }}
          />
          <p className="mt-2 mb-0">
            {type || recherche
              ? 'Aucun message pour ces critères.'
              : 'Vous n’avez pas encore de notification.'}
          </p>
        </div>
      ) : (
        liste.map((n, i) => {
          const Icone = ICONES[n.type] ?? MdNotificationsActive;
          const jour = jourDe(n.created_at);

          return (
            <React.Fragment key={n.id}>
              {(i === 0 || jour !== jourDe(liste[i - 1].created_at)) && (
                <h2
                  className="fs-6 fw-bold mt-3 mb-2"
                  style={{ color: 'var(--eph-bleu-nuit)' }}
                >
                  {jour}
                </h2>
              )}

              <article
                className={`nb-carte ${n.is_read ? '' : 'nouveau'}`}
                data-aos="fade-up"
              >
                <div className="nb-icone">
                  <Icone size={20} />
                </div>

                <div className="flex-grow-1 min-w-0">
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                    <h3
                      className="fs-6 fw-bold mb-1 text-break min-w-0"
                      style={{ color: 'var(--eph-bleu-nuit)' }}
                    >
                      {n.title}
                    </h3>

                    {!n.is_read && (
                      <span className="eph-badge-gold align-self-start flex-shrink-0">
                        Nouveau
                      </span>
                    )}
                  </div>

                  <p className="mb-2 nb-texte">{n.message}</p>

                  <div
                    className="small"
                    style={{ color: 'var(--eph-text-muted)' }}
                  >
                    {NOTIFICATION_TYPE_LABELS[n.type] ?? n.type}, à{' '}
                    {new Date(n.created_at).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </article>
            </React.Fragment>
          );
        })
      )}

      {/* Pagination */}
      {lastPage > 1 && (
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
          <button
            type="button"
            className="eph-btn-secondary"
            disabled={page <= 1 || chargement}
            onClick={() => setPage(page - 1)}
          >
            <MdChevronLeft /> Précédent
          </button>

          <span className="small fw-semibold">
            Page {page} / {lastPage}
          </span>

          <button
            type="button"
            className="eph-btn-secondary"
            disabled={page >= lastPage || chargement}
            onClick={() => setPage(page + 1)}
          >
            Suivant <MdChevronRight />
          </button>
        </div>
      )}
    </div>
  );
}