import React, { useState, useEffect, useRef, useMemo } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { MdEmail, MdLock, MdArrowForward, MdErrorOutline, MdCheckCircleOutline } from "react-icons/md";
//@ts-ignore
import AOS from "aos";
// @ts-ignore
import "aos/dist/aos.css";
// @ts-ignore
import "../../App.css";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { authService } from "../../Services/AuthService";
// @ts-ignore
import "../../Styles/LoginContent.css";
import logo from "../../assets/Logo-app.png";

const OR = "#D4A853";
const BLEU = "#172554";
type P = [number, number, number];

/* ---------- Croix ---------- */
function Croix({ position, couleur, echelle }: { position: P; couleur: string; echelle: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = Math.sin(t * 0.5) * 0.4;
    ref.current.position.y = position[1] + Math.sin(t) * 0.1;
  });
  return (
    <group ref={ref} position={position} scale={echelle}>
      <mesh>
        <boxGeometry args={[0.32, 2.6, 0.24]} />
        <meshStandardMaterial color={couleur} metalness={0.35} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.6, 0.32, 0.24]} />
        <meshStandardMaterial color={couleur} metalness={0.35} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.5, -0.2]}>
        <torusGeometry args={[1.2, 0.015, 12, 80]} />
        <meshBasicMaterial color={OR} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

/* ---------- Colombe ---------- */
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

  return (
    <group ref={ref} scale={0.55}>
      <mesh scale={[0.55, 0.2, 0.18]}>
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial color={OR} />
      </mesh>
      <mesh position={[0.55, 0.15, 0]}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial color={OR} />
      </mesh>
      <mesh position={[-0.65, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.18, 0.45, 3]} />
        <meshStandardMaterial color={OR} />
      </mesh>
      <mesh ref={aileAvant} position={[0, 0.05, 0.1]}>
        <shapeGeometry args={[aile]} />
        <meshBasicMaterial color={OR} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={aileArriere} position={[0.12, 0.05, -0.1]}>
        <shapeGeometry args={[aile]} />
        <meshBasicMaterial color={OR} side={THREE.DoubleSide} transparent opacity={0.65} />
      </mesh>
    </group>
  );
}

/* ---------- Lueurs qui montent ---------- */
function Lueurs({ nombre, largeur, hauteur, vitesse, taille }: {
  nombre: number; largeur: number; hauteur: number; vitesse: number; taille: number;
}) {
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
      const y = attr.getY(i) + delta * vitesse;
      attr.setY(i, y > hauteur / 2 ? -hauteur / 2 : y);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={OR} size={taille} transparent opacity={0.75} />
    </points>
  );
}

/* ---------- Membre : segment arrondi entre deux points ---------- */
function Membre({ de, a, r, couleur }: { de: P; a: P; r: number; couleur: string }) {
  const dir = new THREE.Vector3(...a).sub(new THREE.Vector3(...de));
  const longueur = dir.length();
  const milieu = new THREE.Vector3(...de).addScaledVector(dir, 0.5);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return (
    <mesh position={milieu} quaternion={rotation}>
      <capsuleGeometry args={[r, longueur, 6, 16]} />
      <meshStandardMaterial color={couleur} roughness={0.7} emissive={couleur} emissiveIntensity={0.08} />
    </mesh>
  );
}

/* ---------- Fidèle : marche, s'agenouille et prie ---------- */
const calme = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const lisse = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;

function Bougie({ position, echelle, allumage }: { position: P; echelle: number; allumage: number }) {
  const flamme = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!flamme.current) return;
    const t = clock.getElapsedTime();
    const on = calme() ? 1 : lisse(t, allumage, allumage + 0.8);
    flamme.current.scale.setScalar(on * (1 + Math.sin(t * 11 + position[0]) * 0.08));
  });
  return (
    <group position={position} scale={echelle}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.07, 0.08, 0.5, 16]} />
        <meshStandardMaterial color="#F3E9D2" />
      </mesh>
      <group ref={flamme} position={[0, 0.62, 0]}>
        <mesh scale={[0.06, 0.12, 0.06]}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshBasicMaterial color="#FFB43A" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.24, 16, 16]} />
          <meshBasicMaterial color={OR} transparent opacity={0.2} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function Fidele({ position, echelle, sens, robe, delai, foulard }: {
  position: P; echelle: number; sens: 1 | -1; robe: string; delai: number; foulard?: string;
}) {
  const jupe = useRef<THREE.Group>(null);
  const racine = useRef<THREE.Group>(null);
  const bassin = useRef<THREE.Group>(null);
  const tete = useRef<THREE.Group>(null);
  const cuisses = useRef<(THREE.Group | null)[]>([]);
  const tibias = useRef<(THREE.Group | null)[]>([]);
  const bras = useRef<(THREE.Group | null)[]>([]);
  const coudes = useRef<(THREE.Group | null)[]>([]);
  const peau = "#B9845A";

  useFrame(({ clock }) => {
    if (!racine.current || !bassin.current || !tete.current) return;
    const t = calme() ? 99 : clock.getElapsedTime();
    const u = t - delai;
    const marche = THREE.MathUtils.clamp(u / 5, 0, 1);
    const a = lisse(u, 5, 6);
    const k = lisse(u, 6.3, 7.5);
    const pas = marche * Math.PI * 7;
    const force = 1 - lisse(marche, 0.85, 1);
    racine.current.position.x = position[0] - sens * (1 - marche) * echelle * 4;

    let hauteur = 0;
    [0, 1].forEach((i) => {
      const p = pas + i * Math.PI;
      const libreC = Math.sin(p) * 0.4 * force;
      const libreG = -Math.max(0, Math.cos(p)) * 0.7 * force;
      const bas = -Math.PI / 2 - 0.3;
      const cuisse = i === 0 ? mix(libreC, 0.3, a) : mix(mix(libreC, 1.5, a), 0.3, k);
      const genou = i === 0 ? mix(libreG, bas, a) : mix(mix(libreG, -1.5, a), bas, k);
      cuisses.current[i]!.rotation.z = cuisse;
      tibias.current[i]!.rotation.z = genou;
      const appui = 0.6 * Math.cos(cuisse) + 0.6 * Math.cos(cuisse + genou);
      hauteur = i === 0 ? appui : mix(Math.max(hauteur, appui), hauteur, a);
      const c = i === 0 ? -1 : 1;
      bras.current[i]!.rotation.z = mix(-Math.sin(p) * 0.35 * force, 0.15, k);
      coudes.current[i]!.rotation.set(0, c * 0.85 * k, mix(0.2, 2, k));
    });
    bassin.current.position.y = 0.13 + hauteur;
    if (jupe.current) jupe.current.scale.y = mix(1.05, 0.6, a);
    bassin.current.rotation.z = -0.12 * k + Math.sin(t * 0.8 + delai) * 0.025 * k;
    tete.current.rotation.z = THREE.MathUtils.lerp(tete.current.rotation.z, -0.45 * k, 0.06);
  });

  return (
    <group ref={racine} position={position} scale={echelle} rotation={[0, sens === 1 ? -0.3 : Math.PI + 0.3, 0]}>
      <mesh position={[0, 0.02, 0]} scale={[0.7, 0.09, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <group ref={bassin} position={[0, 1.33, 0]}>
        <Membre de={[0, 0, 0]} a={[0, 0.72, 0]} r={0.26} couleur={robe} />
        <group ref={jupe}>
          <mesh position={[0, -0.5, 0]}>
            <cylinderGeometry args={[0.26, 0.42, 1, 24, 1, true]} />
            <meshStandardMaterial color={robe} roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
        </group>
        <group ref={tete} position={[0, 0.82, 0]}>
          <mesh position={[0.03, 0.3, 0]}>
            <sphereGeometry args={[0.2, 24, 20]} />
            <meshStandardMaterial color={peau} roughness={0.8} />
          </mesh>
          {foulard && (
            <group position={[0, 0.32, 0]}>
              <mesh rotation={[0, 0, 0.45]}>
                <sphereGeometry args={[0.235, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                <meshStandardMaterial color={foulard} side={THREE.DoubleSide} />
              </mesh>
              <Membre de={[-0.13, 0, 0]} a={[-0.17, -0.3, 0]} r={0.11} couleur={foulard} />
            </group>
          )}
        </group>
        {[-1, 1].map((c, i) => (
          <React.Fragment key={c}>
            <group ref={(g) => { cuisses.current[i] = g; }} position={[0, 0, c * 0.15]}>
              <Membre de={[0, 0, 0]} a={[0, -0.6, 0]} r={0.15} couleur={robe} />
              <group ref={(g) => { tibias.current[i] = g; }} position={[0, -0.6, 0]}>
                <Membre de={[0, 0, 0]} a={[0, -0.6, 0]} r={0.12} couleur={robe} />
                <mesh position={[0.09, -0.62, 0]} scale={[0.19, 0.08, 0.11]}>
                  <sphereGeometry args={[1, 16, 12]} />
                  <meshStandardMaterial color="#3A2418" />
                </mesh>
              </group>
            </group>
            <group ref={(g) => { bras.current[i] = g; }} position={[0, 0.66, c * 0.3]}>
              <Membre de={[0, 0, 0]} a={[0, -0.45, 0]} r={0.085} couleur={robe} />
              <group ref={(g) => { coudes.current[i] = g; }} position={[0, -0.45, 0]}>
                <Membre de={[0, 0, 0]} a={[0, -0.34, 0]} r={0.07} couleur={robe} />
                <mesh position={[0, -0.45, 0]} scale={[0.05, 0.11, 0.07]}>
                  <sphereGeometry args={[1, 16, 12]} />
                  <meshStandardMaterial color={peau} />
                </mesh>
              </group>
            </group>
          </React.Fragment>
        ))}
      </group>
    </group>
  );
}

/* ---------- Lumière céleste (canvas 2D) ---------- */
function LumiereCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0;

    const dessiner = (ms: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      const t = ms / 1000;
      const long = Math.hypot(w, h);

      for (let i = 0; i < 9; i++) {
        const angle = Math.PI / 2 + (i - 4) * 0.17 + Math.sin(t * 0.2 + i) * 0.03;
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, `rgba(212,168,83,${0.16 + 0.07 * Math.sin(t * 0.7 + i * 2)})`);
        g.addColorStop(1, "rgba(212,168,83,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(w / 2, -20);
        ctx.lineTo(w / 2 + Math.cos(angle - 0.04) * long, Math.sin(angle - 0.04) * long);
        ctx.lineTo(w / 2 + Math.cos(angle + 0.04) * long, Math.sin(angle + 0.04) * long);
        ctx.fill();
      }

      const sol = ctx.createLinearGradient(0, h * 0.75, 0, h);
      sol.addColorStop(0, "rgba(212,168,83,0)");
      sol.addColorStop(1, "rgba(212,168,83,0.28)");
      ctx.fillStyle = sol;
      ctx.fillRect(0, h * 0.75, w, h * 0.25);

      if (!calme) id = requestAnimationFrame(dessiner);
    };

    id = requestAnimationFrame(dessiner);
    return () => cancelAnimationFrame(id);
  }, []);

  return <canvas ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
}

/* ---------- Scène adaptée à l'écran ---------- */
function Scene() {
  const { viewport, size } = useThree();
  const { width: w, height: h } = viewport;
  const ordinateur = size.width >= 992;
  const tablette = size.width >= 600;
  const e = ordinateur ? 0.95 : tablette ? 0.65 : 0.32;
  const sol = -h / 2 + 0.15;
  const assemblee: { x: number; y: number; z: number; t: number; sens: 1 | -1; robe: string; delai: number; foulard?: string }[] = [
    { x: -0.34, y: 0, z: 0.4, t: 1, sens: 1, robe: BLEU, delai: 0 },
    { x: 0.34, y: 0, z: 0.4, t: 1, sens: -1, robe: "#6B2737", delai: 1, foulard: "#E8DCC0" },
    ...(tablette ? [
      { x: -0.44, y: 0.25, z: -0.8, t: 0.85, sens: 1 as const, robe: "#4A5D4E", delai: 2, foulard: "#8C5A6B" },
      { x: 0.44, y: 0.25, z: -0.8, t: 0.85, sens: -1 as const, robe: "#3B3561", delai: 3 },
    ] : []),
    ...(ordinateur ? [{ x: -0.25, y: 0, z: 0.7, t: 0.6, sens: 1 as const, robe: "#A0672F", delai: 4 }] : []),
  ];

  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[3, 4, 5]} intensity={1.4} />
      {tablette && (
        <>
          <Croix position={[-w * 0.37, 0.4, -1]} couleur={OR} echelle={ordinateur ? 0.9 : 0.55} />
          <Croix position={[w * 0.37, 0.2, -1]} couleur={BLEU} echelle={ordinateur ? 0.9 : 0.55} />
        </>
      )}
      {assemblee.map((f) => (
        <group key={f.delai}>
          <Fidele position={[f.x * w, sol + f.y, f.z]} echelle={e * f.t} sens={f.sens} robe={f.robe} delai={f.delai} foulard={f.foulard} />
          <Bougie position={[f.x * w + f.sens * e * f.t, sol + f.y, f.z]} echelle={e * f.t} allumage={f.delai + 7} />
        </group>
      ))}
      <Colombe depart={1} hauteur={h * 0.38} vitesse={0.7} largeur={w} />
      <Lueurs nombre={tablette ? 80 : 35} largeur={w} hauteur={h} vitesse={0.25} taille={0.06} />
    </>
  );
}

/* ---------- Ciel d'aube, carte en arche, titre ---------- */
const STYLE = `
@import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@700&display=swap");
.lg-page {
  background: linear-gradient(180deg, #0B1438 0%, #172554 35%, #5B3F6E 65%, #C9785A 85%, #F2C572 100%) !important;
  flex-direction: column !important;
  justify-content: flex-start !important;
  align-items: center !important;
}
.lg-carte {
  background: rgba(13, 22, 58, 0.72) !important;
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  border: 1.5px solid rgba(212, 168, 83, 0.75) !important;
  border-radius: 50% 50% 20px 20px / 130px 130px 20px 20px !important;
  padding-top: 52px !important;
  box-shadow: 0 24px 60px rgba(5, 10, 30, 0.45), inset 0 0 0 5px rgba(212, 168, 83, 0.12) !important;
}
.lg-titre {
  font-family: "Cormorant Garamond", Georgia, serif !important;
  font-size: clamp(2.4rem, 9vw, 3.2rem) !important;
  font-weight: 700 !important;
  letter-spacing: 0.08em;
  color: #E9C77B !important;
  background: none !important;
  -webkit-text-fill-color: #E9C77B !important;
}
.lg-sous-titre, .lg-texte, .lg-label, .lg-verset, .lg-lien { color: #FBF3E1 !important; }
.lg-champ { background: #FFFBF2 !important; color: #172554 !important; }
.lg-champ input { background: transparent !important; color: #172554 !important; }
.lg-bouton {
  background: linear-gradient(180deg, #F2D48F, #D4A853) !important;
  color: #172554 !important;
}

/* Logo intégré au ciel d'aube (sans bandeau blanc qui casse la scène) */
.lg-entete {
  position: relative;
  z-index: 2;
  align-self: stretch;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px 16px 14px;
  margin-bottom: 14px;
  background: linear-gradient(180deg, rgba(11, 20, 56, 0.72) 0%, rgba(11, 20, 56, 0) 100%);
  border-bottom: none;
  box-shadow: none;
}
.lg-logo-cadre {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 24px;
  border-radius: 999px;
  background: radial-gradient(ellipse at center, rgba(247, 235, 208, 0.92) 0%, rgba(247, 235, 208, 0.82) 68%, rgba(247, 235, 208, 0) 100%);
  border: 1px solid rgba(212, 168, 83, 0.45);
  box-shadow: 0 10px 30px rgba(5, 10, 30, 0.35), 0 0 28px rgba(212, 168, 83, 0.22);
}
.lg-logo {
  display: block;
  height: clamp(68px, 11vh, 104px);
  width: auto;
  max-width: min(86vw, 460px);
  object-fit: contain;
  filter: drop-shadow(0 2px 6px rgba(23, 37, 84, 0.2));
  animation: lg-flotter 3.5s ease-in-out infinite;
}
@keyframes lg-flotter {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}
@media (prefers-reduced-motion: reduce) { .lg-logo { animation: none; } }

@media (max-width: 599px) { .lg-page { padding-bottom: 120px; } }
`;

/* ---------- Page ---------- */
export default function LoginContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [survol, setSurvol] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    AOS.init({ duration: 1000, once: true, easing: "ease-out-quart" });
    const stateMsg = (location.state as { message?: string } | null)?.message;
    if (stateMsg) {
      setMessage({ type: "success", text: stateMsg });
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const response = await authService.login({
        email: formData.email.trim(),
        password: formData.password,
      });
      setMessage({ type: "success", text: response.message || "Connexion réussie." });
      const destination = response.user?.role === "admin" ? "/admin/home" : "/berger/home";
      navigate(destination, { replace: true });
    } catch (error: any) {
      const validationErrors = error?.response?.data?.errors;
      const firstValidationError = validationErrors ? Object.values(validationErrors).flat()[0] : null;
      const text =
        (typeof firstValidationError === "string" && firstValidationError) ||
        error?.response?.data?.message ||
        "Échec de la connexion. Vérifiez vos identifiants.";
      setMessage({ type: "error", text });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lg-page">
      <style>{STYLE}</style>
      <div className="lg-rayons" aria-hidden="true" />
      <div className="lg-scene" aria-hidden="true">
        <LumiereCanvas />
        <Canvas camera={{ position: [0, 0, 8], fov: 50 }} dpr={[1, 1.25]} style={{ pointerEvents: "none" }}>
          <Scene />
        </Canvas>
      </div>

      <header className="lg-entete">
        <div className="lg-logo-cadre">
          <img src={logo} alt="Logo Éphphata" className="lg-logo" />
        </div>
      </header>

      <div className="lg-carte" data-aos="fade-up">
        <h1 className="lg-titre">EPHPHATA</h1>
        <p className="lg-sous-titre">Église de Limoges</p>
        <p className="lg-texte">Bon retour ! Connectez-vous à votre espace.</p>

        {message && (
          <div role="alert" className={`lg-message lg-message--${message.type}`}>
            {message.type === "success" ? <MdCheckCircleOutline /> : <MdErrorOutline />}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="login-email" className="lg-label">Adresse e-mail</label>
          <div className="lg-champ">
            <MdEmail />
            <input id="login-email" type="email" name="email" autoComplete="email" required
              placeholder="vous@exemple.com" value={formData.email} onChange={handleChange} />
          </div>

          <label htmlFor="login-password" className="lg-label">Mot de passe</label>
          <div className="lg-champ">
            <MdLock />
            <input id="login-password" type="password" name="password" autoComplete="current-password" required
              placeholder="Votre mot de passe" value={formData.password} onChange={handleChange} />
          </div>

          <div className="lg-zone-bouton" onMouseEnter={() => setSurvol(true)} onMouseLeave={() => setSurvol(false)}>
            <button type="submit" disabled={loading} className="lg-bouton">
              {loading ? (
                <span className="lg-chargement" aria-label="Connexion en cours" />
              ) : (
                <>Se connecter <MdArrowForward /></>
              )}
            </button>
            <div className="lg-etincelles" aria-hidden="true">
              <Canvas camera={{ position: [0, 0, 3], fov: 40 }} dpr={[1, 1.5]} style={{ pointerEvents: "none" }}>
                <Lueurs nombre={35} largeur={11} hauteur={2} vitesse={survol || loading ? 1.2 : 0.25} taille={0.07} />
              </Canvas>
            </div>
          </div>

          <Link to="/forgot-password" className="lg-lien">Mot de passe oublié ?</Link>
        </form>

        <p className="lg-verset">« Éphphatha, c’est-à-dire, ouvre-toi. » (Marc 7:34)</p>
      </div>
    </div>
  );
}