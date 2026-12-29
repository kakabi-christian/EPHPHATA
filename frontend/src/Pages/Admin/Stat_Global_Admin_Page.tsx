import React, { useEffect, useRef, useState } from 'react';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdRestartAlt, MdSearch, MdDownload,
  MdChevronLeft, MdChevronRight, MdArrowUpward, MdArrowDownward,
  MdDonutLarge, MdEqualizer, MdSelectAll,
} from 'react-icons/md';
import api from '../../Services/api';
import { statsGlobalService } from '../../Services/Stats';
import type {
  StatGlobalFilters, StatGlobalResponse, StatSectionKey, StatTableau,
} from '../../Models/Stat_Gloabal';
//@ts-ignore
import '../../App.css';
import Banniere3D from '../../Components/Admin/Banniere3D';

type Cellule = string | number | null;
type Option = { id: number; nom: string; prenom?: string };
type ChiffresMap = Record<string, number | string> | unknown[];

const SECTIONS: [StatSectionKey, string][] = [
  ['utilisateurs', 'Utilisateurs'], ['brebis', 'Brebis'], ['presences', 'Présences'],
  ['cultes', 'Cultes'], ['objectifs', 'Objectifs'], ['bergers', 'Bergers'],
  ['departements', 'Départements'], ['communication', 'Communication'], ['avis', 'Avis'],
];
const PAR_PAGE = 8;
const COULEURS = ['#6D28D9', '#D4A853', '#172554', '#0EA5E9', '#10B981', '#EC4899'];
const iso = (d: Date) => d.toLocaleDateString('fr-CA');

// Charge toutes les pages d'une liste Laravel
const toutLire = async (url: string, params: object = {}): Promise<Option[]> => {
  let liste: Option[] = [];
  let page = 1;
  let derniere = 1;
  do {
    const { data } = await api.get(url, { params: { ...params, per_page: 100, page } });
    liste = liste.concat(Array.isArray(data) ? data : data.data);
    derniere = data.last_page ?? data.meta?.last_page ?? 1;
    page++;
  } while (page <= derniere);
  return liste;
};

// Les dates jj/mm/aaaa sont retournées pour être triées dans le bon ordre
const cle = (v: Cellule) => String(v ?? '').replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, '$3$2$1');

const exporterCsv = (t: StatTableau, lignes: Cellule[][]) => {
  const propre = (v: Cellule) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // bloque les formules Excel
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [t.colonnes, ...lignes].map((l) => l.map(propre).join(';')).join('\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${t.titre}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

/* Graphique circulaire (donut SVG) à partir des chiffres clés d'une section */
function GraphiqueCirculaire({ chiffres }: { chiffres?: ChiffresMap }) {
  if (!chiffres || Array.isArray(chiffres)) return null;

  // Les taux et les moyennes ne s'additionnent pas : ils sont exclus du total
  const entrees = Object.entries(chiffres)
    .filter(([label]) => !/taux|%|moyenne|note|progression/i.test(label))
    .map(([label, val]) => [label, Number(val)] as [string, number])
    .filter(([, n]) => Number.isFinite(n) && n > 0);

  const total = entrees.reduce((s, [, n]) => s + n, 0);
  if (!entrees.length || total <= 0) return null;

  const rayon = 48;
  const circonference = 2 * Math.PI * rayon;
  let cumul = 0;

  return (
    <div className="sg-chart-box" data-aos="fade-up">
      <div className="d-flex align-items-center gap-2 mb-2">
        <MdDonutLarge size={20} style={{ color: 'var(--eph-violet-royal)' }} />
        <span className="small fw-bold" style={{ color: 'var(--eph-bleu-nuit)' }}>Répartition circulaire</span>
      </div>
      <div className="d-flex flex-wrap align-items-center gap-3">
        <svg width="128" height="128" viewBox="0 0 128 128" aria-label="Graphique circulaire">
          <circle cx="64" cy="64" r={rayon} fill="none" stroke="var(--eph-surface-subtle)" strokeWidth="18" />
          {entrees.map(([label, valeur], idx) => {
            const part = valeur / total;
            const dash = part * circonference;
            const offset = -cumul * circonference;
            cumul += part;
            return (
              <circle
                key={label}
                cx="64"
                cy="64"
                r={rayon}
                fill="none"
                stroke={COULEURS[idx % COULEURS.length]}
                strokeWidth="18"
                strokeDasharray={`${dash} ${circonference}`}
                strokeDashoffset={offset}
                transform="rotate(-90 64 64)"
              />
            );
          })}
          <text x="64" y="61" textAnchor="middle" fontSize="16" fontWeight="800" fill="#172554">
            {total}
          </text>
          <text x="64" y="76" textAnchor="middle" fontSize="10" fill="#64748B">
            Total
          </text>
        </svg>

        <div className="d-flex flex-wrap gap-2 flex-grow-1">
          {entrees.map(([label, valeur], idx) => (
            <div key={label} className="sg-legende-item">
              <span
                className="sg-puce-couleur"
                style={{ background: COULEURS[idx % COULEURS.length] }}
              />
              <span className="small fw-semibold">{label}</span>
              <span className="small text-muted">
                {valeur} ({Math.round((valeur / total) * 100)}%)
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* Histogramme SVG interactif (choix de colonne numérique si plusieurs) */
function Histogramme({ tableau }: { tableau: StatTableau }) {
  const colsNum = tableau.colonnes
    .map((nom, i) => ({ nom, i }))
    .filter(({ i }) => i > 0 && tableau.lignes.some((l) => typeof l[i] === 'number'));

  const [colIndex, setColIndex] = useState<number>(colsNum[0]?.i ?? -1);
  const activeCol = colsNum.some((c) => c.i === colIndex) ? colIndex : (colsNum[0]?.i ?? -1);

  if (activeCol === -1 || !tableau.lignes.length) return null;

  const points = tableau.lignes.slice(0, 8).map((l) => ({
    label: String(l[0] ?? '—'),
    valeur: typeof l[activeCol] === 'number' ? (l[activeCol] as number) : 0,
  }));
  const maxVal = Math.max(1, ...points.map((p) => p.valeur));

  return (
    <div className="sg-chart-box mt-3" data-aos="fade-up">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <div className="d-flex align-items-center gap-2">
          <MdEqualizer size={20} style={{ color: 'var(--eph-violet-royal)' }} />
          <span className="small fw-bold" style={{ color: 'var(--eph-bleu-nuit)' }}>
            Histogramme — {tableau.colonnes[activeCol]}
          </span>
        </div>
        <div className="d-flex align-items-center gap-2">
          {colsNum.length > 1 && (
            <select
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              aria-label="Colonne de l'histogramme"
              value={activeCol}
              onChange={(e) => setColIndex(Number(e.target.value))}
            >
              {colsNum.map((c) => (
                <option key={c.i} value={c.i}>{c.nom}</option>
              ))}
            </select>
          )}
          <span className="small text-muted">{points.length} premiers</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${Math.max(320, points.length * 64)} 150`}
        className="w-100"
        style={{ maxHeight: 165 }}
        aria-label={`Histogramme ${tableau.titre}`}
      >
        {points.map((p, idx) => {
          const h = Math.round((p.valeur / maxVal) * 95);
          const x = idx * 64 + 14;
          const y = 112 - h;
          return (
            <g key={`${p.label}-${idx}`}>
              <text x={x + 18} y={y - 6} textAnchor="middle" fontSize="10" fontWeight="700" fill="#172554">
                {p.valeur}
              </text>
              <rect
                x={x}
                y={y}
                width="36"
                height={Math.max(2, h)}
                rx="6"
                fill={COULEURS[idx % COULEURS.length]}
              />
              <text x={x + 18} y="132" textAnchor="middle" fontSize="9.5" fill="#475569">
                {p.label.length > 9 ? `${p.label.slice(0, 8)}…` : p.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Tableau({ tableau }: { tableau: StatTableau }) {
  const [recherche, setRecherche] = useState('');
  const [tri, setTri] = useState<{ col: number; sens: 1 | -1 } | null>(null);
  const [page, setPage] = useState(1);

  let lignes = tableau.lignes.filter((l) => l.join(' ').toLowerCase().includes(recherche.trim().toLowerCase()));
  if (tri) {
    lignes = [...lignes].sort((a, b) =>
      cle(a[tri.col]).localeCompare(cle(b[tri.col]), 'fr', { numeric: true }) * tri.sens);
  }
  const dernier = Math.max(1, Math.ceil(lignes.length / PAR_PAGE));
  const courante = Math.min(page, dernier);
  // Le plus grand nombre de chaque colonne sert à dessiner les barres
  const maxima = tableau.colonnes.map((_, i) =>
    Math.max(0, ...tableau.lignes.map((l) => (typeof l[i] === 'number' ? (l[i] as number) : 0))));

  return (
    <div className="mt-4" data-aos="fade-up">
      <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
        <h3 className="fs-6 fw-bold mb-0 me-auto" style={{ color: 'var(--eph-bleu-nuit)' }}>{tableau.titre}</h3>
        <div className="input-group" style={{ maxWidth: 240 }}>
          <span className="input-group-text"><MdSearch /></span>
          <input type="search" className="form-control" placeholder="Rechercher" aria-label="Rechercher"
                 value={recherche} onChange={(e) => { setRecherche(e.target.value); setPage(1); }} />
        </div>
        <button type="button" className="eph-btn-secondary" disabled={!lignes.length}
                onClick={() => exporterCsv(tableau, lignes)}><MdDownload /> CSV</button>
      </div>

      <Histogramme tableau={tableau} />

      <div className="table-responsive mt-3">
        <table className="table table-hover align-middle mb-2 sg-table">
          <thead>
            <tr>
              {tableau.colonnes.map((c, i) => (
                <th key={c}>
                  <button type="button" onClick={() => setTri({ col: i, sens: tri?.col === i && tri.sens === 1 ? -1 : 1 })}>
                    {c} {tri?.col === i && (tri.sens === 1 ? <MdArrowUpward /> : <MdArrowDownward />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.slice((courante - 1) * PAR_PAGE, courante * PAR_PAGE).map((l, n) => (
              <tr key={n}>
                {l.map((v, i) => (
                  <td key={i}>
                    {v ?? '—'}
                    {i > 0 && typeof v === 'number' && maxima[i] > 0 && (
                      <div className="sg-barre"><span style={{ width: `${(v * 100) / maxima[i]}%` }} /></div>
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {!lignes.length && <tr><td colSpan={tableau.colonnes.length} className="text-center">Aucune donnée.</td></tr>}
          </tbody>
        </table>
      </div>

      {dernier > 1 && (
        <div className="d-flex justify-content-end align-items-center gap-2">
          <button type="button" className="eph-btn-secondary" aria-label="Page précédente" disabled={courante <= 1}
                  onClick={() => setPage(courante - 1)}><MdChevronLeft /></button>
          <span className="small fw-semibold">{courante} / {dernier}</span>
          <button type="button" className="eph-btn-secondary" aria-label="Page suivante" disabled={courante >= dernier}
                  onClick={() => setPage(courante + 1)}><MdChevronRight /></button>
        </div>
      )}
    </div>
  );
}

export default function Stat_Global_Admin_Page() {
  const [filtres, setFiltres] = useState<StatGlobalFilters>({});
  const [donnees, setDonnees] = useState<StatGlobalResponse | null>(null);
  const [bergers, setBergers] = useState<Option[]>([]);
  const [departements, setDepartements] = useState<Option[]>([]);
  const [chargement, setChargement] = useState(true);
  const [exportEnCours, setExportEnCours] = useState(false);
  const [erreur, setErreur] = useState('');
  const requete = useRef(0);

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
    toutLire('/utilisateurs', { role: 'berger' }).then(setBergers).catch(() => {});
    toutLire('/departments').then(setDepartements).catch(() => {});
  }, []);
  useEffect(() => { AOS.refreshHard(); }, [donnees, chargement]);

  const datesInvalides = !!(filtres.from && filtres.to && filtres.from > filtres.to);

  useEffect(() => {
    const numero = ++requete.current;
    if (datesInvalides) { setChargement(false); return; }
    setChargement(true);
    setErreur('');
    statsGlobalService.getAll(filtres)
      .then((res) => { if (numero === requete.current) setDonnees(res); })
      .catch((e) => {
        if (numero !== requete.current) return;
        setDonnees(null);
        setErreur(e?.response?.data?.message || 'Impossible de charger les statistiques.');
      })
      .finally(() => { if (numero === requete.current) setChargement(false); });
  }, [filtres, datesInvalides]);

  const changer = (v: Partial<StatGlobalFilters>) => setFiltres((f) => ({ ...f, ...v }));

  const periodeRapide = (valeur: string) => {
    const d = new Date();
    if (!valeur) return changer({ from: undefined, to: undefined });
    const debut = valeur === 'semaine'
      ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))
      : new Date(d.getFullYear(), valeur === 'mois' ? d.getMonth() : 0, 1);
    changer({ from: iso(debut), to: iso(d) });
  };

  const basculer = (s: StatSectionKey) => {
    const actuel = filtres.sections ?? [];
    changer({ sections: actuel.includes(s) ? actuel.filter((x) => x !== s) : [...actuel, s] });
  };

  const toutSelectionner = () => {
    const toutes = SECTIONS.map(([s]) => s);
    const dejaToutes = toutes.every((s) => filtres.sections?.includes(s));
    changer({ sections: dejaToutes ? [] : toutes });
  };

  const exporterPdf = async () => {
    setExportEnCours(true);
    setErreur('');
    try {
      await statsGlobalService.exportPdf(filtres);
    } catch {
      setErreur('Export PDF impossible.');
    } finally {
      setExportEnCours(false);
    }
  };

  const sectionsEntries = Object.entries(donnees?.sections ?? {});
  const nbFiltresActifs = [
    filtres.from || filtres.to,
    filtres.berger_id,
    filtres.department_id,
    filtres.sections?.length,
  ].filter(Boolean).length;

  return (
    <div style={{ width: '100%' }}>
      <style>{`
        .sg-hero { padding: 28px; color: var(--eph-surface); border-radius: var(--eph-radius-lg);
          background: linear-gradient(120deg, var(--eph-bleu-nuit), var(--eph-violet-royal));
          border-bottom: 4px solid var(--eph-or-doux); box-shadow: var(--eph-shadow-md); }
        .sg-or { display: inline-flex; align-items: center; gap: 8px; padding: 11px 18px; border: 0;
          border-radius: var(--eph-radius-md); background: var(--eph-or-doux); color: var(--eph-bleu-nuit);
          font-weight: 700; transition: transform .2s ease, filter .2s ease; }
        .sg-or:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.05); }
        .sg-puce { padding: 6px 14px; border-radius: 99px; border: 1px solid var(--eph-border);
          background: var(--eph-surface); color: var(--eph-bleu-nuit); font-size: .85rem; font-weight: 600;
          transition: all .2s ease; text-decoration: none; }
        .sg-puce.on { background: var(--eph-violet-royal); border-color: var(--eph-violet-royal); color: #fff; }
        .sg-nav-ancre { position: sticky; top: 8px; z-index: 20; display: flex; flex-wrap: wrap; gap: 6px;
          padding: 10px 12px; border-radius: var(--eph-radius-md); background: rgba(255,255,255,.92);
          backdrop-filter: blur(8px); border: 1px solid var(--eph-border); box-shadow: var(--eph-shadow-sm); }
        .sg-chiffre { height: 100%; padding: 14px; border-radius: var(--eph-radius-md);
          background: var(--eph-surface-subtle); border-left: 4px solid var(--eph-or-doux);
          transition: transform .2s ease, box-shadow .2s ease; }
        .sg-chiffre:hover { transform: translateY(-2px); box-shadow: var(--eph-shadow-md); }
        .sg-chiffre strong { display: block; font-size: 1.8rem; color: var(--eph-bleu-nuit); }
        .sg-chiffre small { color: var(--eph-text-muted); }
        .sg-chart-box { padding: 14px; border-radius: var(--eph-radius-md);
          background: var(--eph-surface-subtle); border: 1px solid var(--eph-border); }
        .sg-legende-item { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px;
          border-radius: 999px; background: var(--eph-surface); border: 1px solid var(--eph-border); }
        .sg-puce-couleur { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .sg-table th button { border: 0; background: none; padding: 0; font-weight: 700; color: var(--eph-violet-royal); }
        .sg-barre { height: 5px; margin-top: 4px; max-width: 140px; border-radius: 99px; background: var(--eph-surface-subtle); }
        .sg-barre span { display: block; height: 100%; border-radius: 99px;
          background: linear-gradient(90deg, var(--eph-violet-royal), var(--eph-or-doux)); }
        @media (prefers-reduced-motion: reduce) {
          [data-aos] { opacity: 1 !important; transform: none !important; transition: none !important; }
        }
      `}</style>

      <Banniere3D
        chiffres={sectionsEntries[0]?.[1].chiffres}
        nbFiltres={nbFiltresActifs}
        exportEnCours={exportEnCours}
        desactive={datesInvalides}
        onExport={exporterPdf}
      />

      <div className="eph-card mb-3" data-aos="fade-up">
        <div className="row g-2">
          <div className="col-12 col-md-2">
            <select className="form-select" aria-label="Période rapide" value=""
                    onChange={(e) => periodeRapide(e.target.value === 'tout' ? '' : e.target.value)}>
              <option value="" disabled>Période rapide</option>
              <option value="semaine">Cette semaine</option>
              <option value="mois">Ce mois</option>
              <option value="annee">Cette année</option>
              <option value="tout">Tout</option>
            </select>
          </div>
          {(['from', 'to'] as const).map((champ) => (
            <div key={champ} className="col-6 col-md-2">
              <input type="date" className="form-control" aria-label={champ === 'from' ? 'Du' : 'Au'}
                     title={champ === 'from' ? 'Du' : 'Au'} value={filtres[champ] ?? ''}
                     onChange={(e) => changer({ [champ]: e.target.value || undefined })} />
            </div>
          ))}
          <div className="col-6 col-md-3">
            <select className="form-select" aria-label="Berger" value={filtres.berger_id ?? ''}
                    onChange={(e) => changer({ berger_id: e.target.value || undefined })}>
              <option value="">Tous les bergers</option>
              {bergers.map((b) => <option key={b.id} value={b.id}>{b.prenom} {b.nom}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select className="form-select" aria-label="Département" value={filtres.department_id ?? ''}
                    onChange={(e) => changer({ department_id: e.target.value || undefined })}>
              <option value="">Tous les départements</option>
              {departements.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
            </select>
          </div>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
          {SECTIONS.map(([s, nom]) => (
            <button key={s} type="button" aria-pressed={!!filtres.sections?.includes(s)}
                    className={`sg-puce ${filtres.sections?.includes(s) ? 'on' : ''}`}
                    onClick={() => basculer(s)}>{nom}</button>
          ))}
          <button type="button" className="eph-btn-secondary" onClick={toutSelectionner}>
            <MdSelectAll /> Tout / Aucun
          </button>
          <button type="button" className="eph-btn-secondary ms-auto" onClick={() => setFiltres({})}>
            <MdRestartAlt /> Réinitialiser
          </button>
        </div>
      </div>

      {!chargement && sectionsEntries.length > 1 && (
        <nav className="sg-nav-ancre mb-3" aria-label="Navigation rapide entre sections">
          <span className="small fw-bold align-self-center me-1" style={{ color: 'var(--eph-bleu-nuit)' }}>
            Sections :
          </span>
          {sectionsEntries.map(([cleSection, section]) => (
            <a key={cleSection} href={`#sec-${cleSection}`} className="sg-puce">
              {section.titre}
            </a>
          ))}
        </nav>
      )}

      {datesInvalides && <div role="alert" className="alert alert-warning">La date de début dépasse la date de fin.</div>}
      {erreur && <div role="alert" className="alert alert-danger">{erreur}</div>}

      {chargement ? (
        <div className="text-center py-5"><span className="spinner-border" style={{ color: 'var(--eph-violet-royal)' }} /></div>
      ) : (
        sectionsEntries.map(([cleSection, section], idx) => (
          <section
            key={cleSection}
            id={`sec-${cleSection}`}
            className="eph-card eph-card--gold-accent mb-3"
            data-aos="fade-up"
            data-aos-delay={String((idx % 3) * 80)}
          >
            <h2 className="fs-5 fw-bold mb-3" style={{ color: 'var(--eph-bleu-nuit)' }}>{section.titre}</h2>
            <div className="row g-2 mb-3">
              {!Array.isArray(section.chiffres) && Object.entries(section.chiffres ?? {}).map(([nom, valeur], cIdx) => (
                <div key={nom} className="col-6 col-md-4 col-xl-2" data-aos="zoom-in" data-aos-delay={String((cIdx % 6) * 40)}>
                  <div className="sg-chiffre"><strong>{valeur}</strong><small>{nom}</small></div>
                </div>
              ))}
            </div>
            <GraphiqueCirculaire chiffres={section.chiffres as ChiffresMap} />
            {section.tableaux.map((t) => <Tableau key={t.titre} tableau={t} />)}
          </section>
        ))
      )}
    </div>
  );
}