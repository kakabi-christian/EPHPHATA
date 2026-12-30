import React, { useEffect, useState } from 'react';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdGroups, MdPersonAdd, MdTrendingUp, MdFlag, MdNotifications, MdStar, MdSchedule,
  MdPlace, MdSearch, MdRestartAlt, MdChevronLeft, MdChevronRight, MdClose,
} from 'react-icons/md';
import { statsService } from '../../Services/Stats';
import { sundaysService } from '../../Services/Sundays_Service';
import type { PaginatedStatsBrebis, StatsOverview, StatsPeriod } from '../../Models/Stats';
import type { SundayService } from '../../Models/Sunday_Service';
//@ts-ignore
import '../../App.css';

const PERIODES: [StatsPeriod, string][] = [
  ['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois'], ['semester', '6 mois'],
  ['year', 'Année'], ['all', 'Tout'], ['custom', 'Dates'],
];

const PRESENCES = [
  { cle: 'present', texte: 'Présents', couleur: '#15803D' },
  { cle: 'absent', texte: 'Absents', couleur: '#B91C1C' },
  { cle: 'uncertain', texte: 'Incertains', couleur: '#D4A853' },
  { cle: 'pending', texte: 'En attente', couleur: '#CBD5E1' },
] as const;

const STATUTS_OBJECTIF = {
  in_progress: 'En cours',
  achieved: 'Atteint',
  not_achieved: 'Non atteint',
  cancelled: 'Annulé',
};

const lireDate = (valeur: string) => {
  const [a, m, j] = valeur.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, j || 1);
};

const format = (valeur: string, options: Intl.DateTimeFormatOptions) =>
  lireDate(valeur).toLocaleDateString('fr-FR', options);

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

const Vide = ({ texte }: { texte: string }) => (
  <p className="small text-center my-4" style={{ color: 'var(--eph-text-muted)' }}>{texte}</p>
);

export default function StatBergerPage() {
  const [periode, setPeriode] = useState<StatsPeriod>('month');
  const [du, setDu] = useState('');
  const [au, setAu] = useState('');
  const [culteId, setCulteId] = useState('');
  const [brebisChoisie, setBrebisChoisie] = useState<{ id: number; nom: string } | null>(null);
  const [cultes, setCultes] = useState<SundayService[]>([]);

  const [stats, setStats] = useState<StatsOverview | null>(null);
  const [tableau, setTableau] = useState<PaginatedStatsBrebis | null>(null);
  const [saisie, setSaisie] = useState('');
  const [recherche, setRecherche] = useState('');
  const [tri, setTri] = useState<'nom' | 'presents' | 'absents'>('nom');
  const [page, setPage] = useState(1);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');

  const periodePrete = periode !== 'custom' || (du !== '' && au !== '' && du <= au);

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
    sundaysService
      .getAll({ sort: 'desc', per_page: 100 })
      .then((res) => setCultes(res.data))
      .catch(() => setCultes([]));
  }, []);

  useEffect(() => {
    const delai = setTimeout(() => {
      setRecherche(saisie.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(delai);
  }, [saisie]);

  useEffect(() => {
    if (!periodePrete) return;
    let annule = false;
    setChargement(true);
    setErreur('');
    statsService
      .getOverview({
        period: periode,
        from: periode === 'custom' ? du : undefined,
        to: periode === 'custom' ? au : undefined,
        sunday_service_id: culteId ? Number(culteId) : undefined,
        brebis_id: brebisChoisie?.id,
      })
      .then((res) => { if (!annule) setStats(res); })
      .catch((error) => { if (!annule) setErreur(texteErreur(error, 'Impossible de charger les statistiques.')); })
      .finally(() => { if (!annule) setChargement(false); });
    return () => { annule = true; };
  }, [periode, du, au, periodePrete, culteId, brebisChoisie]);

  useEffect(() => {
    if (!periodePrete) return;
    let annule = false;
    statsService
      .getBrebis({
        period: periode,
        from: periode === 'custom' ? du : undefined,
        to: periode === 'custom' ? au : undefined,
        search: recherche || undefined,
        sort: tri,
        per_page: 10,
        page,
      })
      .then((res) => { if (!annule) setTableau(res); })
      .catch((error) => { if (!annule) setErreur(texteErreur(error, 'Impossible de charger le détail.')); });
    return () => { annule = true; };
  }, [periode, du, au, periodePrete, recherche, tri, page]);

  useEffect(() => {
    AOS.refreshHard();
  }, [stats, tableau]);

  const reinitialiser = () => {
    setPeriode('month'); setDu(''); setAu(''); setCulteId(''); setBrebisChoisie(null);
    setSaisie(''); setRecherche(''); setTri('nom'); setPage(1);
  };

  const p = stats?.presences;
  const totalPresences = p ? p.present + p.absent + p.uncertain + p.pending : 0;

  let cumul = 0;
  const segments = p && totalPresences
    ? PRESENCES.map(({ cle, couleur }) => {
        const debut = cumul;
        cumul += (p[cle] / totalPresences) * 100;
        return `${couleur} ${debut}% ${cumul}%`;
      }).join(', ')
    : '#F1F5F9 0% 100%';

  const derniersCultes = p?.par_culte.slice(-10) ?? [];
  const maxCulte = Math.max(1, ...derniersCultes.map((c) => c.present + c.absent + c.uncertain + c.pending));
  const maxEvolution = Math.max(1, ...(stats?.brebis.evolution.map((e) => e.total) ?? []));
  const prochain = stats?.cultes.prochain;

  const chiffres = stats
    ? [
        { titre: 'Mes brebis', valeur: stats.brebis.total, detail: `${stats.brebis.sans_adresse} sans adresse`, Icone: MdGroups },
        { titre: 'Nouvelles', valeur: stats.brebis.nouvelles, detail: 'sur la période', Icone: MdPersonAdd },
        { titre: 'Taux de présence', valeur: `${stats.presences.taux_presence} %`, detail: `${stats.presences.present} présence(s)`, Icone: MdTrendingUp },
        { titre: 'Objectifs atteints', valeur: stats.objectifs.atteints, detail: `${stats.objectifs.en_cours} en cours`, Icone: MdFlag },
        { titre: 'Non lues', valeur: stats.notifications.non_lues, detail: `${stats.notifications.total} notification(s)`, Icone: MdNotifications },
        { titre: 'Mon avis', valeur: stats.mon_avis ? `${stats.mon_avis}/5` : '—', detail: stats.mon_avis ? "sur l'application" : 'pas encore noté', Icone: MdStar },
      ]
    : [];

  return (
    <div style={{ width: '100%', maxWidth: '100%' }}>
      <style>{`
        .st-hero {
          padding: 18px; color: var(--eph-surface); border-radius: var(--eph-radius-lg);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux);
        }
        @media (min-width: 768px) { .st-hero { padding: 24px; } }
        .st-periodes {
          display: flex; flex-wrap: nowrap; overflow-x: auto; gap: 6px; padding-bottom: 4px;
          -webkit-overflow-scrolling: touch;
        }
        @media (min-width: 768px) { .st-periodes { flex-wrap: wrap; overflow-x: visible; padding-bottom: 0; } }
        .st-periodes button {
          flex-shrink: 0; border: 1px solid var(--eph-border); background: var(--eph-surface); color: var(--eph-text-muted);
          border-radius: 999px; padding: 6px 14px; font-weight: 600; cursor: pointer; white-space: nowrap;
        }
        .st-periodes button.actif { background: var(--eph-bleu-nuit); border-color: var(--eph-bleu-nuit); color: var(--eph-surface); }
        .st-chiffre {
          height: 100%; padding: 14px; background: var(--eph-surface); border: 1px solid var(--eph-border);
          border-top: 4px solid var(--eph-or-doux); border-radius: var(--eph-radius-lg);
          transition: transform .2s, box-shadow .2s; min-width: 0;
        }
        .st-chiffre:hover { transform: translateY(-3px); box-shadow: var(--eph-shadow-md); }
        .st-valeur { font-size: clamp(1.35rem, 5vw, 2rem); font-weight: 700; line-height: 1.15; color: var(--eph-bleu-nuit); }
        .st-icone { display: inline-flex; padding: 9px; border-radius: 50%; background: var(--eph-violet-royal-soft); color: var(--eph-violet-royal); }
        .st-titre { font-size: 1.05rem; font-weight: 700; color: var(--eph-bleu-nuit); margin-bottom: 16px; }
        .st-donut { width: 144px; height: 144px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .st-donut > div {
          width: 100px; height: 100px; border-radius: 50%; background: var(--eph-surface);
          display: flex; flex-direction: column; align-items: center; justify-content: center;
        }
        @media (min-width: 576px) {
          .st-donut { width: 170px; height: 170px; }
          .st-donut > div { width: 118px; height: 118px; }
        }
        .st-point { width: 10px; height: 10px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
        .st-graphe {
          display: flex; align-items: flex-end; gap: 6px; height: 200px;
          overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 2px;
        }
        @media (min-width: 768px) { .st-graphe { gap: 10px; } }
        .st-colonne { flex: 1 0 28px; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; }
        .st-pile { width: 100%; max-width: 38px; display: flex; flex-direction: column-reverse; border-radius: 6px 6px 0 0; overflow: hidden; }
        .st-barre { height: 8px; border-radius: 999px; background: var(--eph-surface-subtle); overflow: hidden; }
        .st-barre span { display: block; height: 100%; background: linear-gradient(90deg, var(--eph-violet-royal), var(--eph-or-doux)); }
        .st-table thead th { background: var(--eph-bleu-nuit); color: #fff; border: 0; padding: 12px; white-space: nowrap; }
        .st-table td { padding: 12px; vertical-align: middle; }
      `}</style>

      {/* Bannière */}
      <div className="st-hero mb-3" data-aos="fade-down">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3">
          <div className="min-w-0">
            <h1 className="fs-3 fw-bold mb-1">Mes statistiques</h1>
            <p className="small mb-0">
              {stats?.periode.from && stats.periode.to
                ? `Du ${format(stats.periode.from, { day: 'numeric', month: 'long' })} au ${format(stats.periode.to, { day: 'numeric', month: 'long', year: 'numeric' })}`
                : 'Depuis le début'}
              {chargement && <span className="spinner-border spinner-border-sm ms-2" />}
            </p>
          </div>
          {prochain && (
            <div className="small text-lg-end">
              <div className="fw-bold" style={{ color: 'var(--eph-or-doux)' }}>
                Prochain culte : {format(prochain.date, { weekday: 'long', day: 'numeric', month: 'long' })}
              </div>
              <div className="d-flex flex-wrap justify-content-lg-end gap-2">
                <span><MdSchedule className="me-1" />{prochain.start_time?.slice(0, 5) ?? 'À définir'}</span>
                <span className="text-break"><MdPlace className="me-1" />{prochain.location}</span>
              </div>
              <div>{prochain.brebis_pointees} / {stats?.brebis.total} brebis pointées</div>
            </div>
          )}
        </div>
      </div>

      {/* Filtres */}
      <div className="eph-card mb-3">
        <div className="st-periodes mb-2">
          {PERIODES.map(([valeur, texte]) => (
            <button key={valeur} type="button" className={periode === valeur ? 'actif' : ''}
                    onClick={() => { setPeriode(valeur); setPage(1); }}>
              {texte}
            </button>
          ))}
        </div>
        <div className="row g-2">
          {periode === 'custom' && (
            <>
              <div className="col-6 col-md-3">
                <input type="date" className="form-control" aria-label="Date de début" value={du}
                       onChange={(e) => { setDu(e.target.value); setPage(1); }} />
              </div>
              <div className="col-6 col-md-3">
                <input type="date" className="form-control" aria-label="Date de fin" min={du} value={au}
                       onChange={(e) => { setAu(e.target.value); setPage(1); }} />
              </div>
            </>
          )}
          <div className="col-12 col-md">
            <select className="form-select" aria-label="Culte" value={culteId} onChange={(e) => setCulteId(e.target.value)}>
              <option value="">Présences : tous les cultes de la période</option>
              {cultes.map((c) => (
                <option key={c.id} value={c.id}>{format(c.service_date, { day: 'numeric', month: 'long', year: 'numeric' })}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-auto d-grid">
            <button type="button" className="eph-btn-secondary justify-content-center" onClick={reinitialiser}>
              <MdRestartAlt /> Réinitialiser
            </button>
          </div>
        </div>
        {brebisChoisie && (
          <button type="button" className="eph-badge-gold mt-2" onClick={() => setBrebisChoisie(null)}>
            Présences de {brebisChoisie.nom} <MdClose />
          </button>
        )}
        {!periodePrete && <div className="small mt-2" style={{ color: 'var(--eph-text-muted)' }}>Choisissez une date de début et une date de fin.</div>}
      </div>

      {erreur && <div role="alert" className="alert alert-danger">{erreur}</div>}

      {stats && p && (
        <>
          {/* Chiffres clés */}
          <div className="row g-2 g-md-3 mb-3">
            {chiffres.map(({ titre, valeur, detail, Icone }, i) => (
              <div className="col-6 col-md-4 col-xl-2" key={titre} data-aos="fade-up" data-aos-delay={i * 60}>
                <div className="st-chiffre">
                  <span className="st-icone"><Icone size={20} /></span>
                  <div className="st-valeur mt-2">{valeur}</div>
                  <div className="small fw-semibold">{titre}</div>
                  <div className="small" style={{ color: 'var(--eph-text-muted)' }}>{detail}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="row g-3 mb-3">
            {/* Répartition des présences */}
            <div className="col-12 col-lg-5" data-aos="fade-right">
              <div className="eph-card h-100">
                <h2 className="st-titre">Répartition des présences</h2>
                <div className="d-flex flex-wrap align-items-center justify-content-center gap-3 gap-sm-4">
                  <div className="st-donut" style={{ background: `conic-gradient(${segments})` }}>
                    <div>
                      <strong className="fs-4">{p.taux_presence} %</strong>
                      <small style={{ color: 'var(--eph-text-muted)' }}>présence</small>
                    </div>
                  </div>
                  <ul className="list-unstyled mb-0">
                    {PRESENCES.map(({ cle, texte, couleur }) => (
                      <li key={cle} className="d-flex align-items-center gap-2 mb-2">
                        <span className="st-point" style={{ background: couleur }} />
                        <span className="small">{texte}</span>
                        <strong className="ms-auto ps-3">{p[cle]}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Présences par culte */}
            <div className="col-12 col-lg-7" data-aos="fade-left">
              <div className="eph-card h-100">
                <h2 className="st-titre">Présences par culte (10 derniers)</h2>
                {derniersCultes.length === 0 ? <Vide texte="Aucun pointage sur la période." /> : (
                  <div className="st-graphe">
                    {derniersCultes.map((c) => (
                      <div className="st-colonne" key={c.sunday_service_id}
                           title={PRESENCES.map(({ cle, texte }) => `${texte} : ${c[cle]}`).join(', ')}>
                        <small className="fw-bold">{c.present}</small>
                        <div className="st-pile" style={{ height: `${((c.present + c.absent + c.uncertain + c.pending) / maxCulte) * 75}%` }}>
                          {PRESENCES.map(({ cle, couleur }) => (
                            <div key={cle} style={{ flex: c[cle], background: couleur }} />
                          ))}
                        </div>
                        <small style={{ color: 'var(--eph-text-muted)', fontSize: '.7rem' }}>
                          {format(c.date, { day: '2-digit', month: '2-digit' })}
                        </small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="row g-3 mb-3">
            {/* Évolution des brebis */}
            <div className="col-12 col-lg-4" data-aos="fade-up">
              <div className="eph-card h-100">
                <h2 className="st-titre">Évolution de mes brebis (6 mois)</h2>
                <div className="st-graphe">
                  {stats.brebis.evolution.map((e) => (
                    <div className="st-colonne" key={e.mois} title={`${e.nouvelles} nouvelle(s)`}>
                      <small className="fw-bold">{e.total}</small>
                      <div className="st-pile" style={{ height: `${(e.total / maxEvolution) * 75}%`, background: 'var(--eph-violet-royal)' }} />
                      <small style={{ color: 'var(--eph-text-muted)' }}>{format(`${e.mois}-01`, { month: 'short' })}</small>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Motifs */}
            <div className="col-12 col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay="100">
              <div className="eph-card h-100">
                <h2 className="st-titre">Motifs d'absence</h2>
                {p.motifs_absence.length === 0 ? <Vide texte="Aucun motif renseigné." /> : p.motifs_absence.map((m) => (
                  <div className="d-flex justify-content-between align-items-center gap-2 mb-2" key={m.motif}>
                    <span className="small text-break min-w-0">{m.motif}</span>
                    <span className="eph-badge-gold flex-shrink-0">{m.total}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Plus absentes */}
            <div className="col-12 col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay="200">
              <div className="eph-card h-100">
                <h2 className="st-titre">Brebis à suivre</h2>
                {p.plus_absentes.length === 0 ? <Vide texte="Aucune absence sur la période." /> : p.plus_absentes.map((b) => (
                  <div className="d-flex justify-content-between align-items-center gap-2 mb-2" key={b.id}>
                    <div className="min-w-0">
                      <div className="small fw-bold text-break">{b.nom}</div>
                      <a href={`tel:${b.numero}`} className="small text-decoration-none" style={{ color: 'var(--eph-text-muted)' }}>{b.numero}</a>
                    </div>
                    <span className="small fw-bold text-nowrap flex-shrink-0" style={{ color: '#B91C1C' }}>{b.absences} abs.</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Objectifs */}
          <div className="eph-card eph-card--gold-accent mb-3" data-aos="fade-up">
            <div className="d-flex flex-wrap justify-content-between gap-2 mb-2">
              <h2 className="st-titre mb-0">Mes objectifs</h2>
              <span className="small" style={{ color: 'var(--eph-text-muted)' }}>
                Réussite : <strong>{stats.objectifs.taux_reussite} %</strong> · {stats.objectifs.atteints} atteint(s) ·{' '}
                {stats.objectifs.non_atteints} manqué(s) · {stats.objectifs.annules} annulé(s)
              </span>
            </div>
            {stats.objectifs.liste.length === 0 ? <Vide texte="Aucun objectif sur la période." /> : (
              <div className="row g-3">
                {stats.objectifs.liste.map((o) => (
                  <div className="col-12 col-md-6" key={o.id}>
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <strong className="small text-break min-w-0">{o.title || `Objectif de ${o.target_count} brebis`}</strong>
                      <span className="eph-pill-active text-nowrap flex-shrink-0">{o.echu ? 'Échu' : STATUTS_OBJECTIF[o.status]}</span>
                    </div>
                    <div className="st-barre"><span style={{ width: `${o.progression}%` }} /></div>
                    <div className="d-flex flex-wrap justify-content-between gap-1 small mt-1" style={{ color: 'var(--eph-text-muted)' }}>
                      <span>{o.actuel} / {o.target_count} ({o.progression} %) · reste {o.reste}</span>
                      <span>avant le {format(o.end_date, { day: 'numeric', month: 'short' })}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Détail par brebis */}
      <div className="eph-card eph-card--gold-accent">
        <h2 className="st-titre">Détail par brebis</h2>
        <div className="row g-2 mb-2">
          <div className="col-12 col-md">
            <div className="input-group">
              <span className="input-group-text"><MdSearch /></span>
              <input type="search" className="form-control" aria-label="Rechercher" maxLength={100}
                     placeholder="Rechercher par nom ou numéro" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
            </div>
          </div>
          <div className="col-12 col-md-3">
            <select className="form-select" aria-label="Trier" value={tri}
                    onChange={(e) => { setTri(e.target.value as typeof tri); setPage(1); }}>
              <option value="nom">Nom (A à Z)</option>
              <option value="presents">Les plus présentes</option>
              <option value="absents">Les plus absentes</option>
            </select>
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-hover st-table mb-0">
            <thead>
              <tr>
                <th>Brebis</th>
                <th className="text-center">Présences</th>
                <th className="text-center">Absences</th>
                <th className="text-center d-none d-md-table-cell">Incertaines</th>
                <th className="d-none d-sm-table-cell" style={{ width: '25%' }}>Taux</th>
              </tr>
            </thead>
            <tbody>
              {!tableau ? (
                <tr><td colSpan={5} className="text-center py-4"><span className="spinner-border" /></td></tr>
              ) : tableau.data.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-4">Aucune brebis.</td></tr>
              ) : (
                tableau.data.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <button type="button" className="btn btn-link p-0 text-start fw-semibold text-decoration-none text-break"
                              style={{ color: 'var(--eph-violet-royal)' }} title="Voir ses présences"
                              onClick={() => { setBrebisChoisie({ id: b.id, nom: b.nom }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                        {b.nom}
                      </button>
                      <div className="small" style={{ color: 'var(--eph-text-muted)' }}>{b.numero}</div>
                    </td>
                    <td className="text-center fw-bold" style={{ color: '#15803D' }}>{b.presents}</td>
                    <td className="text-center fw-bold" style={{ color: '#B91C1C' }}>{b.absents}</td>
                    <td className="text-center d-none d-md-table-cell">{b.incertains}</td>
                    <td className="d-none d-sm-table-cell">
                      <div className="st-barre"><span style={{ width: `${b.taux_presence}%` }} /></div>
                      <small>{b.taux_presence} %</small>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
          <button type="button" className="eph-btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            <MdChevronLeft /> Précédent
          </button>
          <span className="small fw-semibold">Page {page} / {tableau?.last_page ?? 1}</span>
          <button type="button" className="eph-btn-secondary" disabled={page >= (tableau?.last_page ?? 1)} onClick={() => setPage(page + 1)}>
            Suivant <MdChevronRight />
          </button>
        </div>
      </div>
    </div>
  );
}