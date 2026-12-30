import React, { useCallback, useEffect, useRef, useState } from 'react';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdCheckCircle, MdCancel, MdHelp, MdHourglassEmpty, MdSearch, MdPlace, MdSchedule,
  MdPhone, MdChevronLeft, MdChevronRight, MdEventBusy, MdRestartAlt,
  MdFileDownload, MdPictureAsPdf,
} from 'react-icons/md';
import { availabilitiesService, type ExportFormat } from '../../Services/AvailabalitiesService';
import { sundaysService } from '../../Services/Sundays_Service';
import { brebisService } from '../../Services/BrebisService';
import type { SundayService } from '../../Models/Sunday_Service';
import type { Availability, AvailabilityStatus } from '../../Models/Availabilities';
import type { Brebis } from '../../Models/Brebis';
//@ts-ignore
import '../../App.css';

const STATUTS = {
  present: { texte: 'Présent', pluriel: 'Présents', Icone: MdCheckCircle },
  absent: { texte: 'Absent', pluriel: 'Absents', Icone: MdCancel },
  uncertain: { texte: 'Incertain', pluriel: 'Incertains', Icone: MdHelp },
  pending: { texte: 'En attente', pluriel: 'En attente', Icone: MdHourglassEmpty },
};

const ORDRE: AvailabilityStatus[] = ['present', 'absent', 'uncertain', 'pending'];
const CHOIX: AvailabilityStatus[] = ['present', 'absent', 'uncertain'];
const PAR_PAGE = 12;

const lireDate = (valeur: string) => {
  const [a, m, j] = valeur.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, j);
};

const normaliser = (texte: string) =>
  texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

async function toutesLesPages<T>(
  lire: (page: number) => Promise<{ data: T[]; last_page: number }>
): Promise<T[]> {
  const premiere = await lire(1);
  const suivantes = await Promise.all(
    Array.from({ length: Math.max(premiere.last_page - 1, 0) }, (_, i) => lire(i + 2))
  );
  return [premiere, ...suivantes].flatMap((res) => res.data);
}

export default function AvailabilitiesBergerPage() {
  const [cultes, setCultes] = useState<SundayService[]>([]);
  const [culteId, setCulteId] = useState<number | null>(null);
  const [brebis, setBrebis] = useState<Brebis[]>([]);
  const [reponses, setReponses] = useState<Record<number, Availability>>({});
  const [motifs, setMotifs] = useState<Record<number, string>>({});

  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState<'' | AvailabilityStatus>('');
  const [page, setPage] = useState(1);

  const [chargement, setChargement] = useState(true);
  const [chargementReponses, setChargementReponses] = useState(false);
  const [envois, setEnvois] = useState<number[]>([]);
  const [exportFormat, setExportFormat] = useState<ExportFormat | null>(null);
  const [erreur, setErreur] = useState('');

  const culteActuel = useRef<number | null>(null);
  culteActuel.current = culteId;

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
  }, []);

  useEffect(() => {
    Promise.all([
      sundaysService.getAll({ period: 'upcoming', status: 'scheduled', sort: 'asc', per_page: 100 }),
      toutesLesPages<Brebis>((p) => brebisService.getMine(p, 100, '')),
    ])
      .then(([res, liste]) => {
        setCultes(res.data);
        setCulteId(res.data[0]?.id ?? null);
        setBrebis([...liste].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')));
      })
      .catch((error) => setErreur(texteErreur(error, 'Chargement impossible.')))
      .finally(() => setChargement(false));
  }, []);

  const chargerReponses = useCallback(async (id: number) => {
    setChargementReponses(true);
    setReponses({});
    setMotifs({});
    try {
      const liste = await toutesLesPages<Availability>((page) =>
        availabilitiesService.getMine({ sunday_service_id: id, per_page: 100, page })
      );
      if (culteActuel.current !== id) return;
      setReponses(Object.fromEntries(liste.map((r) => [r.brebis_id, r])));
    } catch (error) {
      setErreur(texteErreur(error, 'Impossible de charger les réponses.'));
    } finally {
      if (culteActuel.current === id) setChargementReponses(false);
    }
  }, []);

  useEffect(() => {
    if (culteId !== null) chargerReponses(culteId);
  }, [culteId, chargerReponses]);

  useEffect(() => {
    AOS.refreshHard();
  }, [chargement]);

  const exporter = async (format: ExportFormat) => {
    if (culteId === null) return;
    setErreur('');
    setExportFormat(format);
    try {
      await availabilitiesService.exportMine(format, {
        sunday_service_id: culteId,
        status: filtre || undefined,
        search: recherche.trim() || undefined,
      });
    } catch (error) {
      setErreur(
        texteErreur(error, `Impossible d'exporter vos présences en ${format.toUpperCase()}.`)
      );
    } finally {
      setExportFormat(null);
    }
  };

  const enregistrer = async (brebisId: number, status: AvailabilityStatus, motif?: string) => {
    if (culteId === null) return;
    const culte = culteId;
    const existante = reponses[brebisId];
    const absence_reason = status === 'absent' ? (motif ?? existante?.absence_reason ?? '').trim() || null : null;

    setErreur('');
    setEnvois((prev) => [...prev, brebisId]);
    try {
      const res = existante
        ? await availabilitiesService.update(existante.id, { status, absence_reason })
        : await availabilitiesService.create({ brebis_id: brebisId, sunday_service_id: culte, status, absence_reason });
      if (culteActuel.current !== culte) return;
      setReponses((prev) => ({ ...prev, [brebisId]: res.data }));
      setMotifs((prev) => {
        const suite = { ...prev };
        delete suite[brebisId];
        return suite;
      });
    } catch (error) {
      setErreur(texteErreur(error, 'Enregistrement impossible.'));
    } finally {
      setEnvois((prev) => prev.filter((id) => id !== brebisId));
    }
  };

  const statutDe = (id: number): AvailabilityStatus => reponses[id]?.status ?? 'pending';

  const compte = (s: AvailabilityStatus) => brebis.filter((b) => statutDe(b.id) === s).length;
  const repondues = brebis.length - compte('pending');
  const progression = brebis.length ? Math.round((repondues / brebis.length) * 100) : 0;

  const terme = normaliser(recherche);
  const chiffres = /^[\d\s.+()-]+$/.test(terme) ? terme.replace(/\D/g, '') : '';
  const resultats = brebis.filter((b) => {
    const trouve =
      normaliser(`${b.nom} ${b.numero}`).includes(terme) ||
      (chiffres !== '' && b.numero.replace(/\D/g, '').includes(chiffres));
    return trouve && (!filtre || statutDe(b.id) === filtre);
  });
  const lastPage = Math.max(1, Math.ceil(resultats.length / PAR_PAGE));
  const pageActuelle = Math.min(page, lastPage);
  const visibles = resultats.slice((pageActuelle - 1) * PAR_PAGE, pageActuelle * PAR_PAGE);
  const culte = cultes.find((c) => c.id === culteId);

  return (
    <div style={{ width: '100%', maxWidth: '100%' }}>
      <style>{`
        .av-hero {
          padding: 20px; color: var(--eph-surface); border-radius: var(--eph-radius-lg);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux);
        }
        @media (min-width: 768px) { .av-hero { padding: 24px; } }
        .av-barre { height: 10px; border-radius: 999px; background: rgba(255,255,255,.2); overflow: hidden; }
        .av-barre span { display: block; height: 100%; background: var(--eph-or-doux); transition: width .4s; }
        .av-dates { display: flex; gap: 10px; overflow-x: auto; padding: 4px 2px 10px; -webkit-overflow-scrolling: touch; }
        .av-date {
          flex-shrink: 0; min-width: 86px; padding: 10px; text-align: center; cursor: pointer;
          background: var(--eph-surface); border: 2px solid var(--eph-border);
          border-radius: var(--eph-radius-lg); color: var(--eph-bleu-nuit); text-transform: capitalize;
        }
        .av-date strong { display: block; font-size: 1.5rem; line-height: 1.2; }
        .av-date.actif { background: var(--eph-bleu-nuit); border-color: var(--eph-or-doux); color: var(--eph-surface); }
        .av-filtre {
          display: flex; align-items: center; gap: 8px; flex-wrap: wrap; width: 100%; padding: 11px 12px; cursor: pointer;
          background: var(--eph-surface); border: 2px solid var(--eph-border); border-radius: var(--eph-radius-lg);
          min-width: 0;
        }
        .av-filtre.actif { border-color: var(--eph-violet-royal); box-shadow: 0 0 0 3px var(--eph-violet-royal-soft); }
        .av-carte {
          height: 100%; padding: 15px; background: var(--eph-surface); border: 1px solid var(--eph-border);
          border-left: 5px solid var(--eph-border); border-radius: var(--eph-radius-lg);
          transition: box-shadow .2s, border-color .2s; min-width: 0;
        }
        .av-carte:hover { box-shadow: var(--eph-shadow-md); }
        .av-carte.present { border-left-color: #15803D; }
        .av-carte.absent { border-left-color: #B91C1C; }
        .av-carte.uncertain { border-left-color: var(--eph-or-doux); }
        .av-avatar {
          width: 44px; height: 44px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;
          border-radius: 50%; background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); font-weight: 800;
        }
        .av-choix { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: 14px; }
        .av-choix button {
          display: flex; align-items: center; justify-content: center; gap: 4px; padding: 8px 4px; cursor: pointer;
          font-size: .8rem; font-weight: 600; background: var(--eph-surface-subtle); color: var(--eph-text-muted);
          border: 0; border-radius: var(--eph-radius-sm); min-width: 0;
        }
        .av-choix button:disabled { opacity: .5; cursor: wait; }
        .av-choix button.present.actif { background: #15803D; color: #fff; }
        .av-choix button.absent.actif { background: #B91C1C; color: #fff; }
        .av-choix button.uncertain.actif { background: var(--eph-or-doux); color: var(--eph-bleu-nuit); }
        @media (max-width: 575.98px) {
          .av-choix button { font-size: .74rem; padding: 8px 2px; }
          .av-toolbar-btns button { flex: 1 1 auto; justify-content: center; }
        }
      `}</style>

      {/* Bannière */}
      <div className="av-hero mb-3" data-aos="fade-down">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
          <div className="min-w-0">
            <h1 className="fs-3 fw-bold mb-1">Pointage des présences</h1>
            {culte ? (
              <div className="d-flex flex-wrap gap-2 gap-sm-3 small">
                <span style={{ color: 'var(--eph-or-doux)' }} className="fw-bold">
                  {lireDate(culte.service_date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </span>
                <span><MdSchedule className="me-1" />{culte.start_time?.slice(0, 5) ?? 'Heure à définir'}</span>
                <span className="text-break"><MdPlace className="me-1" />{culte.location}</span>
              </div>
            ) : (
              <span className="small">Aucun culte sélectionné</span>
            )}
          </div>
          <div className="fw-bold text-nowrap">{repondues} / {brebis.length} pointées</div>
        </div>
        <div className="av-barre"><span style={{ width: `${progression}%` }} /></div>
      </div>

      {erreur && <div role="alert" className="alert alert-danger">{erreur}</div>}

      {chargement ? (
        <div className="text-center py-5"><span className="spinner-border" /></div>
      ) : cultes.length === 0 ? (
        <div className="eph-card text-center py-5">
          <MdEventBusy size={48} style={{ color: 'var(--eph-or-doux)' }} />
          <p className="mt-2 mb-0">Aucun culte programmé pour le moment.</p>
        </div>
      ) : (
        <>
          {/* Choix du culte */}
          <div className="av-dates mb-2">
            {cultes.map((c) => {
              const d = lireDate(c.service_date);
              return (
                <button key={c.id} type="button" aria-pressed={c.id === culteId}
                  className={`av-date ${c.id === culteId ? 'actif' : ''}`}
                  onClick={() => { setCulteId(c.id); setPage(1); setErreur(''); }}>
                  <small>{d.toLocaleDateString('fr-FR', { weekday: 'short' })}</small>
                  <strong>{d.getDate()}</strong>
                  <small>{d.toLocaleDateString('fr-FR', { month: 'short' })}</small>
                </button>
              );
            })}
          </div>

          {/* Compteurs, qui servent aussi de filtres */}
          <div className="row g-2 mb-3">
            {ORDRE.map((s) => {
              const { pluriel, Icone } = STATUTS[s];
              return (
                <div className="col-6 col-lg-3" key={s}>
                  <button type="button" aria-pressed={filtre === s}
                    className={`av-filtre ${filtre === s ? 'actif' : ''}`}
                    onClick={() => { setFiltre(filtre === s ? '' : s); setPage(1); }}>
                    <Icone size={22} style={{ color: 'var(--eph-violet-royal)', flexShrink: 0 }} />
                    <span className="fs-4 fw-bold" style={{ color: 'var(--eph-bleu-nuit)' }}>{compte(s)}</span>
                    <span className="small text-truncate" style={{ color: 'var(--eph-text-muted)' }}>{pluriel}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Recherche + Exports mes brebis */}
          <div className="d-flex flex-wrap gap-2 mb-3">
            <div className="input-group flex-grow-1" style={{ minWidth: 0 }}>
              <span className="input-group-text"><MdSearch /></span>
              <input type="search" className="form-control" aria-label="Rechercher une brebis"
                placeholder="Rechercher par nom ou numéro" value={recherche}
                onChange={(e) => { setRecherche(e.target.value); setPage(1); }} />
            </div>
            <div className="d-flex flex-wrap gap-2 av-toolbar-btns w-100 w-sm-auto">
              <button
                type="button"
                className="eph-btn-secondary"
                disabled={culteId === null || brebis.length === 0 || exportFormat !== null}
                onClick={() => exporter('excel')}
              >
                {exportFormat === 'excel' ? <span className="spinner-border spinner-border-sm" /> : <MdFileDownload size={18} />}
                <span>Excel</span>
              </button>
              <button
                type="button"
                className="eph-btn-secondary"
                disabled={culteId === null || brebis.length === 0 || exportFormat !== null}
                onClick={() => exporter('pdf')}
              >
                {exportFormat === 'pdf' ? <span className="spinner-border spinner-border-sm" /> : <MdPictureAsPdf size={18} />}
                <span>PDF</span>
              </button>
              <button type="button" className="eph-btn-secondary" disabled={!recherche && !filtre}
                onClick={() => { setRecherche(''); setFiltre(''); setPage(1); }}>
                <MdRestartAlt /> <span>Réinitialiser</span>
              </button>
            </div>
          </div>

          {/* Brebis */}
          {chargementReponses ? (
            <div className="text-center py-5"><span className="spinner-border" /></div>
          ) : visibles.length === 0 ? (
            <div className="eph-card text-center py-4">Aucune brebis pour ces critères.</div>
          ) : (
            <div className="row g-3">
              {visibles.map((b) => {
                const statut = statutDe(b.id);
                const envoi = envois.includes(b.id);
                const motif = motifs[b.id] ?? reponses[b.id]?.absence_reason ?? '';
                return (
                  <div className="col-12 col-md-6 col-xl-4" key={b.id}>
                    <article className={`av-carte ${statut}`}>
                      <div className="d-flex align-items-center gap-3">
                        <div className="av-avatar">{b.nom.charAt(0).toUpperCase()}</div>
                        <div className="min-w-0 flex-grow-1">
                          <div className="fw-bold text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>{b.nom}</div>
                          <a href={`tel:${b.numero}`} className="small text-decoration-none d-inline-flex align-items-center text-break" style={{ color: 'var(--eph-text-muted)' }}>
                            <MdPhone className="me-1 flex-shrink-0" />{b.numero}
                          </a>
                        </div>
                        <span className="eph-badge-gold ms-auto text-nowrap flex-shrink-0">
                          {envoi ? <span className="spinner-border spinner-border-sm" /> : STATUTS[statut].texte}
                        </span>
                      </div>

                      <div className="av-choix">
                        {CHOIX.map((s) => {
                          const { texte, Icone } = STATUTS[s];
                          return (
                            <button key={s} type="button" disabled={envoi} aria-pressed={statut === s}
                              className={`${s} ${statut === s ? 'actif' : ''}`}
                              onClick={() => enregistrer(b.id, statut === s ? 'pending' : s)}>
                              <Icone /> <span className="text-truncate">{texte}</span>
                            </button>
                          );
                        })}
                      </div>

                      {statut === 'absent' && (
                        <form className="input-group input-group-sm mt-2"
                          onSubmit={(e) => { e.preventDefault(); enregistrer(b.id, 'absent', motif); }}>
                          <input className="form-control" maxLength={255} aria-label="Motif de l'absence"
                            placeholder="Motif de l'absence (facultatif)" value={motif}
                            onChange={(e) => setMotifs((prev) => ({ ...prev, [b.id]: e.target.value }))} />
                          <button type="submit" className="eph-btn-primary py-1" disabled={envoi || motifs[b.id] === undefined}>
                            OK
                          </button>
                        </form>
                      )}
                    </article>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
            <button type="button" className="eph-btn-secondary" disabled={pageActuelle <= 1} onClick={() => setPage(pageActuelle - 1)}>
              <MdChevronLeft /> Précédent
            </button>
            <span className="small fw-semibold">Page {pageActuelle} / {lastPage}</span>
            <button type="button" className="eph-btn-secondary" disabled={pageActuelle >= lastPage} onClick={() => setPage(pageActuelle + 1)}>
              Suivant <MdChevronRight />
            </button>
          </div>
        </>
      )}
    </div>
  );
}