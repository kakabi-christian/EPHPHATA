import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MdBarChart, MdPictureAsPdf } from 'react-icons/md';

// Three.js ne lit pas les variables CSS : mêmes couleurs que App.css
const OR = '#D4A853';
const VIOLET = '#8B5CF6';

type Barre = { nom: string; valeur: number };

/* Une barre qui monte, et grandit quand on la vise */
function Barre3D({ x, hauteur, couleur, actif, viser }: {
  x: number; hauteur: number; couleur: string; actif: boolean; viser: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    g.scale.y = THREE.MathUtils.damp(g.scale.y, hauteur, 4, delta);
    g.scale.x = g.scale.z = THREE.MathUtils.damp(g.scale.x, actif ? 1.3 : 1, 8, delta);
  });
  return (
    <group ref={ref} position={[x, -1.4, 0]} scale={[1, 0.01, 1]}>
      <mesh position={[0, 0.5, 0]} onPointerOver={viser} onClick={viser}>
        <boxGeometry args={[0.42, 1, 0.42]} />
        <meshStandardMaterial color={couleur} metalness={0.35} roughness={0.35}
                              emissive={couleur} emissiveIntensity={actif ? 0.45 : 0.1} />
      </mesh>
    </group>
  );
}

/* Étoile dorée qui tourne */
function Etoile({ position, taille }: { position: [number, number, number]; taille: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const forme = useMemo(() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.45 : 1;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    return s;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!ref.current) return;
    ref.current.rotation.y = t * 0.9 + position[0];
    ref.current.position.y = position[1] + Math.sin(t * 1.3 + position[0]) * 0.1;
  });
  return (
    <mesh ref={ref} position={position} scale={taille}>
      <extrudeGeometry args={[forme, { depth: 0.25, bevelEnabled: false }]} />
      <meshStandardMaterial color={OR} metalness={0.45} roughness={0.3} />
    </mesh>
  );
}

/* Anneau incliné autour du graphique */
function Anneau() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.z = clock.getElapsedTime() * 0.3;
  });
  return (
    <mesh ref={ref} position={[0, -0.2, -0.8]} rotation={[0.5, 0.3, 0]}>
      <torusGeometry args={[2, 0.03, 10, 90, Math.PI * 1.7]} />
      <meshStandardMaterial color={OR} />
    </mesh>
  );
}

export default function Banniere3D({ chiffres, nbFiltres, exportEnCours, desactive, onExport }: {
  chiffres?: unknown; nbFiltres: number; exportEnCours: boolean; desactive: boolean; onExport: () => void;
}) {
  const [actif, setActif] = useState<number | null>(null);
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Jusqu'à 5 chiffres de la première section affichée
  const barres: Barre[] = Object.entries(chiffres && !Array.isArray(chiffres) ? (chiffres as object) : {})
    .map(([nom, v]) => ({ nom, valeur: Number(v) }))
    .filter((b) => Number.isFinite(b.valeur) && b.valeur >= 0)
    .slice(0, 5);
  const max = Math.max(1, ...barres.map((b) => b.valeur));
  const choisie = actif !== null ? barres[actif] : undefined;

  return (
    <div className="sg-hero sg-hero3d mb-3" data-aos="fade-down">
      <style>{`
        .sg-hero3d { position: relative; overflow: hidden; min-height: 260px; display: flex; }
        .sg-hero3d-texte { position: relative; z-index: 1; width: 52%; display: flex; flex-direction: column;
          align-items: flex-start; justify-content: center; gap: 12px; }
        .sg-hero3d-scene { position: absolute; top: 0; bottom: 0; right: 0; width: 48%; }
        @media (max-width: 767px) {
          .sg-hero3d { flex-direction: column; }
          .sg-hero3d-texte { width: 100%; }
          .sg-hero3d-scene { position: static; width: 100%; height: 200px; }
        }
      `}</style>

      <div className="sg-hero3d-texte">
        <h1 className="fs-3 fw-bold mb-0"><MdBarChart className="me-2" />Statistiques globales</h1>
        <p className="mb-0">
          Toute la plateforme, en un seul endroit.
          {nbFiltres > 0 && <span className="eph-badge-gold ms-2">{nbFiltres} filtre(s) actif(s)</span>}
        </p>
        <p className="mb-0 fw-semibold" style={{ color: OR }} aria-live="polite">
          {choisie ? `${choisie.nom} : ${choisie.valeur}` : barres.length ? 'Touchez une barre 3D' : ''}
        </p>
        <button type="button" className="sg-or" disabled={exportEnCours || desactive} onClick={onExport}>
          {exportEnCours ? <span className="spinner-border spinner-border-sm" /> : <MdPictureAsPdf />} Exporter en PDF
        </button>
      </div>

      <div className="sg-hero3d-scene" aria-hidden="true">
        <Canvas camera={{ position: [0, 0.6, 6], fov: 45 }} dpr={[1, 1.5]}
                frameloop={reduit ? 'demand' : 'always'}>
          <ambientLight intensity={1.3} />
          <directionalLight position={[3, 4, 5]} intensity={1.8} />
          <Anneau />
          {barres.map((b, i) => (
            <Barre3D key={b.nom} x={(i - (barres.length - 1) / 2) * 0.65}
                     hauteur={0.15 + (b.valeur / max) * 2.2} couleur={i % 2 ? OR : VIOLET}
                     actif={actif === i} viser={() => setActif(i)} />
          ))}
          <Etoile position={[-1.7, 1.3, 0]} taille={0.28} />
          <Etoile position={[0.2, 1.75, -0.5]} taille={0.18} />
          <Etoile position={[1.8, 1.1, 0]} taille={0.23} />
        </Canvas>
      </div>
    </div>
  );
}