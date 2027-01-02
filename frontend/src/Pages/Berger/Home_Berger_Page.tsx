import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  MdArrowForward, MdBarChart, MdTrackChanges, MdEvent, MdEventAvailable, MdFeedback, MdFlag, MdFlashOn,
  MdNotifications, MdPeople, MdPlace, MdSchedule, MdTrendingUp,
} from 'react-icons/md';
import { goalSundayService, type MonObjectif } from '../../Services/Goal_Sunday_Service';
import { authService } from '../../Services/AuthService';
import { statsService } from '../../Services/Stats';
import notificationService from '../../Services/Notification';
import type { StatsOverview } from '../../Models/Stats';
import BonneAnnee2027 from '../../Components/share/BonneAnnee2027';
//@ts-ignore
import '../../App.css';

// Three.js ne lit pas les variables CSS : mêmes couleurs que App.css
const OR = '#D4A853';
const VIOLET = '#6D28D9';

type P = [number, number, number];

/* Actions rapides du berger */
const ACTIONS = [
  { to: '/berger/availabilities', titre: 'Pointer les présences', texte: 'Qui vient dimanche ?', icone: MdEventAvailable },
  { to: '/berger/brebis', titre: 'Mes brebis', texte: 'Ajouter, appeler, écrire', icone: MdPeople },
  { to: '/berger/goals', titre: 'Mes objectifs', texte: 'Fixer et suivre', icone: MdFlag },
  { to: '/berger/stats', titre: 'Mes statistiques', texte: 'Présences et évolution', icone: MdBarChart },
  { to: '/berger/notifications', titre: 'Notifications', texte: 'Messages et rappels', icone: MdNotifications },
  { to: '/berger/feedback', titre: 'Donner mon avis', texte: 'Aidez-nous à améliorer', icone: MdFeedback },
];

/* ---------- Scène 3D ---------- */

function CroixArche({ position, echelle }: { position: P; echelle: number }) {
  const croix = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (croix.current) {
      croix.current.rotation.y = Math.sin(t * 0.5) * 0.45;
      croix.current.position.y = Math.sin(t) * 0.08;
    }
    halo.current?.scale.setScalar(1 + Math.sin(t * 1.4) * 0.04);
  });

  const or = <meshStandardMaterial color={OR} metalness={0.4} roughness={0.35} />;

  return (
    <group position={position} scale={echelle}>
      <mesh position={[0, 0.3, -0.5]}>
        <torusGeometry args={[1.9, 0.035, 12, 80, Math.PI]} />
        {or}
      </mesh>
      {[-1.9, 1.9].map((x) => (
        <mesh key={x} position={[x, -0.9, -0.5]}>
          <cylinderGeometry args={[0.035, 0.035, 2.4, 12]} />
          {or}
        </mesh>
      ))}

      <mesh ref={halo} position={[0, 0.45, -0.35]}>
        <circleGeometry args={[1.15, 48]} />
        <meshBasicMaterial color={OR} transparent opacity={0.14} depthWrite={false} />
      </mesh>

      <group ref={croix}>
        <mesh>
          <boxGeometry args={[0.28, 2.5, 0.22]} />
          {or}
        </mesh>
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[1.45, 0.28, 0.22]} />
          {or}
        </mesh>
      </group>
    </group>
  );
}

function Bougie({ position, echelle }: { position: P; echelle: number }) {
  const flamme = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    flamme.current?.scale.set(0.07, 0.14 + Math.sin(t * 11 + position[0] * 5) * 0.015, 0.07);
  });
  return (
    <group position={position} scale={echelle}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.08, 0.09, 0.5, 16]} />
        <meshStandardMaterial color="#F3E9D2" />
      </mesh>
      <mesh ref={flamme} position={[0, 0.64, 0]} scale={[0.07, 0.14, 0.07]}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial color="#FFB43A" />
      </mesh>
      <mesh position={[0, 0.64, 0]}>
        <sphereGeometry args={[0.26, 16, 16]} />
        <meshBasicMaterial color={OR} transparent opacity={0.2} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Colombe({ depart, hauteur, vitesse, largeur }: {
  depart: number; hauteur: number; vitesse: number; largeur: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const aileAvant = useRef<THREE.Mesh>(null);
  const aileArriere = useRef<THREE.Mesh>(null);
  const aile = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.3, 0);
    s.quadraticCurveTo(-0.35, 0.55, -0.6, 0.85);
    s.quadraticCurveTo(0.1, 0.6, 0.25, 0);
    return s;
  }, []);

  useFrame(({ clock }) => {
    if (!ref.current || !aileAvant.current || !aileArriere.current) return;
    const t = clock.getElapsedTime();
    const trajet = largeur + 2;
    ref.current.position.x = ((t * vitesse + depart) % trajet) - trajet / 2;
    ref.current.position.y = hauteur + Math.sin(t * 1.5 + depart) * 0.2;
    const battement = 0.55 + Math.sin(t * 6 + depart) * 0.55;
    aileAvant.current.rotation.x = battement;
    aileArriere.current.rotation.x = -battement;
  });

  const blanc = <meshBasicMaterial color="#FBF3E1" side={THREE.DoubleSide} />;

  return (
    <group ref={ref} scale={0.45}>
      <mesh scale={[0.55, 0.2, 0.18]}>
        <sphereGeometry args={[1, 20, 16]} />
        {blanc}
      </mesh>
      <mesh position={[0.55, 0.15, 0]}>
        <sphereGeometry args={[0.15, 16, 16]} />
        {blanc}
      </mesh>
      <mesh position={[-0.65, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.18, 0.45, 3]} />
        {blanc}
      </mesh>
      <mesh ref={aileAvant} position={[0, 0.05, 0.1]}>
        <shapeGeometry args={[aile]} />
        {blanc}
      </mesh>
      <mesh ref={aileArriere} position={[0.12, 0.05, -0.1]}>
        <shapeGeometry args={[aile]} />
        {blanc}
      </mesh>
    </group>
  );
}

function Lueurs({ nombre, largeur, hauteur }: { nombre: number; largeur: number; hauteur: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(nombre * 3);
    for (let i = 0; i < nombre; i++) {
      arr[i * 3] = (Math.random() - 0.5) * largeur;
      arr[i * 3 + 1] = (Math.random() - 0.5) * hauteur;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }
    return arr;
  }, [nombre, largeur, hauteur]);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const attr = ref.current.geometry.attributes.position;
    for (let i = 0; i < nombre; i++) {
      const y = attr.getY(i) + delta * 0.3;
      attr.setY(i, y > hauteur / 2 ? -hauteur / 2 : y);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry key={`${largeur}-${hauteur}`}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={OR} size={0.06} transparent opacity={0.75} />
    </points>
  );
}

function Scene() {
  const { viewport, size } = useThree();
  const { width: w, height: h } = viewport;
  const large = size.width >= 600;
  const e = large ? Math.min(1, w / 12) : 0.42;
  const x = large ? w * 0.29 : w * 0.25;
  const y = large ? 0 : h * 0.22;

  return (
    <>
      <ambientLight intensity={1.4} />
      <directionalLight position={[3, 4, 5]} intensity={1.8} />
      <pointLight position={[x, y, 2]} color={VIOLET} intensity={12} />

      <CroixArche position={[x, y, 0]} echelle={e} />
      {large && [-2.6, -2.1, 2.1, 2.6].map((d, i) => (
        <Bougie key={d} position={[x + d * e, -h / 2 + 0.25, 0]} echelle={e * (i === 0 || i === 3 ? 0.8 : 1)} />
      ))}

      <Colombe depart={2} hauteur={h * 0.36} vitesse={0.8} largeur={w} />
      <Colombe depart={9} hauteur={h * 0.26} vitesse={0.55} largeur={w} />
      <Lueurs nombre={large ? 80 : 35} largeur={w} hauteur={h} />
    </>
  );
}

/* ---------- Page ---------- */

const enDate = (date: string) => new Date(`${date.slice(0, 10)}T00:00:00`);

const dateLongue = (date: Date) => {
  const texte = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
};

const dansCombien = (date: string) => {
  const aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);
  const jours = Math.round((enDate(date).getTime() - aujourdhui.getTime()) / 86400000);
  if (jours === 0) return "Aujourd'hui";
  return jours === 1 ? 'Demain' : `Dans ${jours} jours`;
};

/* ---------- Objectifs du culte ---------- */

const debutCulte = (o: MonObjectif) => {
  const date = enDate(o.sunday_service.service_date);
  const [h, m] = (o.sunday_service.start_time ?? '00:00').split(':').map(Number);
  date.setHours(h, m);
  return date;
};

const humeur = (taux: number, joursRestants: number, passe: boolean) => {
  if (taux >= 100) return { sticker: '🥳', texte: 'Objectif atteint, bravo !', couleur: '#047857' };
  if (passe) return { sticker: '😢', texte: 'Objectif manqué. On se rattrape dimanche !', couleur: '#B91C1C' };
  if (taux >= 70) return { sticker: '😄', texte: 'Tu y es presque !', couleur: '#047857' };
  if (taux >= 40) return { sticker: '🙂', texte: 'Bon début, continue !', couleur: 'var(--eph-violet-royal)' };
  if (joursRestants <= 2) return { sticker: '😠', texte: 'Le culte approche, appelle tes brebis !', couleur: '#B91C1C' };
  return { sticker: '😟', texte: 'Il est temps de contacter tes brebis.', couleur: '#B45309' };
};

function Rebours({ fin, heureConnue }: { fin: Date; heureConnue: boolean }) {
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useEffect(() => {
    const minuteur = window.setInterval(() => setMaintenant(Date.now()), 1000);
    return () => window.clearInterval(minuteur);
  }, []);

  const reste = Math.floor((fin.getTime() - maintenant) / 1000);
  if (reste <= 0) return <p className="small fw-bold mb-0">{heureConnue ? 'Le culte a commencé' : "C'est aujourd'hui"}</p>;

  const cases: [number, string][] = [
    [Math.floor(reste / 86400), 'jours'],
    [Math.floor(reste / 3600) % 24, 'h'],
    [Math.floor(reste / 60) % 60, 'min'],
    [reste % 60, 's'],
  ];

  return (
    <div className="ha-rebours">
      {cases.map(([valeur, unite]) => (
        <div key={unite}><strong>{String(valeur).padStart(2, '0')}</strong><small>{unite}</small></div>
      ))}
    </div>
  );
}

function ObjectifsCulte() {
  const [objectifs, setObjectifs] = useState<MonObjectif[] | null | undefined>(undefined);

  useEffect(() => {
    const lire = () => {
      goalSundayService.getMine()
        .then(setObjectifs)
        .catch(() => setObjectifs((avant) => avant ?? null));
    };
    lire();
    window.addEventListener('focus', lire);
    return () => window.removeEventListener('focus', lire);
  }, []);

  useEffect(() => { AOS.refreshHard(); }, [objectifs]);

  const aujourdhui = new Date().toLocaleDateString('fr-CA');
  const jour = (o: MonObjectif) => o.sunday_service.service_date.slice(0, 10);
  const aVenir = (objectifs ?? []).filter((o) => jour(o) >= aujourdhui).sort((a, b) => jour(a).localeCompare(jour(b)));
  const passes = (objectifs ?? []).filter((o) => jour(o) < aujourdhui).sort((a, b) => jour(b).localeCompare(jour(a)));
  const taux = (o: MonObjectif) => Math.round((o.present_count * 100) / Math.max(o.count_per_berger, 1));

  const cultesAffiches = [
    ...aVenir.slice(0, 5),
    ...passes.slice(0, Math.max(0, 5 - Math.min(aVenir.length, 5))),
  ];
  const passesAffiches = cultesAffiches.filter((o) => jour(o) < aujourdhui);

  return (
    <div className="eph-card eph-card--gold-accent" data-aos="fade-up">
      <h2 className="fs-5 fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: 'var(--eph-bleu-nuit)' }}>
        <MdTrackChanges color={VIOLET} /> Objectifs du culte
      </h2>

      {objectifs === undefined ? (
        <span className="spinner-border spinner-border-sm" style={{ color: 'var(--eph-violet-royal)' }} />
      ) : objectifs === null ? (
        <p className="mb-0">Impossible de charger les objectifs.</p>
      ) : cultesAffiches.length === 0 ? (
        <p className="mb-0">Aucun objectif pour les cultes.</p>
      ) : (
        aVenir.slice(0, 5).map((o, i) => {
          const avancement = taux(o);
          const manque = Math.max(o.count_per_berger - o.present_count, 0);
          const etat = humeur(avancement, Math.ceil((debutCulte(o).getTime() - Date.now()) / 86400000), false);
          return (
            <div key={o.id} className="ha-objectif">
              <div className="d-flex align-items-center gap-3">
                <span key={etat.sticker} className="ha-sticker" role="img" aria-label={etat.texte}>{etat.sticker}</span>
                <div className="min-w-0">
                  <strong className="d-block" style={{ color: 'var(--eph-bleu-nuit)' }}>
                    {dateLongue(enDate(o.sunday_service.service_date))}
                  </strong>
                  <small className="fw-bold" style={{ color: etat.couleur }}>{etat.texte}</small>
                </div>
              </div>

              <p className="small my-2">
                On t’attend avec <strong>{o.count_per_berger} brebis</strong> (objectif de l’église : {o.target_count}).
              </p>

              <div className="ha-barre"><span style={{ width: `${Math.min(avancement, 100)}%` }} /></div>
              <div className="d-flex justify-content-between small mb-2">
                <span>{o.present_count} / {o.count_per_berger} {manque > 0 && `· encore ${manque}`}</span>
                <strong>{avancement} %</strong>
              </div>

              {i === 0 && <Rebours fin={debutCulte(o)} heureConnue={Boolean(o.sunday_service.start_time)} />}
            </div>
          );
        })
      )}

      {passesAffiches.length > 0 && (
        <>
          <h3 className="fs-6 fw-bold mt-3 mb-2" style={{ color: 'var(--eph-bleu-nuit)' }}>Cultes passés</h3>
          {passesAffiches.map((o) => {
            const etat = humeur(taux(o), 0, true);
            return (
              <div key={o.id} className="d-flex align-items-center gap-2 small mb-1">
                <span className="fs-5" role="img" aria-label={etat.texte}>{etat.sticker}</span>
                <span className="flex-grow-1">{enDate(o.sunday_service.service_date).toLocaleDateString('fr-FR')}</span>
                <strong style={{ color: etat.couleur }}>{o.present_count} / {o.count_per_berger} ({taux(o)} %)</strong>
              </div>
            );
          })}
        </>
      )}

      <Link to="/berger/availabilities" className="eph-btn-primary w-100 justify-content-center mt-3 text-decoration-none">
        <MdEventAvailable /> Pointer les présences
      </Link>
    </div>
  );
}

export default function Home_Berger_Page() {
  const utilisateur = authService.getStoredUser();
  const [stats, setStats] = useState<StatsOverview | null | undefined>(undefined);
  const [nonLues, setNonLues] = useState(0);
  const animationReduite = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const maintenant = new Date();
  const salut = maintenant.getHours() >= 18 || maintenant.getHours() < 5 ? 'Bonsoir' : 'Bonjour';

  useEffect(() => { AOS.init({ duration: 800, once: true }); }, []);
  useEffect(() => { AOS.refreshHard(); }, [stats]);

  useEffect(() => {
    statsService.getOverview({ period: 'month' }).then(setStats).catch(() => setStats(null));

    const lireNonLues = () => {
      notificationService.getUnreadCount().then(setNonLues).catch(() => {});
    };
    lireNonLues();
    window.addEventListener('notifications:read', lireNonLues);
    return () => window.removeEventListener('notifications:read', lireNonLues);
  }, []);

  const prochain = stats?.cultes.prochain;
  const total = stats?.brebis.total ?? 0;
  const pointees = prochain?.brebis_pointees ?? 0;
  const attente = <span className="spinner-border spinner-border-sm" style={{ color: 'var(--eph-violet-royal)' }} />;

  const chiffres = [
    { titre: 'Mes brebis', valeur: stats?.brebis.total, detail: `${stats?.brebis.nouvelles ?? 0} nouvelle(s) ce mois`, icone: MdPeople },
    { titre: 'Présence ce mois', valeur: stats && `${stats.presences.taux_presence} %`, detail: `${stats?.presences.present ?? 0} présence(s)`, icone: MdTrendingUp },
    { titre: 'Objectifs en cours', valeur: stats?.objectifs.en_cours, detail: `${stats?.objectifs.atteints ?? 0} atteint(s) ce mois`, icone: MdFlag },
  ];

  return (
    <div style={{ width: '100%', maxWidth: '100%' }}>
      <style>{`
        @import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@700&display=swap");
        .ha-grille { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; }
        .ha-grille > * { min-width: 0; }
        @media (min-width: 1200px) { .ha-grille { grid-template-columns: minmax(0, 2fr) minmax(320px, 1fr); } }
        .ha-gauche { display: flex; flex-direction: column; gap: 16px; min-width: 0; }

        .ha-hero { position: relative; min-height: 420px; overflow: hidden; color: #fff;
          border-radius: var(--eph-radius-lg); border-bottom: 4px solid var(--eph-or-doux);
          background: linear-gradient(135deg, var(--eph-bleu-nuit) 35%, var(--eph-violet-royal)); }
        .ha-scene { position: absolute; inset: 0; pointer-events: none; }
        .ha-texte { position: relative; display: flex; flex-direction: column; justify-content: center;
          align-items: flex-start; min-height: 420px; max-width: 60%; padding: 32px; }
        .ha-titre { font-family: "Cormorant Garamond", Georgia, serif; font-weight: 700; line-height: 1.05;
          font-size: clamp(2.4rem, 5vw, 3.8rem); overflow-wrap: anywhere; }
        .ha-titre span { color: var(--eph-or-doux); }
        .ha-bouton { display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px; font-weight: 700;
          text-decoration: none; border-radius: var(--eph-radius-md, 12px);
          background: var(--eph-or-doux); color: var(--eph-bleu-nuit); transition: transform .2s; }
        .ha-bouton:hover { transform: translateY(-2px); color: var(--eph-bleu-nuit); }
        @media (max-width: 599px) {
          .ha-hero { min-height: 330px; }
          .ha-texte { max-width: 100%; min-height: 330px; justify-content: flex-end; padding: 20px;
            background: linear-gradient(to top, rgba(23, 37, 84, 0.86) 0%, rgba(23, 37, 84, 0.35) 60%, transparent 100%); }
          .ha-titre { font-size: clamp(2rem, 8vw, 2.6rem); }
          .ha-bouton { width: 100%; justify-content: center; }
        }

        .ha-infos { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); }
        .ha-nombre { font-size: 1.8rem; font-weight: 800; line-height: 1.1; color: var(--eph-bleu-nuit); }
        .ha-barre { height: 8px; margin-bottom: 6px; border-radius: 99px; overflow: hidden; background: var(--eph-surface-subtle); }
        .ha-barre span { display: block; height: 100%;
          background: linear-gradient(90deg, var(--eph-violet-royal), var(--eph-or-doux)); }

        .ha-objectif { padding: 12px; margin-bottom: 10px; border: 1px solid var(--eph-border);
          border-radius: var(--eph-radius-lg); }
        .ha-sticker { font-size: 2.6rem; line-height: 1; flex-shrink: 0; animation: ha-saut 1.6s ease-in-out infinite; }
        @keyframes ha-saut { 50% { transform: translateY(-6px) rotate(6deg); } }
        @media (prefers-reduced-motion: reduce) { .ha-sticker { animation: none; } }
        .ha-rebours { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; text-align: center; }
        .ha-rebours div { padding: 6px 2px; border-radius: var(--eph-radius-sm);
          background: var(--eph-bleu-nuit); color: var(--eph-or-doux); min-width: 0; }
        .ha-rebours strong { display: block; font-size: clamp(1rem, 4vw, 1.3rem); line-height: 1.1; }
        .ha-rebours small { color: #fff; font-size: .68rem; }

        .ha-actions-grille { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); margin-top: 12px; }
        .ha-action { display: flex; align-items: center; gap: 12px; height: 100%; padding: 13px;
          text-decoration: none; border: 1px solid var(--eph-border); border-radius: var(--eph-radius-lg);
          transition: border-color .2s, box-shadow .2s, transform .2s; min-width: 0; }
        .ha-action:hover { border-color: var(--eph-or-doux); box-shadow: var(--eph-shadow-md, 0 8px 20px rgba(23,37,84,.12));
          transform: translateY(-2px); }
        .ha-icone { width: 46px; height: 46px; flex-shrink: 0; display: grid; place-items: center; font-size: 1.4rem;
          border-radius: 50%; background: var(--eph-bleu-nuit); color: var(--eph-or-doux); }
        .ha-action:hover .ha-icone { background: var(--eph-violet-royal); color: #fff; }
      `}</style>

      {/* BONNE ANNÉE + FEUX D'ARTIFICE */}
      <BonneAnnee2027 prenom={utilisateur?.prenom} />

      <div className="ha-grille">
        <div className="ha-gauche">
          {/* ACCUEIL */}
          <section className="ha-hero" data-aos="fade-up">
            <div className="ha-scene" aria-hidden="true">
              <Canvas camera={{ position: [0, 0, 8], fov: 50 }} dpr={[1, 1.5]}
                      frameloop={animationReduite ? 'demand' : 'always'} style={{ pointerEvents: 'none' }}>
                <Scene />
              </Canvas>
            </div>
            <div className="ha-texte">
              <p className="mb-2 small fw-semibold" style={{ color: 'var(--eph-or-doux)' }}>{dateLongue(maintenant)}</p>
              <h1 className="ha-titre mb-3">
                {salut}<br /><span>{utilisateur?.prenom ?? 'et bienvenue'}</span>
              </h1>
              <p className="mb-4">« Éphphatha, c’est-à-dire, ouvre-toi. » <small>(Marc 7:34)</small></p>
              <Link to="/berger/availabilities" className="ha-bouton"><MdEventAvailable /> Pointer les présences</Link>
            </div>
          </section>

          {/* MES CHIFFRES */}
          <div className="ha-infos">
            {chiffres.map(({ titre, valeur, detail, icone: Icone }, i) => (
              <div key={titre} className="eph-card eph-card--gold-accent d-flex align-items-center gap-3"
                   data-aos="fade-up" data-aos-delay={i * 100}>
                <span className="ha-icone"><Icone /></span>
                <div className="min-w-0">
                  <div className="ha-nombre">{stats === undefined ? attente : valeur ?? '—'}</div>
                  <strong className="d-block small" style={{ color: 'var(--eph-bleu-nuit)' }}>{titre}</strong>
                  {stats && <small style={{ color: 'var(--eph-text-muted)' }}>{detail}</small>}
                </div>
              </div>
            ))}
          </div>

          {/* PROCHAIN CULTE */}
          <div className="eph-card eph-card--gold-accent" data-aos="fade-up">
            <h2 className="fs-6 fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: 'var(--eph-bleu-nuit)' }}>
              <MdEvent color={VIOLET} /> Prochain culte
            </h2>
            {stats === undefined ? attente : !prochain ? (
              <p className="mb-0">{stats ? 'Aucun culte programmé pour le moment.' : 'Informations indisponibles.'}</p>
            ) : (
              <>
                <span className="eph-badge-gold">{dansCombien(prochain.date)}</span>
                <p className="fw-bold mt-2 mb-1">{dateLongue(enDate(prochain.date))}</p>
                <div className="small mb-3" style={{ color: 'var(--eph-text-muted)' }}>
                  {prochain.start_time && <span className="me-3"><MdSchedule /> {prochain.start_time.slice(0, 5)}</span>}
                  <MdPlace /> {prochain.location}
                </div>
                <div className="ha-barre">
                  <span style={{ width: `${total ? Math.min(100, (pointees / total) * 100) : 0}%` }} />
                </div>
                <small>{pointees} brebis pointée(s) sur {total}</small>
              </>
            )}
          </div>

          {/* ACTIONS RAPIDES */}
          <div className="eph-card" data-aos="fade-up">
            <h2 className="fs-5 fw-bold mb-1 d-flex align-items-center gap-2" style={{ color: 'var(--eph-bleu-nuit)' }}>
              <MdFlashOn color={OR} /> Actions rapides
            </h2>
            <div className="ha-actions-grille">
              {ACTIONS.map(({ to, titre, texte, icone: Icone }) => (
                <Link key={to} to={to} className="ha-action">
                  <span className="ha-icone"><Icone /></span>
                  <span className="flex-grow-1 min-w-0">
                    <strong className="d-block text-truncate" style={{ color: 'var(--eph-bleu-nuit)' }}>{titre}</strong>
                    <small className="d-block text-truncate" style={{ color: 'var(--eph-text-muted)' }}>{texte}</small>
                  </span>
                  {to === '/berger/notifications' && nonLues > 0 && (
                    <span className="eph-badge-gold fw-bold" aria-label={`${nonLues} non lues`}>{nonLues > 99 ? '99+' : nonLues}</span>
                  )}
                  <MdArrowForward color={VIOLET} />
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* COLONNE DROITE */}
        <aside className="ha-gauche">
          <ObjectifsCulte />
        </aside>
      </div>
    </div>
  );
}