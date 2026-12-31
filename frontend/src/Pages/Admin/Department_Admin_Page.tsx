// Department_Admin_Page.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdApartment, MdAdd, MdEdit, MdDelete, MdClose, MdSearch,
  MdChevronLeft, MdChevronRight, MdWarningAmber, MdPersonOff,
} from 'react-icons/md';
import { departmentService } from '../../Services/Department';
import { photoSrc } from '../../Services/UtilisateurService';
import type { Department, DepartmentPage, DepartmentResponsable } from '../../Models/Department';
//@ts-ignore
import '../../App.css';

type Saisie = { nom: string; intitule: string; responsable_id: string };
type Fenetre = { type: 'modifier' | 'supprimer'; departement: Department } | null;

const SAISIE_VIDE: Saisie = { nom: '', intitule: '', responsable_id: '' };

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

const versPayload = (s: Saisie) => ({
  nom: s.nom.trim(),
  intitule: s.intitule.trim() || null,
  responsable_id: s.responsable_id ? Number(s.responsable_id) : null,
});

export default function Department_Admin_Page() {
  const [responsables, setResponsables] = useState<DepartmentResponsable[]>([]);
  const [saisie, setSaisie] = useState<Saisie>(SAISIE_VIDE);
  const [edition, setEdition] = useState<Saisie>(SAISIE_VIDE);
  const [recherche, setRecherche] = useState('');
  const [page, setPage] = useState(1);
  const [resultat, setResultat] = useState<DepartmentPage | null>(null);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);
  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [erreurFenetre, setErreurFenetre] = useState('');
  const [photosEnErreur, setPhotosEnErreur] = useState<Record<string, boolean>>({});
  const requete = useRef(0);

  useEffect(() => { AOS.init({ duration: 700, once: true }); }, []);
  useEffect(() => { AOS.refreshHard(); }, [chargement]);

  useEffect(() => {
    departmentService.getResponsables()
      .then(setResponsables)
      .catch((e) => setMessage({ type: 'danger', text: texteErreur(e, 'Impossible de charger les utilisateurs.') }));
  }, []);

  const charger = useCallback(async () => {
    const numero = ++requete.current;
    setChargement(true);
    try {
      const res = await departmentService.getAll({ search: recherche.trim() || undefined, page });
      if (numero !== requete.current) return;
      if (page > res.last_page) { setPage(res.last_page); return; }
      setResultat(res);
    } catch (e) {
      if (numero === requete.current) {
        setMessage({ type: 'danger', text: texteErreur(e, 'Impossible de charger les départements.') });
      }
    } finally {
      if (numero === requete.current) setChargement(false);
    }
  }, [recherche, page]);

  useEffect(() => {
    const attente = setTimeout(charger, 300);
    return () => clearTimeout(attente);
  }, [charger]);

  const creer = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    setMessage(null);
    try {
      const res = await departmentService.create(versPayload(saisie));
      setMessage({ type: 'success', text: res.message });
      setSaisie(SAISIE_VIDE);
      await charger();
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Création impossible.') });
    } finally {
      setEnvoi(false);
    }
  };

  const ouvrir = (type: 'modifier' | 'supprimer', departement: Department) => {
    setErreurFenetre('');
    setMessage(null);
    setEdition({
      nom: departement.nom,
      intitule: departement.intitule ?? '',
      responsable_id: departement.responsable_id ? String(departement.responsable_id) : '',
    });
    setFenetre({ type, departement });
  };

  const valider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fenetre) return;
    setEnvoi(true);
    setErreurFenetre('');
    try {
      const res = fenetre.type === 'modifier'
        ? await departmentService.update(fenetre.departement.id, versPayload(edition))
        : await departmentService.remove(fenetre.departement.id);
      setMessage({ type: 'success', text: res.message });
      setFenetre(null);
      await charger();
    } catch (error) {
      setErreurFenetre(texteErreur(error, 'Action impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  const champs = (v: Saisie, changer: (s: Saisie) => void, p: string) => (
    <>
      <label htmlFor={`${p}-nom`} className="form-label small fw-bold">Nom</label>
      <input id={`${p}-nom`} className="form-control dep-champ mb-3" required maxLength={100}
             placeholder="Pôle sécurité" value={v.nom} onChange={(e) => changer({ ...v, nom: e.target.value })} />
      <label htmlFor={`${p}-intitule`} className="form-label small fw-bold">Intitulé (facultatif)</label>
      <input id={`${p}-intitule`} className="form-control dep-champ mb-3" maxLength={255}
             placeholder="Surveiller les gens sur les téléphones pendant le culte et les distractions" value={v.intitule}
             onChange={(e) => changer({ ...v, intitule: e.target.value })} />
      <label htmlFor={`${p}-resp`} className="form-label small fw-bold">Responsable</label>
      <select id={`${p}-resp`} className="form-select dep-champ" value={v.responsable_id}
              onChange={(e) => changer({ ...v, responsable_id: e.target.value })}>
        <option value="">Aucun pour le moment</option>
        {responsables.map((r) => <option key={r.id} value={r.id}>{r.nom} {r.prenom}</option>)}
      </select>
    </>
  );

  const departements = resultat?.data ?? [];
  const lastPage = resultat?.last_page ?? 1;

  return (
    <div style={{ width: '100%', minWidth: 0 }}>
      <style>{`
        .dep-hero { padding: 20px 18px; color: var(--eph-surface); border-radius: var(--eph-radius-lg);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux); box-shadow: var(--eph-shadow-md); }
        @media (min-width: 768px) { .dep-hero { padding: 26px 24px; } }
        .dep-champ { background-color: var(--eph-surface-subtle); border: 1px solid var(--eph-border);
          border-radius: var(--eph-radius-sm); }
        .dep-champ:focus { border-color: var(--eph-violet-royal); box-shadow: 0 0 0 3px var(--eph-violet-royal-soft); }
        .dep-carte { transition: transform .2s, box-shadow .2s; min-width: 0; }
        .dep-carte:hover { transform: translateY(-3px); box-shadow: var(--eph-shadow-md); }
        .dep-avatar { display: grid; place-items: center; width: 48px; height: 48px; flex-shrink: 0;
          border-radius: 50%; object-fit: cover; font-weight: 700;
          background: var(--eph-bleu-nuit); color: var(--eph-or-doux); border: 2px solid var(--eph-or-doux); }
        @media (min-width: 768px) { .dep-avatar { width: 52px; height: 52px; } }
        .dep-action { display: inline-flex; align-items: center; justify-content: center; padding: 8px;
          border: 0; border-radius: var(--eph-radius-sm); cursor: pointer; flex-shrink: 0;
          background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); }
        .dep-fond { position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto;
          background: rgba(23, 37, 84, .65); backdrop-filter: blur(4px); }
        @media (min-width: 576px) { .dep-fond { padding: 16px; } }
        .dep-modal { max-height: calc(100dvh - 24px); overflow-y: auto; }
      `}</style>

      <div className="dep-hero mb-3" data-aos="fade-down">
        <h1 className="fs-3 fw-bold mb-1"><MdApartment className="me-2" />Départements</h1>
        <p className="mb-0 small">
          {resultat?.total ?? 0} département(s). Le responsable désigné reçoit une notification.
        </p>
      </div>

      {message && <div role="alert" className={`alert alert-${message.type}`}>{message.text}</div>}

      <div className="row g-3">
        <div className="col-12 col-xl-4" data-aos="fade-right">
          <form className="eph-card eph-card--gold-accent" onSubmit={creer}>
            <h2 className="fs-5 fw-bold mb-3" style={{ color: 'var(--eph-bleu-nuit)' }}>Nouveau département</h2>
            {champs(saisie, setSaisie, 'new')}
            <button type="submit" className="eph-btn-primary w-100 justify-content-center mt-3" disabled={envoi}>
              {envoi ? <span className="spinner-border spinner-border-sm" /> : <><MdAdd /> Créer</>}
            </button>
          </form>
        </div>

        <div className="col-12 col-xl-8" style={{ minWidth: 0 }}>
          <div className="input-group mb-3" data-aos="fade-left">
            <span className="input-group-text"><MdSearch /></span>
            <input type="search" className="form-control dep-champ" aria-label="Rechercher"
                   placeholder="Rechercher par nom, intitulé ou responsable" value={recherche}
                   onChange={(e) => { setRecherche(e.target.value); setPage(1); }} />
          </div>

          {chargement ? (
            <div className="text-center py-5"><span className="spinner-border" /></div>
          ) : departements.length === 0 ? (
            <div className="eph-card text-center py-5">
              {recherche ? 'Aucun département trouvé.' : 'Créez votre premier département.'}
            </div>
          ) : (
            departements.map((d, i) => {
              const rawPhoto = d.responsable?.photo_url || (d.responsable as any)?.photo;
              const src = photoSrc(rawPhoto);
              const cleErreur = `${d.id}:${src ?? ''}`;
              const initiales = d.responsable
                ? `${d.responsable.prenom?.[0] ?? ''}${d.responsable.nom?.[0] ?? ''}`.toUpperCase()
                : '';

              return (
                <div key={d.id} className="eph-card eph-card--gold-accent dep-carte mb-3"
                     data-aos="fade-up" data-aos-delay={i * 60}>
                  <div className="d-flex flex-column flex-sm-row align-items-sm-center gap-3">
                    <div className="d-flex align-items-center gap-3 flex-grow-1" style={{ minWidth: 0 }}>
                      {src && !photosEnErreur[cleErreur] ? (
                        <img
                          className="dep-avatar"
                          src={src}
                          alt={`${d.responsable?.prenom ?? ''} ${d.responsable?.nom ?? ''}`.trim()}
                          onError={() =>
                            setPhotosEnErreur((prev) => ({ ...prev, [cleErreur]: true }))
                          }
                        />
                      ) : (
                        <span className="dep-avatar">
                          {initiales || <MdPersonOff />}
                        </span>
                      )}
                      <div className="flex-grow-1" style={{ minWidth: 0 }}>
                        <h3 className="fs-5 fw-bold mb-0 text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>{d.nom}</h3>
                        {d.intitule && (
                          <div className="small text-break" style={{ color: 'var(--eph-text-muted)' }}>{d.intitule}</div>
                        )}
                        <span className="eph-badge-gold mt-2 d-inline-block text-break">
                          {d.responsable ? `${d.responsable.prenom} ${d.responsable.nom}` : 'Sans responsable'}
                        </span>
                      </div>
                    </div>
                    <div className="d-flex gap-2 justify-content-end">
                      <button type="button" className="dep-action" title="Modifier" aria-label="Modifier"
                              onClick={() => ouvrir('modifier', d)}><MdEdit /></button>
                      <button type="button" className="dep-action" title="Supprimer" aria-label="Supprimer"
                              style={{ background: '#FEF2F2', color: '#B91C1C' }}
                              onClick={() => ouvrir('supprimer', d)}><MdDelete /></button>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
            <button type="button" className="eph-btn-secondary" disabled={page <= 1 || chargement}
                    onClick={() => setPage(page - 1)}><MdChevronLeft /> Précédent</button>
            <span className="small fw-semibold">Page {page} / {lastPage}</span>
            <button type="button" className="eph-btn-secondary" disabled={page >= lastPage || chargement}
                    onClick={() => setPage(page + 1)}>Suivant <MdChevronRight /></button>
          </div>
        </div>
      </div>

      {fenetre && createPortal(
        <div className="dep-fond" role="dialog" aria-modal="true">
          <form className="eph-card eph-card--gold-accent dep-modal m-auto w-100" style={{ maxWidth: 440 }} onSubmit={valider}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="fs-5 fw-bold mb-0" style={{ color: 'var(--eph-bleu-nuit)' }}>
                {fenetre.type === 'modifier' ? 'Modifier le département' : 'Supprimer le département'}
              </h2>
              <button type="button" className="dep-action" aria-label="Fermer" disabled={envoi}
                      onClick={() => setFenetre(null)}><MdClose /></button>
            </div>

            {erreurFenetre && <div role="alert" className="alert alert-danger small">{erreurFenetre}</div>}

            {fenetre.type === 'modifier' ? champs(edition, setEdition, 'edit') : (
              <div className="text-center">
                <MdWarningAmber size={48} style={{ color: 'var(--eph-or-doux)' }} />
                <p className="mt-2">Supprimer le département <strong>{fenetre.departement.nom}</strong> ?</p>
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