import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  MdArrowForward, MdBarChart, MdChurch, MdEvent, MdFlashOn, MdGroups, MdHowToReg,
  MdNotifications, MdPeople, MdPlace, MdPublic, MdSchedule,
} from 'react-icons/md';
import api from '../../Services/api';
import { authService } from '../../Services/AuthService';
import { serviceAttendanceService } from '../../Services/Service_Attendance';
import type { ServiceAttendance } from '../../Models/Service_Attendance';
import BonneAnnee2027 from '../../Components/share/BonneAnnee2027';
//@ts-ignore
import '../../App.css';

// Three.js ne lit pas les variables CSS : mêmes couleurs que App.css
const OR = '#D4A853';
const VIOLET = '#6D28D9';

type P = [number, number, number];
type Culte = { id: number; service_date: string; start_time: string | null; location: string; status: string };

/* Actions rapides : les pages les plus utilisées */
const ACTIONS = [
  { to: '/admin/service-attendance', titre: 'Compter les présents', texte: 'Effectif du culte, heure par heure', icone: MdHowToReg },
  { to: '/admin/sundays', titre: 'Programmer un culte', texte: 'Cultes du dimanche', icone: MdChurch },
  { to: '/admin/users', titre: 'Gérer les bergers', texte: 'Ajouter ou modifier un compte', icone: MdPeople },
  { to: '/admin/sheep-global', titre: 'Toutes les brebis', texte: 'Rechercher, appeler, exporter', icone: MdPublic },
  { to: '/admin/notifications', titre: 'Envoyer un message', texte: 'À un berger ou à tous', icone: MdNotifications },
  { to: '/admin/ranking-berger', titre: 'Classement des bergers', texte: 'Féliciter et encourager', icone: MdBarChart },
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
      <Lueurs nombre={large ? 80 : 32} largeur={w} hauteur={h} />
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

export default function Home_Admin_Page() {
  const utilisateur = authService.getStoredUser();
  const [prochain, setProchain] = useState<Culte | null | undefined>(undefined);
  const [dernier, setDernier] = useState<ServiceAttendance | null | undefined>(undefined);

  const animationReduite = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const maintenant = new Date();
  const salut = maintenant.getHours() >= 18 || maintenant.getHours() < 5 ? 'Bonsoir' : 'Bonjour';

  useEffect(() => { AOS.init({ duration: 800, once: true }); }, []);
  useEffect(() => { AOS.refreshHard(); }, [prochain, dernier]);

  useEffect(() => {
    const lireProchainCulte = async () => {
      let cultes: Culte[] = [];
      let page = 1;
      let derniere = 1;
      do {
        const { data } = await api.get('/sunday-services', { params: { per_page: 100, page } });
        cultes = cultes.concat(Array.isArray(data) ? data : data.data);
        derniere = data.last_page ?? data.meta?.last_page ?? 1;
        page++;
      } while (page <= derniere);

      const aujourdhui = new Date().toLocaleDateString('fr-CA');
      const aVenir = cultes
        .filter((c) => c.status === 'scheduled' && c.service_date.slice(0, 10) >= aujourdhui)
        .sort((a, b) => a.service_date.localeCompare(b.service_date));
      setProchain(aVenir[0] ?? null);
    };

    lireProchainCulte().catch(() => setProchain(null));
    serviceAttendanceService
      .getAll({ sort: 'service_date', direction: 'desc', per_page: 1 })
      .then((res) => setDernier(res.data[0] ?? null))
      .catch(() => setDernier(null));
  }, []);

  const attente = <span className="spinner-border spinner-border-sm" style={{ color: 'var(--eph-violet-royal)' }} />;

  return (
    <div style={{ width: '100%' }}>
      <BonneAnnee2027 prenom={utilisateur?.prenom} />
      <style>{`
        @import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@700&display=swap");
        .ha-grille { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
        .ha-grille > * { min-width: 0; }
        @media (min-width: 1200px) { .ha-grille { grid-template-columns: minmax(0, 2fr) minmax(320px, 1fr); } }
        .ha-gauche { display: flex; flex-direction: column; gap: 16px; min-width: 0; }

        .ha-hero { position: relative; flex: 1; min-height: 360px; overflow: hidden; color: #fff;
          border-radius: var(--eph-radius-lg); border-bottom: 4px solid var(--eph-or-doux);
          background: linear-gradient(135deg, var(--eph-bleu-nuit) 35%, var(--eph-violet-royal)); }
        .ha-hero::after { content: ""; position: absolute; inset: 0; pointer-events: none;
          background: linear-gradient(to top, rgba(15, 23, 42, 0.72) 0%, rgba(15, 23, 42, 0.12) 60%, transparent 100%); }
        .ha-scene { position: absolute; inset: 0; pointer-events: none; }
        .ha-texte { position: relative; z-index: 1; display: flex; flex-direction: column; justify-content: flex-end;
          align-items: flex-start; min-height: 360px; max-width: 100%; padding: 20px; }
        .ha-titre { font-family: "Cormorant Garamond", Georgia, serif; font-weight: 700; line-height: 1.05;
          font-size: clamp(2rem, 6.5vw, 3.8rem); overflow-wrap: anywhere; }
        .ha-titre span { color: var(--eph-or-doux); }
        .ha-bouton { display: inline-flex; align-items: center; gap: 8px; padding: 11px 18px; font-weight: 700;
          text-decoration: none; border-radius: var(--eph-radius-md, 12px);
          background: var(--eph-or-doux); color: var(--eph-bleu-nuit); transition: transform .2s; }
        .ha-bouton:hover { transform: translateY(-2px); color: var(--eph-bleu-nuit); }

        @media (min-width: 600px) {
          .ha-hero { min-height: 420px; }
          .ha-hero::after { background: linear-gradient(90deg, rgba(15, 23, 42, 0.55) 0%, rgba(15, 23, 42, 0.1) 70%, transparent 100%); }
          .ha-texte { justify-content: center; min-height: 420px; max-width: 62%; padding: 32px; }
        }

        .ha-infos { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); }
        .ha-nombre { font-size: clamp(2rem, 5vw, 2.6rem); font-weight: 800; line-height: 1; color: var(--eph-bleu-nuit); }

        .ha-action { display: flex; align-items: center; gap: 12px; padding: 12px; margin-top: 10px;
          text-decoration: none; border: 1px solid var(--eph-border); border-radius: var(--eph-radius-lg);
          transition: border-color .2s, box-shadow .2s, transform .2s; }
        .ha-action:hover { border-color: var(--eph-or-doux); box-shadow: var(--eph-shadow-md, 0 8px 20px rgba(23,37,84,.12));
          transform: translateX(4px); }
        .ha-icone { width: 42px; height: 42px; flex-shrink: 0; display: grid; place-items: center; font-size: 1.3rem;
          border-radius: 50%; background: var(--eph-bleu-nuit); color: var(--eph-or-doux); }
        .ha-action:hover .ha-icone { background: var(--eph-violet-royal); color: #fff; }
      `}</style>

      <div className="ha-grille">
        <div className="ha-gauche">
          {/* ACCUEIL */}
          <section className="ha-hero" data-aos="fade-up">
            <div className="ha-scene" aria-hidden="true">
              <Canvas
                camera={{ position: [0, 0, 8], fov: 50 }}
                dpr={[1, 1.5]}
                frameloop={animationReduite ? 'demand' : 'always'}
                style={{ pointerEvents: 'none' }}
              >
                <Scene />
              </Canvas>
            </div>
            <div className="ha-texte">
              <p className="mb-2 small fw-semibold" style={{ color: 'var(--eph-or-doux)' }}>{dateLongue(maintenant)}</p>
              <h1 className="ha-titre mb-3">
                {salut}<br /><span>{utilisateur?.prenom ?? 'et bienvenue'}</span>
              </h1>
              <p className="mb-4 small">« Éphphatha, c’est-à-dire, ouvre-toi. » <small>(Marc 7:34)</small></p>
              <Link to="/admin/stats" className="ha-bouton"><MdBarChart /> Voir les statistiques</Link>
            </div>
          </section>

          {/* PROCHAIN CULTE ET DERNIER COMPTAGE */}
          <div className="ha-infos">
            <div className="eph-card eph-card--gold-accent" data-aos="fade-up" data-aos-delay="100">
              <h2 className="fs-6 fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: 'var(--eph-bleu-nuit)' }}>
                <MdEvent color={VIOLET} /> Prochain culte
              </h2>
              {prochain === undefined ? attente : prochain === null ? (
                <p className="mb-0 small">
                  Aucun culte programmé. <Link to="/admin/sundays">En programmer un</Link>
                </p>
              ) : (
                <>
                  <span className="eph-badge-gold">{dansCombien(prochain.service_date)}</span>
                  <p className="fw-bold mt-2 mb-1">{dateLongue(enDate(prochain.service_date))}</p>
                  <div className="small d-flex flex-wrap align-items-center gap-2" style={{ color: 'var(--eph-text-muted)' }}>
                    {prochain.start_time && (
                      <span className="d-inline-flex align-items-center gap-1">
                        <MdSchedule /> {prochain.start_time.slice(0, 5)}
                      </span>
                    )}
                    <span className="d-inline-flex align-items-center gap-1">
                      <MdPlace /> {prochain.location}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="eph-card eph-card--gold-accent" data-aos="fade-up" data-aos-delay="200">
              <h2 className="fs-6 fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: 'var(--eph-bleu-nuit)' }}>
                <MdGroups color={VIOLET} /> Dernier comptage
              </h2>
              {dernier === undefined ? attente : dernier === null ? (
                <p className="mb-0 small">
                  Aucun comptage pour l’instant. <Link to="/admin/service-attendance">Ajouter</Link>
                </p>
              ) : (
                <div className="d-flex flex-wrap align-items-end gap-3">
                  <span className="ha-nombre">{dernier.present_count}</span>
                  <div className="small" style={{ color: 'var(--eph-text-muted)' }}>
                    présents à {dernier.counted_at.slice(0, 5)}<br />
                    {dateLongue(enDate(dernier.sunday_service.service_date))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ACTIONS RAPIDES */}
        <aside className="eph-card" data-aos="fade-up">
          <h2 className="fs-5 fw-bold mb-1 d-flex align-items-center gap-2" style={{ color: 'var(--eph-bleu-nuit)' }}>
            <MdFlashOn color={OR} /> Actions rapides
          </h2>
          {ACTIONS.map(({ to, titre, texte, icone: Icone }) => (
            <Link key={to} to={to} className="ha-action">
              <span className="ha-icone"><Icone /></span>
              <span className="flex-grow-1" style={{ minWidth: 0 }}>
                <strong className="d-block text-truncate" style={{ color: 'var(--eph-bleu-nuit)' }}>{titre}</strong>
                <small className="d-block text-truncate" style={{ color: 'var(--eph-text-muted)' }}>{texte}</small>
              </span>
              <MdArrowForward color={VIOLET} style={{ flexShrink: 0 }} />
            </Link>
          ))}
        </aside>
      </div>
    </div>
  );
}