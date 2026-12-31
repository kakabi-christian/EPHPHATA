// Department_Member_Admin_Page.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdGroups, MdAdd, MdEdit, MdDelete, MdClose, MdSearch, MdRestartAlt, MdPersonAdd,
  MdChevronLeft, MdChevronRight, MdWarningAmber, MdFileDownload, MdPictureAsPdf,
} from 'react-icons/md';
import { departmentService } from '../../Services/Department';
import { departmentMemberService } from '../../Services/Department._Member';
import type { Department } from '../../Models/Department';
import type {
  DepartmentCandidat, DepartmentMember, DepartmentMemberFilters, DepartmentMemberPage,
} from '../../Models/Department_Member';
//@ts-ignore
import '../../App.css';

type Saisie = { department_id: string; nom: string; telephone: string; email: string; adresse: string };
type Fenetre = { type: 'modifier' | 'supprimer'; membre: DepartmentMember } | null;

const SAISIE_VIDE: Saisie = { department_id: '', nom: '', telephone: '', email: '', adresse: '' };
const FILTRES_VIDES = { department_id: '', type: '', search: '' };
const TAILLE_VAGUE = 3;

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

const nettoyerTelephone = (valeur: string): string => {
  const sansEspaces = valeur.replace(/\s+/g, '');
  const prefixePlus = sansEspaces.startsWith('+') ? '+' : '';
  const chiffres = sansEspaces.replace(/\D/g, '');
  return `${prefixePlus}${chiffres}`;
};

const telephoneValide = (valeur: string): boolean => {
  const propre = valeur.trim();
  return propre.length > 0 && propre !== '+';
};

const versPayload = (s: Saisie, utilisateurId: number | null = null) => ({
  department_id: Number(s.department_id),
  utilisateur_id: utilisateurId,
  nom: s.nom.trim(),
  telephone: s.telephone.trim(),
  email: s.email.trim() || null,
  adresse: s.adresse.trim() || null,
});

export default function Department_Member_Admin_Page() {
  const [departements, setDepartements] = useState<Department[]>([]);
  const [mode, setMode] = useState<'compte' | 'externe'>('compte');
  const [cible, setCible] = useState(''); // département pour l'affectation
  const [candidats, setCandidats] = useState<DepartmentCandidat[]>([]);
  const [rechercheCandidat, setRechercheCandidat] = useState('');
  const [saisie, setSaisie] = useState<Saisie>(SAISIE_VIDE);
  const [edition, setEdition] = useState<Saisie>(SAISIE_VIDE);
  const [erreurTelAjout, setErreurTelAjout] = useState('');
  const [erreurTelEdition, setErreurTelEdition] = useState('');
  const [filtres, setFiltres] = useState(FILTRES_VIDES);
  const [page, setPage] = useState(1);
  const [resultat, setResultat] = useState<DepartmentMemberPage | null>(null);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);
  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [erreurFenetre, setErreurFenetre] = useState('');
  const requete = useRef(0);

  useEffect(() => { AOS.init({ duration: 700, once: true }); }, []);
  useEffect(() => { AOS.refreshHard(); }, [chargement]);

  useEffect(() => {
    departmentService.getAll({ per_page: 100 })
      .then((res) => setDepartements(res.data))
      .catch((e) => setMessage({ type: 'danger', text: texteErreur(e, 'Impossible de charger les départements.') }));
  }, []);

  const chargerCandidats = useCallback(async () => {
    if (!cible) { setCandidats([]); return; }
    try {
      setCandidats(await departmentMemberService.getDisponibles(Number(cible)));
    } catch (e) {
      setMessage({ type: 'danger', text: texteErreur(e, 'Impossible de charger les utilisateurs.') });
    }
  }, [cible]);

  useEffect(() => { chargerCandidats(); }, [chargerCandidats]);

  // Seuls les filtres remplis sont envoyés
  const filtresRemplis = () =>
    Object.fromEntries(Object.entries(filtres).filter(([, v]) => v !== '')) as DepartmentMemberFilters;

  const charger = useCallback(async () => {
    const numero = ++requete.current;
    setChargement(true);
    try {
      const res = await departmentMemberService.getAll({ ...filtresRemplis(), page });
      if (numero !== requete.current) return;
      if (page > res.last_page) { setPage(res.last_page); return; }
      setResultat(res);
    } catch (e) {
      if (numero === requete.current) {
        setMessage({ type: 'danger', text: texteErreur(e, 'Impossible de charger les membres.') });
      }
    } finally {
      if (numero === requete.current) setChargement(false);
    }
  }, [filtres, page]);

  useEffect(() => {
    const attente = setTimeout(charger, 300);
    return () => clearTimeout(attente);
  }, [charger]);

  const rafraichir = () => Promise.all([charger(), chargerCandidats()]);

  const filtrer = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFiltres((f) => ({ ...f, [e.target.name]: e.target.value }));
    setPage(1);
  };

  const agir = async (action: () => Promise<{ message: string }>, secours: string) => {
    setEnvoi(true);
    setMessage(null);
    try {
      const res = await action();
      setMessage({ type: 'success', text: res.message });
      await rafraichir();
      return true;
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, secours) });
      return false;
    } finally {
      setEnvoi(false);
    }
  };

  const ajouter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!telephoneValide(saisie.telephone)) {
      setErreurTelAjout('Veuillez renseigner le numéro de téléphone.');
      return;
    }
    setErreurTelAjout('');
    if (await agir(() => departmentMemberService.create(versPayload(saisie)), 'Ajout impossible.')) {
      setSaisie((s) => ({ ...SAISIE_VIDE, department_id: s.department_id }));
    }
  };

  const exporter = async (format: 'excel' | 'pdf') => {
    setMessage(null);
    try {
      await departmentMemberService.export(format, filtresRemplis());
    } catch {
      setMessage({ type: 'danger', text: 'Export impossible.' });
    }
  };

  const ouvrir = (type: 'modifier' | 'supprimer', membre: DepartmentMember) => {
    setErreurFenetre('');
    setErreurTelEdition('');
    setMessage(null);
    setEdition({
      department_id: String(membre.department_id),
      nom: membre.nom,
      telephone: membre.telephone ?? '',
      email: membre.email ?? '',
      adresse: membre.adresse ?? '',
    });
    setFenetre({ type, membre });
  };

  const valider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fenetre) return;
    if (fenetre.type === 'modifier' && !telephoneValide(edition.telephone)) {
      setErreurTelEdition('Veuillez renseigner le numéro de téléphone.');
      return;
    }
    setErreurTelEdition('');
    setEnvoi(true);
    setErreurFenetre('');
    try {
      const res = fenetre.type === 'modifier'
        ? await departmentMemberService.update(
            fenetre.membre.id, versPayload(edition, fenetre.membre.utilisateur_id))
        : await departmentMemberService.remove(fenetre.membre.id);
      setMessage({ type: 'success', text: res.message });
      setFenetre(null);
      await rafraichir();
    } catch (error) {
      setErreurFenetre(texteErreur(error, 'Action impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  const choixDepartement = (valeur: string, changer: (v: string) => void, id: string) => (
    <div className="mb-3">
      <label htmlFor={id} className="form-label small fw-bold">Département</label>
      <select id={id} className="form-select mb-champ" required value={valeur}
              onChange={(e) => changer(e.target.value)}>
        <option value="">Choisir un département</option>
        {departements.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
      </select>
    </div>
  );

  // Pour un compte, nom, téléphone et e-mail viennent de l'utilisateur
  const champs = (
    v: Saisie,
    changer: (s: Saisie) => void,
    p: string,
    erreurTel: string,
    setErreurTel: (msg: string) => void,
    compte = false
  ) => (
    <>
      {choixDepartement(v.department_id, (x) => changer({ ...v, department_id: x }), `${p}-dep`)}
      {([
        ['nom', 'Nom complet', 'text'], ['telephone', 'Numéro de téléphone', 'tel'],
        ['email', 'E-mail', 'email'], ['adresse', 'Adresse', 'text'],
      ] as const).map(([cle, titre, type]) => (
        <div className="mb-2" key={cle}>
          <label htmlFor={`${p}-${cle}`} className="form-label small fw-bold">{titre}</label>
          <input
            id={`${p}-${cle}`}
            type={type}
            inputMode={cle === 'telephone' ? 'tel' : undefined}
            pattern={cle === 'telephone' ? '\\+?[0-9]*' : undefined}
            className={`form-control mb-champ${cle === 'telephone' && erreurTel ? ' is-invalid' : ''}`}
            required={cle === 'nom' || cle === 'telephone'}
            disabled={compte && cle !== 'adresse'}
            value={v[cle]}
            onChange={(e) => {
              const val = e.target.value;
              if (cle === 'telephone') {
                const nettoye = nettoyerTelephone(val);
                changer({ ...v, telephone: nettoye });
                if (telephoneValide(nettoye)) setErreurTel('');
                return;
              }
              changer({ ...v, [cle]: val });
            }}
            onBlur={cle === 'telephone' && !compte ? () => {
              if (!telephoneValide(v.telephone)) {
                setErreurTel('Veuillez renseigner le numéro de téléphone.');
              }
            } : undefined}
          />
          {cle === 'telephone' && erreurTel && (
            <div className="invalid-feedback d-block">{erreurTel}</div>
          )}
        </div>
      ))}
    </>
  );

  const membres = resultat?.data ?? [];
  const lastPage = Math.max(1, resultat?.last_page ?? 1);
  const debutVague = Math.floor((page - 1) / TAILLE_VAGUE) * TAILLE_VAGUE + 1;
  const finVague = Math.min(lastPage, debutVague + TAILLE_VAGUE - 1);
  const pagesVague = Array.from({ length: finVague - debutVague + 1 }, (_, i) => debutVague + i);

  const filtreActif = Object.values(filtres).some(Boolean);
  const terme = rechercheCandidat.toLowerCase().trim();
  const candidatsVisibles = candidats.filter((c) =>
    `${c.prenom} ${c.nom} ${c.email} ${c.numero}`.toLowerCase().includes(terme));

  return (
    <div style={{ width: '100%', minWidth: 0 }}>
      <style>{`
        .mb-hero { padding: 20px 18px; color: var(--eph-surface); border-radius: var(--eph-radius-lg);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux); box-shadow: var(--eph-shadow-md); }
        @media (min-width: 768px) { .mb-hero { padding: 26px 24px; } }
        .mb-champ { background-color: var(--eph-surface-subtle); border: 1px solid var(--eph-border);
          border-radius: var(--eph-radius-sm); }
        .mb-champ:focus { border-color: var(--eph-violet-royal); box-shadow: 0 0 0 3px var(--eph-violet-royal-soft); }
        .mb-table thead th { background: var(--eph-bleu-nuit); color: var(--eph-surface); border: 0; padding: 12px; white-space: nowrap; }
        .mb-table td { padding: 12px; vertical-align: middle; }
        .mb-action { display: inline-flex; align-items: center; justify-content: center; padding: 8px;
          margin-left: 4px; border: 0; cursor: pointer; flex-shrink: 0;
          border-radius: var(--eph-radius-sm); background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); }
        .mb-toolbar-btns { display: flex; flex-wrap: wrap; gap: 8px; width: 100%; justify-content: flex-end; }
        .mb-toolbar-btns .eph-btn-secondary { flex: 1 1 auto; justify-content: center; }
        @media (min-width: 768px) {
          .mb-toolbar-btns { width: auto; }
          .mb-toolbar-btns .eph-btn-secondary { flex: 0 0 auto; }
        }
        .mb-candidats { max-height: 320px; overflow-y: auto; }
        .mb-pagination { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-top: 16px; }
        .mb-vague { display: inline-flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px; }
        .mb-page-btn { min-width: 36px; height: 36px; padding: 0 8px; border-radius: var(--eph-radius-sm);
          border: 1px solid var(--eph-border); background: var(--eph-surface); color: var(--eph-bleu-nuit);
          font-weight: 700; cursor: pointer; }
        .mb-page-btn.actif { background: var(--eph-bleu-nuit); border-color: var(--eph-or-doux); color: var(--eph-surface); }
        .mb-fond { position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto;
          background: rgba(23, 37, 84, .65); backdrop-filter: blur(4px); }
        @media (min-width: 576px) { .mb-fond { padding: 16px; } }
        .mb-modal { max-height: calc(100dvh - 24px); overflow-y: auto; }
      `}</style>

      <div className="mb-hero mb-3" data-aos="fade-down">
        <h1 className="fs-3 fw-bold mb-1"><MdGroups className="me-2" />Membres des départements</h1>
        <p className="mb-0 small">{resultat?.total ?? 0} membre(s){filtreActif ? ' pour ces filtres' : ''}</p>
      </div>

      {message && <div role="alert" className={`alert alert-${message.type} text-break`}>{message.text}</div>}

      <div className="row g-3">
        <div className="col-12 col-xl-4" style={{ minWidth: 0 }} data-aos="fade-right">
          <div className="eph-card eph-card--gold-accent">
            <div className="d-flex gap-2 mb-3">
              {(['compte', 'externe'] as const).map((m) => (
                <button key={m} type="button" className={`${mode === m ? 'eph-btn-primary' : 'eph-btn-secondary'} flex-fill justify-content-center`}
                        onClick={() => setMode(m)}>
                  {m === 'compte' ? 'Utilisateur' : 'Externe'}
                </button>
              ))}
            </div>

            {mode === 'compte' ? (
              <>
                {choixDepartement(cible, setCible, 'cible')}
                {cible && (
                  <>
                    <input type="search" className="form-control mb-champ mb-2" aria-label="Chercher un utilisateur"
                           placeholder="Chercher un utilisateur" value={rechercheCandidat}
                           onChange={(e) => setRechercheCandidat(e.target.value)} />
                    <div className="mb-candidats">
                      {candidatsVisibles.length === 0 ? (
                        <p className="small text-center mb-0">Aucun utilisateur disponible.</p>
                      ) : candidatsVisibles.map((c) => (
                        <div key={c.id} className="d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 border-bottom">
                          <div className="small" style={{ minWidth: 0 }}>
                            <strong className="text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>{c.prenom} {c.nom}</strong>
                            <div className="text-break" style={{ color: 'var(--eph-text-muted)' }}>{c.numero}</div>
                          </div>
                          <button type="button" className="eph-btn-secondary flex-shrink-0" disabled={envoi}
                                  onClick={() => agir(() => departmentMemberService.affecter(Number(cible), c.id), 'Affectation impossible.')}>
                            <MdPersonAdd /> Affecter
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <form onSubmit={ajouter} noValidate>
                {champs(saisie, setSaisie, 'new', erreurTelAjout, setErreurTelAjout)}
                <button type="submit" className="eph-btn-primary w-100 justify-content-center mt-2" disabled={envoi}>
                  <MdAdd /> Ajouter le membre
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="col-12 col-xl-8" style={{ minWidth: 0 }} data-aos="fade-left">
          <div className="eph-card mb-3">
            <div className="row g-2">
              <div className="col-12">
                <div className="input-group">
                  <span className="input-group-text"><MdSearch /></span>
                  <input name="search" type="search" className="form-control mb-champ" aria-label="Rechercher"
                         placeholder="Nom, téléphone, e-mail ou adresse" value={filtres.search} onChange={filtrer} />
                </div>
              </div>
              <div className="col-6 col-md-4">
                <select name="department_id" className="form-select mb-champ" aria-label="Département"
                        value={filtres.department_id} onChange={filtrer}>
                  <option value="">Tous les départements</option>
                  {departements.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
                </select>
              </div>
              <div className="col-6 col-md-3">
                <select name="type" className="form-select mb-champ" aria-label="Type"
                        value={filtres.type} onChange={filtrer}>
                  <option value="">Tous les types</option>
                  <option value="compte">Utilisateurs</option>
                  <option value="externe">Externes</option>
                </select>
              </div>
              <div className="col-12 col-md-5 d-flex align-items-center">
                <div className="mb-toolbar-btns">
                  <button type="button" className="eph-btn-secondary" disabled={!filtreActif}
                          aria-label="Effacer les filtres"
                          onClick={() => { setFiltres(FILTRES_VIDES); setPage(1); }}><MdRestartAlt /></button>
                  <button type="button" className="eph-btn-secondary" onClick={() => exporter('excel')}>
                    <MdFileDownload /> Excel
                  </button>
                  <button type="button" className="eph-btn-secondary" onClick={() => exporter('pdf')}>
                    <MdPictureAsPdf /> PDF
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="eph-card eph-card--gold-accent">
            <div className="table-responsive">
              <table className="table table-hover mb-table mb-0">
                <thead>
                  <tr>
                    <th>Nom</th>
                    <th>Département</th>
                    <th className="d-none d-md-table-cell">Contact</th>
                    <th className="d-none d-lg-table-cell">Adresse</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {chargement ? (
                    <tr><td colSpan={5} className="text-center py-4"><span className="spinner-border" /></td></tr>
                  ) : membres.length === 0 ? (
                    <tr><td colSpan={5} className="text-center py-4">Aucun membre.</td></tr>
                  ) : membres.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <strong className="text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>{m.nom}</strong>
                        <div><span className="eph-badge-gold">{m.utilisateur_id ? 'Utilisateur' : 'Externe'}</span></div>
                        <div className="d-md-none small mt-1" style={{ color: 'var(--eph-text-muted)' }}>
                          {m.telephone && <div><a href={`tel:${m.telephone}`}>{m.telephone}</a></div>}
                          {m.email && <div className="text-break">{m.email}</div>}
                        </div>
                      </td>
                      <td className="text-break">{m.department?.nom ?? '—'}</td>
                      <td className="d-none d-md-table-cell small">
                        {m.telephone ? <a href={`tel:${m.telephone}`}>{m.telephone}</a> : '—'}
                        <div className="text-break">{m.email}</div>
                      </td>
                      <td className="d-none d-lg-table-cell small text-break">{m.adresse || '—'}</td>
                      <td className="text-end text-nowrap">
                        <button type="button" className="mb-action" title="Modifier" aria-label="Modifier"
                                onClick={() => ouvrir('modifier', m)}><MdEdit /></button>
                        <button type="button" className="mb-action" title="Retirer" aria-label="Retirer"
                                style={{ background: '#FEF2F2', color: '#B91C1C' }}
                                onClick={() => ouvrir('supprimer', m)}><MdDelete /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mb-pagination">
              <button type="button" className="eph-btn-secondary" disabled={page <= 1 || chargement}
                      onClick={() => setPage(page - 1)}><MdChevronLeft /> Précédent</button>

              <div className="mb-vague" aria-label="Pagination par vague de 3">
                {debutVague > 1 && (
                  <button type="button" className="mb-page-btn" disabled={chargement}
                          title="Vague précédente" onClick={() => setPage(debutVague - 1)}>…</button>
                )}
                {pagesVague.map((p) => (
                  <button key={p} type="button" disabled={chargement} aria-current={p === page ? 'page' : undefined}
                          className={`mb-page-btn ${p === page ? 'actif' : ''}`}
                          onClick={() => setPage(p)}>{p}</button>
                ))}
                {finVague < lastPage && (
                  <button type="button" className="mb-page-btn" disabled={chargement}
                          title="Vague suivante" onClick={() => setPage(finVague + 1)}>…</button>
                )}
                <span className="small fw-semibold ms-1">/ {lastPage}</span>
              </div>

              <button type="button" className="eph-btn-secondary" disabled={page >= lastPage || chargement}
                      onClick={() => setPage(page + 1)}>Suivant <MdChevronRight /></button>
            </div>
          </div>
        </div>
      </div>

      {fenetre && createPortal(
        <div className="mb-fond" role="dialog" aria-modal="true">
          <form className="eph-card eph-card--gold-accent mb-modal m-auto w-100" style={{ maxWidth: 460 }} onSubmit={valider} noValidate>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="fs-5 fw-bold mb-0" style={{ color: 'var(--eph-bleu-nuit)' }}>
                {fenetre.type === 'modifier' ? 'Modifier le membre' : 'Retirer le membre'}
              </h2>
              <button type="button" className="mb-action" aria-label="Fermer" disabled={envoi}
                      onClick={() => setFenetre(null)}><MdClose /></button>
            </div>

            {erreurFenetre && <div role="alert" className="alert alert-danger small">{erreurFenetre}</div>}

            {fenetre.type === 'modifier'
              ? champs(edition, setEdition, 'edit', erreurTelEdition, setErreurTelEdition, Boolean(fenetre.membre.utilisateur_id))
              : (
                <div className="text-center">
                  <MdWarningAmber size={48} style={{ color: 'var(--eph-or-doux)' }} />
                  <p className="mt-2">
                    Retirer <strong>{fenetre.membre.nom}</strong> de « {fenetre.membre.department?.nom} » ?
                  </p>
                </div>
              )}

            <div className="d-flex flex-column-reverse flex-sm-row justify-content-end gap-2 mt-3">
              <button type="button" className="eph-btn-secondary" disabled={envoi}
                      onClick={() => setFenetre(null)}>Annuler</button>
              <button type="submit" className="eph-btn-primary" disabled={envoi}
                      style={fenetre.type === 'supprimer' ? { background: '#B91C1C' } : undefined}>
                {fenetre.type === 'modifier' ? 'Enregistrer' : 'Retirer'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}