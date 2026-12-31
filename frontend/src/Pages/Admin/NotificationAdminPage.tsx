import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdCampaign, MdSend, MdSearch, MdEdit, MdDelete, MdClose, MdDoneAll, MdDone,
  MdChevronLeft, MdChevronRight, MdRestartAlt, MdNotificationsNone,
} from 'react-icons/md';
import api from '../../Services/api';
import notificationService from '../../Services/Notification';
import { authService } from '../../Services/AuthService';
import { Notification, NotificationType, NOTIFICATION_TYPE_LABELS } from '../../Models/Notification';
//@ts-ignore
import '../../App.css';

type Personne = { id: number; nom: string; prenom: string };
type Envoi = Notification & { destinataires?: number; lues?: number | string };
type Fenetre = { type: 'modifier' | 'supprimer'; notif: Envoi } | null;

const PAR_PAGE = 2;

const lireNotifications = async (params: Record<string, string | number | undefined>) => {
  const { data } = await api.get('/notifications', { params });
  return data as { data: Envoi[]; last_page: number; total: number };
};

/* « À tout le monde », « À Prénom Nom » ou « À 3 personnes » */
const destinataire = (n: Envoi) => {
  const nombre = Number(n.destinataires ?? 1);
  if (n.is_broadcast) return `À tout le monde (${nombre} personne${nombre > 1 ? 's' : ''})`;
  if (nombre > 1) return `À ${nombre} personnes`;
  return n.utilisateur ? `À ${n.utilisateur.prenom} ${n.utilisateur.nom}` : 'À une personne';
};

const FORM_VIDE = { type: 'announcement' as NotificationType, title: '', message: '' };
const FILTRES_VIDES = { search: '', type: '', is_read: '' };

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

export default function NotificationAdminPage() {
  const [form, setForm] = useState(FORM_VIDE);
  const [pourTous, setPourTous] = useState(true);
  const [personnes, setPersonnes] = useState<Personne[]>([]);
  const [choisis, setChoisis] = useState<number[]>([]);
  const [chercher, setChercher] = useState('');

  const [box, setBox] = useState<'sent' | 'inbox'>('sent');
  const [filtres, setFiltres] = useState(FILTRES_VIDES);
  const [page, setPage] = useState(1);
  const [liste, setListe] = useState<Envoi[]>([]);
  const [lastPage, setLastPage] = useState(1);
  const [stats, setStats] = useState({ envois: 0, recues: 0, unread: 0 });

  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);
  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [edition, setEdition] = useState(FORM_VIDE);
  const [ouvertes, setOuvertes] = useState<number[]>([]); // messages dépliés
  const requete = useRef(0);

  const erreur = (error: any, secours: string) =>
    setMessage({ type: 'danger', text: texteErreur(error, secours) });

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
  }, []);

  useEffect(() => {
    AOS.refreshHard();
  }, [chargement]);

  /* Tous les utilisateurs, pour l'envoi ciblé */
  useEffect(() => {
    const lire = async () => {
      let tous: Personne[] = [];
      let p = 1;
      let dernier = 1;
      do {
        const { data } = await api.get('/utilisateurs', { params: { per_page: 100, page: p } });
        tous = tous.concat(Array.isArray(data) ? data : data.data);
        dernier = data.last_page ?? data.meta?.last_page ?? 1;
        p++;
      } while (p <= dernier);
      const moi = authService.getStoredUser()?.id;
      setPersonnes(tous.filter((personne) => personne.id !== moi));
    };
    lire().catch((e) => erreur(e, 'Impossible de charger les utilisateurs.'));
  }, []);

  const charger = useCallback(async () => {
    const numero = ++requete.current;
    setChargement(true);
    try {
      const [res, envois, recues, nonLues] = await Promise.all([
        lireNotifications({
          box, page, per_page: PAR_PAGE,
          search: filtres.search || undefined,
          type: filtres.type || undefined,
          is_read: box === 'inbox' && filtres.is_read !== '' ? Number(filtres.is_read) : undefined,
        }),
        lireNotifications({ box: 'sent', per_page: 1 }),
        lireNotifications({ box: 'inbox', per_page: 1 }),
        lireNotifications({ box: 'inbox', per_page: 1, is_read: 0 }),
      ]);
      if (numero !== requete.current) return;
      if (page > res.last_page) {
        setPage(res.last_page);
        return;
      }
      setListe(res.data);
      setLastPage(res.last_page);
      setStats({ envois: envois.total, recues: recues.total, unread: nonLues.total });

      if (box === 'inbox') {
        const nouveaux = res.data.filter((n) => !n.is_read);
        if (nouveaux.length) {
          Promise.all(nouveaux.map((n) => notificationService.markAsRead(n.id)))
            .then(async () => {
              if (numero !== requete.current) return;
              window.dispatchEvent(new Event('notifications:read'));
              const majNonLues = await lireNotifications({ box: 'inbox', per_page: 1, is_read: 0 });
              if (numero !== requete.current) return;
              setStats((prev) => ({ ...prev, unread: majNonLues.total }));
            })
            .catch(() => {});
        }
      }
    } catch (e) {
      erreur(e, 'Impossible de charger les notifications.');
    } finally {
      if (numero === requete.current) setChargement(false);
    }
  }, [box, page, filtres]);

  useEffect(() => {
    const attente = setTimeout(charger, 300);
    return () => clearTimeout(attente);
  }, [charger]);

  const filtrer = (nom: keyof typeof FILTRES_VIDES, valeur: string) => {
    setFiltres((prev) => ({ ...prev, [nom]: valeur }));
    setPage(1);
  };

  const executer = async (action: () => Promise<string>) => {
    setEnvoi(true);
    setMessage(null);
    try {
      const text = await action();
      setFenetre(null);
      setMessage({ type: 'success', text });
      window.dispatchEvent(new Event('notifications:read'));
      await charger();
    } catch (e) {
      setFenetre(null);
      erreur(e, 'Action impossible.');
    } finally {
      setEnvoi(false);
    }
  };

  const envoyer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pourTous && choisis.length === 0) {
      setMessage({ type: 'warning', text: 'Choisissez au moins un destinataire.' });
      return;
    }
    executer(async () => {
      const res = await notificationService.send({
        ...form,
        is_broadcast: pourTous,
        utilisateur_ids: pourTous ? undefined : choisis,
      });
      setForm(FORM_VIDE);
      setChoisis([]);
      return res.message;
    });
  };

  const trouves = personnes.filter((p) =>
    `${p.prenom} ${p.nom}`.toLowerCase().includes(chercher.toLowerCase().trim()));

  const champs = (valeurs: typeof FORM_VIDE, changer: (v: typeof FORM_VIDE) => void) => (
    <>
      <select
        className="form-select mb-2"
        aria-label="Type"
        value={valeurs.type}
        onChange={(e) => changer({ ...valeurs, type: e.target.value as NotificationType })}
      >
        {Object.entries(NOTIFICATION_TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <input
        className="form-control mb-2"
        aria-label="Titre"
        placeholder="Titre"
        required
        maxLength={150}
        value={valeurs.title}
        onChange={(e) => changer({ ...valeurs, title: e.target.value })}
      />
      <textarea
        className="form-control mb-2"
        aria-label="Message"
        placeholder="Votre message"
        required
        rows={4}
        maxLength={2000}
        value={valeurs.message}
        onChange={(e) => changer({ ...valeurs, message: e.target.value })}
      />
    </>
  );

  return (
    <div className="nt-page" style={{ width: '100%', minWidth: 0, overflowX: 'clip' }}>
      <style>{`
        .nt-page, .nt-page * { box-sizing: border-box; }
        .nt-hero { display: flex; flex-direction: column; align-items: stretch; gap: 16px;
          padding: 20px 18px; color: var(--eph-surface); border-radius: var(--eph-radius-lg);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux); }
        @media (min-width: 768px) {
          .nt-hero { flex-direction: row; flex-wrap: wrap; justify-content: space-between; align-items: center; padding: 24px; }
        }
        .nt-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
        @media (min-width: 768px) { .nt-stats { display: flex; gap: 18px; } }
        .nt-stat { text-align: center; min-width: 72px; padding: 6px 8px; border-radius: var(--eph-radius-sm);
          background: rgba(255, 255, 255, 0.08); }
        @media (min-width: 768px) { .nt-stat { background: transparent; padding: 0; } }
        .nt-stat strong { display: block; font-size: 1.45rem; line-height: 1.1; color: var(--eph-or-doux); }
        @media (min-width: 768px) { .nt-stat strong { font-size: 1.8rem; } }
        .nt-stat small, .nt-stat { font-size: .82rem; }

        .nt-choix { flex: 1 1 0; min-width: 0; padding: 9px 10px; background: var(--eph-surface); color: var(--eph-bleu-nuit);
          border: 2px solid var(--eph-border); border-radius: var(--eph-radius-sm); font-weight: 600; font-size: .88rem; }
        .nt-choix.actif { background: var(--eph-bleu-nuit); color: var(--eph-surface); border-color: var(--eph-or-doux); }
        .nt-personnes { max-height: 180px; overflow-y: auto; padding: 8px; background: var(--eph-surface-subtle);
          border: 1px solid var(--eph-border); border-radius: var(--eph-radius-sm); }

        .nt-grille { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr); }
        @media (min-width: 640px) { .nt-grille { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

        .nt-texte { white-space: pre-line; }
        .nt-texte.replie { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
        .nt-voir { padding: 0; margin-bottom: 8px; border: 0; background: none; align-self: flex-start;
          color: var(--eph-violet-royal); font-weight: 600; font-size: .85rem; }
        .nt-carte { display: flex; flex-direction: column; min-width: 0; padding: 16px; background: var(--eph-surface);
          border: 1px solid var(--eph-border); border-left: 5px solid var(--eph-border); border-radius: var(--eph-radius-lg); }
        .nt-carte.nonlue { border-left-color: var(--eph-or-doux); }
        .nt-actions { display: flex; align-items: center; gap: 6px; margin-left: auto; }
        .nt-action { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px;
          padding: 0; border: 0; flex-shrink: 0; border-radius: var(--eph-radius-sm);
          background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); }

        .nt-filtres-btns { display: flex; flex-wrap: wrap; gap: 8px; width: 100%; }
        .nt-filtres-btns .eph-btn-secondary { flex: 1 1 auto; justify-content: center; }
        @media (min-width: 576px) {
          .nt-filtres-btns { width: auto; }
          .nt-filtres-btns .eph-btn-secondary { flex: 0 0 auto; }
        }

        .nt-fond { position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto;
          background: rgba(23,37,84,.65); backdrop-filter: blur(4px); }
        @media (min-width: 576px) { .nt-fond { padding: 16px; } }
        .nt-modal { max-height: calc(100dvh - 24px); overflow-y: auto; }
        @media (prefers-reduced-motion: reduce) {
          .nt-page [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important; }
        }
      `}</style>

      <div className="nt-hero mb-3" data-aos="fade-down">
        <div style={{ minWidth: 0 }}>
          <h1 className="fs-3 fw-bold mb-1"><MdCampaign className="me-2" />Notifications</h1>
          <p className="mb-0 small">Annoncez, rappelez et encouragez les bergers de l’église.</p>
        </div>
        <div className="nt-stats">
          <div className="nt-stat"><strong>{stats.envois}</strong>Envoyées</div>
          <div className="nt-stat"><strong>{stats.recues}</strong>Reçues</div>
          <div className="nt-stat"><strong>{stats.unread}</strong>Non lues</div>
        </div>
      </div>

      {message && <div role="alert" className={`alert alert-${message.type} text-break`}>{message.text}</div>}

      <div className="row g-3">
        <div className="col-12 col-xl-4" style={{ minWidth: 0 }} data-aos="fade-right">
          <form className="eph-card eph-card--gold-accent" onSubmit={envoyer}>
            <h2 className="fs-5 fw-bold mb-3" style={{ color: 'var(--eph-bleu-nuit)' }}>Nouveau message</h2>
            <div className="d-flex flex-column flex-sm-row gap-2 mb-2">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  aria-pressed={pourTous === v}
                  className={`nt-choix ${pourTous === v ? 'actif' : ''}`}
                  onClick={() => setPourTous(v)}
                >
                  {v ? 'Tout le monde' : `Choisir (${choisis.length})`}
                </button>
              ))}
            </div>
            {!pourTous && (
              <div className="mb-2">
                <input
                  type="search"
                  className="form-control mb-2"
                  aria-label="Chercher une personne"
                  placeholder="Chercher une personne"
                  value={chercher}
                  onChange={(e) => setChercher(e.target.value)}
                />
                <div className="nt-personnes">
                  {trouves.map((p) => (
                    <label key={p.id} className="d-flex align-items-center gap-2 py-1 text-break">
                      <input
                        type="checkbox"
                        className="form-check-input flex-shrink-0 mt-0"
                        checked={choisis.includes(p.id)}
                        onChange={() => setChoisis((prev) =>
                          prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id])}
                      />
                      <span>{p.prenom} {p.nom}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            {champs(form, setForm)}
            <button type="submit" className="eph-btn-primary w-100 justify-content-center" disabled={envoi}>
              <MdSend /> Envoyer
            </button>
          </form>
        </div>

        <div className="col-12 col-xl-8" style={{ minWidth: 0 }} data-aos="fade-left">
          <div className="d-flex gap-2 mb-2">
            {(['sent', 'inbox'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={box === v}
                className={`nt-choix ${box === v ? 'actif' : ''}`}
                onClick={() => { setBox(v); setPage(1); }}
              >
                {v === 'sent' ? 'Mes envois' : 'Ma boîte'}
              </button>
            ))}
          </div>

          <div className="input-group mb-2">
            <span className="input-group-text"><MdSearch /></span>
            <input
              type="search"
              className="form-control"
              aria-label="Rechercher"
              placeholder="Rechercher un titre ou un message"
              value={filtres.search}
              onChange={(e) => filtrer('search', e.target.value)}
            />
          </div>

          <div className="d-flex flex-wrap gap-2 mb-3">
            <select
              className="form-select"
              style={{ flex: '1 1 170px' }}
              aria-label="Filtrer par type"
              value={filtres.type}
              onChange={(e) => filtrer('type', e.target.value)}
            >
              <option value="">Tous les types</option>
              {Object.entries(NOTIFICATION_TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            {box === 'inbox' && (
              <select
                className="form-select"
                style={{ flex: '1 1 170px' }}
                aria-label="Filtrer par lecture"
                value={filtres.is_read}
                onChange={(e) => filtrer('is_read', e.target.value)}
              >
                <option value="">Lues et non lues</option>
                <option value="0">Non lues</option>
                <option value="1">Lues</option>
              </select>
            )}
            <div className="nt-filtres-btns">
              <button type="button" className="eph-btn-secondary" onClick={() => { setFiltres(FILTRES_VIDES); setPage(1); }}>
                <MdRestartAlt /> Réinitialiser
              </button>
              {box === 'inbox' && (
                <button
                  type="button"
                  className="eph-btn-secondary"
                  disabled={envoi || !stats.unread}
                  onClick={() => executer(async () => {
                    await notificationService.markAllAsRead();
                    return 'Tout est marqué comme lu.';
                  })}
                >
                  <MdDoneAll /> Tout lire
                </button>
              )}
            </div>
          </div>

          {chargement ? (
            <div className="text-center py-5"><span className="spinner-border" /></div>
          ) : liste.length === 0 ? (
            <div className="eph-card text-center py-5">
              <MdNotificationsNone size={44} style={{ color: 'var(--eph-or-doux)' }} />
              <p className="mt-2 mb-0">Aucune notification pour ces critères.</p>
            </div>
          ) : (
            <div className="nt-grille">
              {liste.map((n) => (
                <article key={n.id} className={`nt-carte ${n.is_read ? '' : 'nonlue'}`}>
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-1">
                    <h3 className="fs-6 fw-bold mb-0 text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>{n.title}</h3>
                    <span className="eph-badge-gold flex-shrink-0">{NOTIFICATION_TYPE_LABELS[n.type]}</span>
                  </div>
                  <p className={`nt-texte small mb-2 text-break ${ouvertes.includes(n.id) ? '' : 'replie'}`}>{n.message}</p>
                  {n.message.length > 120 && (
                    <button
                      type="button"
                      className="nt-voir"
                      aria-expanded={ouvertes.includes(n.id)}
                      onClick={() => setOuvertes((prev) =>
                        prev.includes(n.id) ? prev.filter((id) => id !== n.id) : [...prev, n.id])}
                    >
                      {ouvertes.includes(n.id) ? 'Voir moins' : 'Voir plus'}
                    </button>
                  )}
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-auto pt-2" style={{ borderTop: '1px solid var(--eph-border)' }}>
                    <span className="small text-break" style={{ color: 'var(--eph-text-muted)', minWidth: 0 }}>
                      {box === 'sent' && <strong className="d-block">{destinataire(n)}</strong>}
                      le {new Date(n.created_at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
                      {box === 'sent' && `, lue par ${Number(n.lues ?? 0)} sur ${Number(n.destinataires ?? 1)}`}
                    </span>
                    <div className="nt-actions">
                      {box === 'inbox' && !n.is_read && (
                        <button
                          type="button"
                          className="nt-action"
                          title="Marquer comme lue"
                          aria-label="Marquer comme lue"
                          disabled={envoi}
                          onClick={() => executer(async () => {
                            await notificationService.markAsRead(n.id);
                            return 'Notification lue.';
                          })}
                        >
                          <MdDone size={18} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="nt-action"
                        title="Modifier"
                        aria-label="Modifier"
                        onClick={() => {
                          setEdition({ type: n.type, title: n.title, message: n.message });
                          setFenetre({ type: 'modifier', notif: n });
                        }}
                      >
                        <MdEdit size={18} />
                      </button>
                      <button
                        type="button"
                        className="nt-action"
                        style={{ background: '#FEF2F2', color: '#B91C1C' }}
                        title="Supprimer"
                        aria-label="Supprimer"
                        onClick={() => setFenetre({ type: 'supprimer', notif: n })}
                      >
                        <MdDelete size={18} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
            <button type="button" className="eph-btn-secondary" disabled={page <= 1 || chargement} onClick={() => setPage(page - 1)}>
              <MdChevronLeft /> Précédent
            </button>
            <span className="small fw-semibold">Page {page} / {lastPage}</span>
            <button type="button" className="eph-btn-secondary" disabled={page >= lastPage || chargement} onClick={() => setPage(page + 1)}>
              Suivant <MdChevronRight />
            </button>
          </div>
        </div>
      </div>

      {fenetre && createPortal(
        <div className="nt-fond" role="dialog" aria-modal="true">
          <form
            className="eph-card eph-card--gold-accent nt-modal m-auto w-100"
            style={{ maxWidth: 500 }}
            onSubmit={(e) => {
              e.preventDefault();
              const { notif, type } = fenetre;
              const params = box === 'sent' ? { envoi: 1 } : undefined;
              executer(async () => {
                if (type === 'modifier') await api.put(`/notifications/${notif.id}`, edition, { params });
                else await api.delete(`/notifications/${notif.id}`, { params });
                return type === 'modifier' ? 'Notification modifiée.' : 'Notification supprimée.';
              });
            }}
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="fs-5 fw-bold mb-0">{fenetre.type === 'modifier' ? 'Modifier' : 'Supprimer'} la notification</h2>
              <button type="button" className="nt-action" aria-label="Fermer" disabled={envoi} onClick={() => setFenetre(null)}>
                <MdClose size={18} />
              </button>
            </div>
            {fenetre.type === 'modifier' && champs(edition, setEdition)}
            <p className="small text-break">
              {box === 'sent'
                ? 'Le changement s’applique à tous les destinataires de cet envoi.'
                : 'Seul votre exemplaire est concerné.'}
            </p>
            <div className="d-flex flex-column-reverse flex-sm-row justify-content-end gap-2 mt-3">
              <button type="button" className="eph-btn-secondary" disabled={envoi} onClick={() => setFenetre(null)}>
                Annuler
              </button>
              <button
                type="submit"
                className="eph-btn-primary justify-content-center"
                disabled={envoi}
                style={fenetre.type === 'supprimer' ? { background: '#B91C1C' } : undefined}
              >
                {fenetre.type === 'modifier' ? 'Enregistrer' : 'Supprimer'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}