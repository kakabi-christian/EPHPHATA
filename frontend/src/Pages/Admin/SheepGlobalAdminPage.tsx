import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdPersonAdd, MdEdit, MdDelete, MdVisibility, MdClose, MdCall, MdSearch,
  MdCheckCircleOutline, MdErrorOutline, MdWarningAmber,
  MdChevronLeft, MdChevronRight, MdChat, MdRestartAlt,
  MdFileDownload, MdPictureAsPdf,
} from 'react-icons/md';
import { brebisService, type ExportFormat } from '../../Services/BrebisService';
import type { Brebis } from '../../Models/Brebis';
//@ts-ignore
import '../../App.css';

type Formulaire = { nom: string; numero: string; adresse: string };

type Fenetre =
  | { type: 'creer' }
  | { type: 'voir' | 'modifier' | 'supprimer' | 'whatsapp'; brebis: Brebis }
  | null;

type Message = { type: 'success' | 'warning' | 'danger'; text: string } | null;

const FORMULAIRE_VIDE: Formulaire = { nom: '', numero: '', adresse: '' };

const FILTRES_VIDES = { recherche: '', berger: '', adresse: '', periode: '', tri: 'recent' };

const PERIODES = [
  { valeur: '', texte: 'Toutes les dates' },
  { valeur: 'jour', texte: "Aujourd'hui" },
  { valeur: 'semaine', texte: 'Cette semaine' },
  { valeur: 'mois', texte: 'Ce mois' },
  { valeur: 'semestre', texte: 'Ce semestre' },
  { valeur: 'annee', texte: 'Cette année' },
];

const PAR_PAGE = 10;

/* La brebis a-t-elle été ajoutée pendant la période choisie ? */
const dansPeriode = (date: string | null | undefined, periode: string) => {
  if (!periode) return true;
  if (!date) return false;

  const debut = new Date();
  debut.setHours(0, 0, 0, 0);
  if (periode === 'semaine') debut.setDate(debut.getDate() - ((debut.getDay() + 6) % 7)); // lundi
  if (periode === 'mois') debut.setDate(1);
  if (periode === 'semestre') debut.setMonth(debut.getMonth() < 6 ? 0 : 6, 1);
  if (periode === 'annee') debut.setMonth(0, 1);

  return new Date(date) >= debut;
};

/* Ignore les majuscules et les accents pendant la recherche */
const normaliser = (texte: string) =>
  texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const nomBerger = (b: Brebis) =>
  b.utilisateur ? `${b.utilisateur.prenom} ${b.utilisateur.nom}` : '';

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

/* Vérifie si le numéro commence par un indicatif international valide (ex. +33, +237) */
const aPrefixeInternational = (numero: string): boolean => {
  const propre = numero.replace(/[\s().-]/g, '');
  return /^\+[1-9]\d{6,14}$/.test(propre);
};

export default function SheepGlobalAdminPage() {
  const [liste, setListe] = useState<Brebis[]>([]);
  const [page, setPage] = useState(1);
  const [filtres, setFiltres] = useState(FILTRES_VIDES);
  const [chargement, setChargement] = useState(true);
  const [exportFormat, setExportFormat] = useState<ExportFormat | null>(null);

  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [form, setForm] = useState<Formulaire>(FORMULAIRE_VIDE);
  const [erreurNumero, setErreurNumero] = useState('');
  const [focusNumero, setFocusNumero] = useState(false);
  const [texteWhatsapp, setTexteWhatsapp] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [erreurFenetre, setErreurFenetre] = useState('');

  useEffect(() => {
    AOS.init({ duration: 800, once: true });
  }, []);

  /* Chargement de TOUTES les brebis de la plateforme, pour filtrer sur la liste complète */
  const charger = useCallback(async () => {
    setChargement(true);
    try {
      const premiere = await brebisService.getAll(1, 100, '');
      const suivantes = await Promise.all(
        Array.from({ length: Math.max(premiere.last_page - 1, 0) }, (_, i) =>
          brebisService.getAll(i + 2, 100, '')
        )
      );
      setListe([premiere, ...suivantes].flatMap((res) => res.data));
    } catch (error) {
      setMessage({ type: 'danger', text: texteErreur(error, 'Impossible de charger les brebis.') });
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  /* Filtrage, tri et pagination */
  const terme = normaliser(filtres.recherche);
  const chiffres = /^[\d\s.+()-]+$/.test(terme) ? terme.replace(/\D/g, '') : '';

  const resultats = liste
    .filter((b) => {
      const texte = normaliser(`${b.nom} ${b.numero} ${b.adresse ?? ''}`);
      const trouve =
        texte.includes(terme) || (chiffres !== '' && b.numero.replace(/\D/g, '').includes(chiffres));
      return (
        trouve &&
        dansPeriode(b.created_at, filtres.periode) &&
        (!filtres.berger || nomBerger(b) === filtres.berger) &&
        (!filtres.adresse || (filtres.adresse === 'avec') === Boolean(b.adresse))
      );
    })
    .sort((a, b) =>
      filtres.tri === 'nom'
        ? a.nom.localeCompare(b.nom, 'fr')
        : String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''))
    );

  const bergers = Array.from(new Set(liste.map(nomBerger).filter(Boolean))).sort();
  const lastPage = Math.max(1, Math.ceil(resultats.length / PAR_PAGE));
  const pageActuelle = Math.min(page, lastPage);
  const visibles = resultats.slice((pageActuelle - 1) * PAR_PAGE, pageActuelle * PAR_PAGE);
  const filtreActif = Boolean(filtres.recherche || filtres.berger || filtres.adresse || filtres.periode);

  const changerFiltre = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFiltres((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const reinitialiser = () => {
    setFiltres(FILTRES_VIDES);
    setPage(1);
  };

  const exporterBrebis = async (format: ExportFormat) => {
    setExportFormat(format);
    setMessage(null);
    try {
      await brebisService.exportAll(format, filtres.recherche);
      setMessage({
        type: 'success',
        text: format === 'excel'
          ? 'Export Excel de toutes les brebis téléchargé.'
          : 'Export PDF de toutes les brebis téléchargé.',
      });
    } catch (error) {
      setMessage({
        type: 'danger',
        text: texteErreur(error, `Impossible d'exporter les brebis en ${format.toUpperCase()}.`),
      });
    } finally {
      setExportFormat(null);
    }
  };

  const ouvrir = (f: Exclude<Fenetre, null>) => {
    setErreurFenetre('');
    setErreurNumero('');
    setFocusNumero(false);
    setMessage(null);
    if (f.type === 'creer') setForm(FORMULAIRE_VIDE);
    if (f.type === 'modifier') {
      setForm({ nom: f.brebis.nom, numero: f.brebis.numero, adresse: f.brebis.adresse ?? '' });
    }
    if (f.type === 'whatsapp') setTexteWhatsapp(`Bonjour ${f.brebis.nom}, comment allez-vous ?`);
    setFenetre(f);
  };

  const fermer = () => {
    if (!envoi) {
      setErreurNumero('');
      setFocusNumero(false);
      setFenetre(null);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'numero') {
      const sansEspaces = value.replace(/\s+/g, '');
      const prefixePlus = sansEspaces.startsWith('+') ? '+' : '';
      const chiffresNumero = sansEspaces.replace(/\D/g, '');
      const nettoye = `${prefixePlus}${chiffresNumero}`;
      setForm((prev) => ({ ...prev, numero: nettoye }));
      if (chiffresNumero) setErreurNumero('');
      return;
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const numeroSaisi = form.numero.trim();
  const alertePrefixe = numeroSaisi.length > 0 && numeroSaisi !== '+' && !aPrefixeInternational(numeroSaisi);

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeroNettoye = form.numero.trim();
    if (!numeroNettoye || numeroNettoye === '+') {
      setErreurNumero('Veuillez renseigner le numéro de téléphone.');
      return;
    }
    setErreurNumero('');
    setEnvoi(true);
    setErreurFenetre('');

    const donnees = {
      nom: form.nom.trim(),
      numero: numeroNettoye,
      adresse: form.adresse.trim() || null,
    };

    try {
      const res = fenetre?.type === 'modifier'
        ? await brebisService.update(fenetre.brebis.id, donnees)
        : await brebisService.create(donnees);

      setMessage({ type: res.doublon ? 'warning' : 'success', text: res.message });
      setFenetre(null);
      await charger();
    } catch (error) {
      setErreurFenetre(texteErreur(error, 'Enregistrement impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  const supprimer = async (id: number) => {
    setEnvoi(true);
    setErreurFenetre('');
    try {
      const res = await brebisService.remove(id);
      setMessage({ type: 'success', text: res.message });
      setFenetre(null);
      await charger();
    } catch (error) {
      setErreurFenetre(texteErreur(error, 'Suppression impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  const ouvrirWhatsapp = async (id: number) => {
    const onglet = window.open('', '_blank');
    if (onglet) onglet.opener = null;

    setEnvoi(true);
    setErreurFenetre('');
    try {
      const url = await brebisService.whatsapp(id, texteWhatsapp);
      if (onglet) onglet.location.href = url;
      else window.location.href = url;
      setFenetre(null);
    } catch (error) {
      onglet?.close();
      setErreurFenetre(texteErreur(error, "Impossible d'ouvrir WhatsApp."));
    } finally {
      setEnvoi(false);
    }
  };

  const champ = (name: keyof Formulaire, label: string, type = 'text', required = true) => (
    <div className="mb-3">
      <label htmlFor={name} className="form-label small fw-bold">{label}</label>
      <input
        id={name} name={name} type={type} required={required}
        inputMode={name === 'numero' ? 'tel' : undefined}
        pattern={name === 'numero' ? '\\+?[0-9]*' : undefined}
        className={`form-control ${(name === 'numero' && erreurNumero) ? 'is-invalid' : ''}`}
        value={form[name]}
        onChange={handleChange}
        onFocus={name === 'numero' ? () => setFocusNumero(true) : undefined}
        onBlur={name === 'numero' ? () => {
          setFocusNumero(false);
          const val = form.numero.trim();
          if (!val || val === '+') setErreurNumero('Veuillez renseigner le numéro de téléphone.');
        } : undefined}
      />
      {name === 'numero' && erreurNumero && (
        <div className="invalid-feedback d-block">{erreurNumero}</div>
      )}
      {name === 'numero' && !erreurNumero && (focusNumero || alertePrefixe) && (
        <div className="text-success small d-flex align-items-start gap-1 fw-semibold mt-1">
          <MdCheckCircleOutline size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            Ajoutez l’indicatif pays devant le numéro (ex. <strong>+33</strong> pour la France,{' '}
            <strong>+237</strong> pour le Cameroun) afin de faciliter la communication WhatsApp.
          </span>
        </div>
      )}
    </div>
  );

  const titres = {
    creer: 'Nouvelle brebis',
    voir: 'Détail',
    modifier: 'Modifier',
    supprimer: 'Confirmer la suppression',
    whatsapp: 'Message WhatsApp',
  };

  return (
    <div style={{ width: '100%', minWidth: 0 }}>
      <style>{`
        .eph-table thead th { background: var(--eph-bleu-nuit); color: #fff; border: 0; padding: 12px; white-space: nowrap; }
        .eph-table td { padding: 12px; vertical-align: middle; }
        .eph-actions-cell { display: inline-flex; align-items: center; justify-content: flex-end; flex-wrap: nowrap; gap: 4px; }
        .eph-action {
          display: inline-flex; align-items: center; justify-content: center;
          padding: 7px; cursor: pointer; flex-shrink: 0; text-decoration: none;
          background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal);
          border: 0; border-radius: var(--eph-radius-sm);
        }
        .eph-action--appel { background: var(--eph-or-doux-soft); color: var(--eph-bleu-nuit); }
        .eph-action--danger { background: #FEF2F2; color: #B91C1C; }

        .eph-toolbar-actions { display: flex; flex-wrap: wrap; gap: 8px; width: 100%; }
        @media (min-width: 576px) { .eph-toolbar-actions { width: auto; } }
        .eph-toolbar-actions .eph-btn-secondary,
        .eph-toolbar-actions .eph-btn-primary { flex: 1 1 auto; justify-content: center; }
        @media (min-width: 576px) {
          .eph-toolbar-actions .eph-btn-secondary,
          .eph-toolbar-actions .eph-btn-primary { flex: 0 0 auto; }
        }

        .eph-fond {
          position: fixed; inset: 0; z-index: 1060; display: flex; padding: 12px; overflow-y: auto;
          background: rgba(23, 37, 84, 0.65); backdrop-filter: blur(4px);
        }
        @media (min-width: 576px) { .eph-fond { padding: 16px; } }
        .eph-fenetre { width: 100%; max-width: 500px; margin: auto; animation: eph-zoom 0.25s ease; }
        .eph-fenetre .eph-card { max-height: calc(100dvh - 24px); overflow-y: auto; }
        @keyframes eph-zoom { from { opacity: 0; transform: scale(0.94); } }
      `}</style>

      <div className="d-flex flex-column flex-sm-row flex-wrap justify-content-between align-items-sm-center gap-2 mb-3" data-aos="fade-down">
        <div style={{ minWidth: 0 }}>
          <h1 className="fs-3 fw-bold mb-1" style={{ color: 'var(--eph-bleu-nuit)' }}>Toutes les brebis</h1>
          <p className="mb-0 small" style={{ color: 'var(--eph-text-muted)' }}>
            {filtreActif ? `${resultats.length} résultat(s) sur ${liste.length} brebis` : `${liste.length} brebis`}
          </p>
        </div>
        <div className="eph-toolbar-actions">
          <button
            type="button"
            className="eph-btn-secondary"
            disabled={chargement || liste.length === 0 || exportFormat !== null}
            onClick={() => exporterBrebis('excel')}
          >
            {exportFormat === 'excel' ? <span className="spinner-border spinner-border-sm" /> : <MdFileDownload size={18} />}
            Excel
          </button>
          <button
            type="button"
            className="eph-btn-secondary"
            disabled={chargement || liste.length === 0 || exportFormat !== null}
            onClick={() => exporterBrebis('pdf')}
          >
            {exportFormat === 'pdf' ? <span className="spinner-border spinner-border-sm" /> : <MdPictureAsPdf size={18} />}
            PDF
          </button>
          <button type="button" className="eph-btn-primary" onClick={() => ouvrir({ type: 'creer' })}>
            <MdPersonAdd size={20} /> Nouvelle brebis
          </button>
        </div>
      </div>

      {message && (
        <div role="alert" className={`alert alert-${message.type} d-flex align-items-start gap-2`}>
          {message.type === 'success'
            ? <MdCheckCircleOutline style={{ flexShrink: 0, marginTop: 2 }} />
            : <MdErrorOutline style={{ flexShrink: 0, marginTop: 2 }} />}
          <span className="text-break">{message.text}</span>
        </div>
      )}

      <div className="eph-card eph-card--gold-accent" data-aos="fade-up">
        <div className="row g-2 mb-3">
          <div className="col-12">
            <div className="input-group">
              <span className="input-group-text"><MdSearch /></span>
              <input
                type="search" name="recherche" className="form-control" aria-label="Rechercher"
                placeholder="Rechercher par nom, numéro ou adresse"
                value={filtres.recherche} onChange={changerFiltre}
              />
            </div>
          </div>
          <div className="col-6 col-lg">
            <select name="periode" className="form-select" aria-label="Date d'ajout" value={filtres.periode} onChange={changerFiltre}>
              {PERIODES.map((p) => (
                <option key={p.valeur} value={p.valeur}>
                  {p.texte} ({liste.filter((b) => dansPeriode(b.created_at, p.valeur)).length})
                </option>
              ))}
            </select>
          </div>
          {bergers.length > 1 && (
            <div className="col-6 col-lg">
              <select name="berger" className="form-select" aria-label="Berger" value={filtres.berger} onChange={changerFiltre}>
                <option value="">Tous les bergers</option>
                {bergers.map((nom) => <option key={nom} value={nom}>{nom}</option>)}
              </select>
            </div>
          )}
          <div className="col-6 col-lg">
            <select name="adresse" className="form-select" aria-label="Adresse" value={filtres.adresse} onChange={changerFiltre}>
              <option value="">Toutes les adresses</option>
              <option value="avec">Avec adresse</option>
              <option value="sans">Sans adresse</option>
            </select>
          </div>
          <div className="col-6 col-lg">
            <select name="tri" className="form-select" aria-label="Trier" value={filtres.tri} onChange={changerFiltre}>
              <option value="recent">Plus récentes</option>
              <option value="nom">Nom (A à Z)</option>
            </select>
          </div>
          <div className="col-12 col-lg-auto d-grid">
            <button type="button" className="eph-btn-secondary justify-content-center" onClick={reinitialiser} disabled={!filtreActif}>
              <MdRestartAlt /> Réinitialiser
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-hover eph-table mb-0">
            <thead>
              <tr>
                <th>Nom</th>
                <th className="d-none d-md-table-cell">Numéro</th>
                <th className="d-none d-md-table-cell">Adresse</th>
                <th className="d-none d-lg-table-cell">Berger</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {chargement ? (
                <tr><td colSpan={5} className="text-center py-4"><span className="spinner-border" /></td></tr>
              ) : visibles.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-4">{filtreActif ? 'Aucun résultat pour ces critères.' : 'Aucune brebis.'}</td></tr>
              ) : (
                visibles.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <div className="fw-semibold text-break">{b.nom}</div>
                      <div className="d-md-none small mt-1" style={{ color: 'var(--eph-text-muted)' }}>
                        <div>{b.numero}</div>
                        {(b.adresse || nomBerger(b)) && (
                          <div className="text-break">
                            {[b.adresse, nomBerger(b)].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="d-none d-md-table-cell text-nowrap">{b.numero}</td>
                    <td className="d-none d-md-table-cell text-break">{b.adresse || '—'}</td>
                    <td className="d-none d-lg-table-cell">{nomBerger(b) || '—'}</td>
                    <td className="text-end">
                      <div className="eph-actions-cell">
                        <a className="eph-action eph-action--appel" href={`tel:${b.numero}`} title="Appeler" aria-label="Appeler">
                          <MdCall />
                        </a>
                        <button type="button" className="eph-action eph-action--appel" title="WhatsApp" aria-label="WhatsApp" onClick={() => ouvrir({ type: 'whatsapp', brebis: b })}>
                          <MdChat />
                        </button>
                        <button type="button" className="eph-action" title="Voir" aria-label="Voir" onClick={() => ouvrir({ type: 'voir', brebis: b })}>
                          <MdVisibility />
                        </button>
                        <button type="button" className="eph-action" title="Modifier" aria-label="Modifier" onClick={() => ouvrir({ type: 'modifier', brebis: b })}>
                          <MdEdit />
                        </button>
                        <button type="button" className="eph-action eph-action--danger" title="Supprimer" aria-label="Supprimer" onClick={() => ouvrir({ type: 'supprimer', brebis: b })}>
                          <MdDelete />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
          <button type="button" className="eph-btn-secondary" disabled={pageActuelle <= 1 || chargement} onClick={() => setPage(pageActuelle - 1)}>
            <MdChevronLeft /> Précédent
          </button>
          <span className="small fw-semibold">Page {pageActuelle} / {lastPage}</span>
          <button type="button" className="eph-btn-secondary" disabled={pageActuelle >= lastPage || chargement} onClick={() => setPage(pageActuelle + 1)}>
            Suivant <MdChevronRight />
          </button>
        </div>
      </div>

      {fenetre && createPortal(
        <div className="eph-fond" role="dialog" aria-modal="true">
          <div className="eph-fenetre">
            <div className="eph-card eph-card--gold-accent">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="fs-5 fw-bold mb-0" style={{ color: 'var(--eph-bleu-nuit)' }}>{titres[fenetre.type]}</h2>
                <button type="button" className="eph-action" aria-label="Fermer" onClick={fermer}>
                  <MdClose />
                </button>
              </div>

              {erreurFenetre && <div role="alert" className="alert alert-danger small">{erreurFenetre}</div>}

              {fenetre.type === 'voir' && (
                <dl className="mb-0">
                  <dt>Nom</dt><dd className="text-break">{fenetre.brebis.nom}</dd>
                  <dt>Numéro</dt><dd className="text-break">{fenetre.brebis.numero}</dd>
                  <dt>Adresse</dt><dd className="text-break">{fenetre.brebis.adresse || '—'}</dd>
                  <dt>Berger</dt><dd className="text-break">{nomBerger(fenetre.brebis) || '—'}</dd>
                  <dt>Ajoutée le</dt>
                  <dd className="mb-0">
                    {fenetre.brebis.created_at
                      ? new Date(fenetre.brebis.created_at).toLocaleDateString('fr-FR')
                      : '—'}
                  </dd>
                </dl>
              )}

              {fenetre.type === 'whatsapp' && (
                <>
                  <label htmlFor="wa" className="form-label small fw-bold">
                    Message pour {fenetre.brebis.nom}
                  </label>
                  <textarea
                    id="wa" rows={4} maxLength={1000} className="form-control mb-3"
                    value={texteWhatsapp} onChange={(e) => setTexteWhatsapp(e.target.value)}
                  />
                  <button type="button" className="eph-btn-primary w-100 justify-content-center" disabled={envoi} onClick={() => ouvrirWhatsapp(fenetre.brebis.id)}>
                    <MdChat /> Ouvrir WhatsApp
                  </button>
                </>
              )}

              {fenetre.type === 'supprimer' && (
                <div className="text-center">
                  <MdWarningAmber size={48} style={{ color: 'var(--eph-or-doux)' }} />
                  <p className="mt-2 mb-1">Supprimer <strong>{fenetre.brebis.nom}</strong> ?</p>
                  <p className="small" style={{ color: 'var(--eph-text-muted)' }}>Cette action est définitive.</p>
                  <div className="d-flex flex-column flex-sm-row gap-2 justify-content-center mt-3">
                    <button type="button" className="eph-btn-secondary" onClick={fermer} disabled={envoi}>Annuler</button>
                    <button
                      type="button" className="eph-btn-primary" style={{ background: '#B91C1C' }}
                      disabled={envoi} onClick={() => supprimer(fenetre.brebis.id)}
                    >
                      Oui, supprimer
                    </button>
                  </div>
                </div>
              )}

              {(fenetre.type === 'creer' || fenetre.type === 'modifier') && (
                <form onSubmit={enregistrer} noValidate>
                  {champ('nom', 'Nom')}
                  {champ('numero', 'Numéro (ex. 0612345678 ou +237...)', 'tel')}
                  {champ('adresse', 'Adresse (facultatif)', 'text', false)}
                  <div className="d-flex flex-column-reverse flex-sm-row gap-2 justify-content-end mt-3">
                    <button type="button" className="eph-btn-secondary" onClick={fermer} disabled={envoi}>Annuler</button>
                    <button type="submit" className="eph-btn-primary" disabled={envoi}>
                      {envoi ? <span className="spinner-border spinner-border-sm" /> : 'Enregistrer'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}