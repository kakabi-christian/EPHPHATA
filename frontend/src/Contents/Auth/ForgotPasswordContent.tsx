// Contents/Auth/ForgotPasswordContent.tsx
import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  MdEmail, MdLock, MdArrowForward, MdArrowBack, MdErrorOutline,
  MdCheckCircleOutline, MdVisibility, MdVisibilityOff, MdCheck,
} from "react-icons/md";
//@ts-ignore
import AOS from "aos";
//@ts-ignore
import "aos/dist/aos.css";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { authService } from "../../Services/AuthService";
// @ts-ignore - the project CSS import declarations may not include this stylesheet
import "../../App.css";
// @ts-ignore - the project CSS import declarations may not include this stylesheet
import "../../Styles/LoginContent.css"; // même style que la page de connexion
import logo from "../../assets/Logo-app.png";

type Etape = "email" | "code" | "password" | "fini";
type P = [number, number, number];

const OR = "#D4A853";
const BOIS = "#4A2C22";
const calme = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Ouverture de la porte et tour de clé à chaque étape */
const AVANCEE: Record<Etape, { porte: number; tour: number }> = {
  email: { porte: 0.06, tour: 0 },
  code: { porte: 0.3, tour: 1 },
  password: { porte: 0.6, tour: 2 },
  fini: { porte: 1, tour: 3 },
};

/* ---------- Porte d'église qui s'ouvre ---------- */
function Porte({ position, echelle, ouverture }: { position: P; echelle: number; ouverture: number }) {
  const gauche = useRef<THREE.Group>(null);
  const droite = useRef<THREE.Group>(null);
  const lumiere = useRef<THREE.MeshBasicMaterial>(null);
  const eclat = useRef<THREE.MeshBasicMaterial>(null);
  const actuel = useRef(0);

  useFrame(({ clock }, delta) => {
    actuel.current = calme() ? ouverture : THREE.MathUtils.damp(actuel.current, ouverture, 2.2, delta);
    const o = actuel.current;
    const souffle = Math.sin(clock.getElapsedTime() * 2) * 0.04;
    if (gauche.current) gauche.current.rotation.y = -o * 1.9;
    if (droite.current) droite.current.rotation.y = o * 1.9;
    if (lumiere.current) lumiere.current.opacity = 0.55 + o * 0.45;
    if (eclat.current) eclat.current.opacity = 0.08 + o * 0.28 + souffle;
  });

  const or = <meshStandardMaterial color={OR} metalness={0.4} roughness={0.35} />;

  return (
    <group position={position} scale={echelle}>
      {/* Lumière derrière la porte */}
      <mesh position={[0, 0, -0.15]}>
        <planeGeometry args={[2, 2.8]} />
        <meshBasicMaterial ref={lumiere} color="#FFE7B0" transparent />
      </mesh>
      <mesh position={[0, 1.4, -0.15]}>
        <circleGeometry args={[1, 40, 0, Math.PI]} />
        <meshBasicMaterial color="#FFE7B0" />
      </mesh>
      <mesh position={[0, 0.2, -0.3]}>
        <circleGeometry args={[2.3, 48]} />
        <meshBasicMaterial ref={eclat} color={OR} transparent depthWrite={false} />
      </mesh>

      {/* Encadrement en arche */}
      <mesh position={[0, 1.4, 0]}>
        <torusGeometry args={[1.08, 0.09, 12, 64, Math.PI]} />
        {or}
      </mesh>
      {[-1.08, 1.08].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <boxGeometry args={[0.18, 2.8, 0.18]} />
          {or}
        </mesh>
      ))}
      <mesh position={[0, -1.48, 0.2]}>
        <boxGeometry args={[2.7, 0.16, 0.7]} />
        <meshStandardMaterial color="#8A7560" />
      </mesh>

      {/* Deux battants, fixés chacun sur leur bord extérieur */}
      {([[gauche, -1], [droite, 1]] as const).map(([ref, cote]) => (
        <group key={cote} ref={ref} position={[cote, 0, 0.02]}>
          <mesh position={[-cote * 0.49, 0, 0]}>
            <boxGeometry args={[0.97, 2.8, 0.1]} />
            <meshStandardMaterial color={BOIS} roughness={0.7} />
          </mesh>
          {[0.65, -0.65].map((y) => (
            <mesh key={y} position={[-cote * 0.49, y, 0.06]}>
              <boxGeometry args={[0.66, 0.95, 0.03]} />
              <meshStandardMaterial color="#643C2C" roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[-cote * 0.84, 0, 0.11]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            {or}
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ---------- Clé : flotte, et fait un tour à chaque étape ---------- */
function Cle({ position, echelle, tour }: { position: P; echelle: number; tour: number }) {
  const ref = useRef<THREE.Group>(null);
  const axe = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    if (!ref.current || !axe.current) return;
    const t = calme() ? 0 : clock.getElapsedTime();
    ref.current.position.y = position[1] + Math.sin(t * 1.2) * 0.18;
    ref.current.rotation.z = -0.6 + Math.sin(t * 0.7) * 0.12;
    const cible = tour * Math.PI * 2;
    axe.current.rotation.x = calme() ? cible : THREE.MathUtils.damp(axe.current.rotation.x, cible, 3, delta);
  });

  const or = <meshStandardMaterial color={OR} metalness={0.55} roughness={0.3} />;

  return (
    <group ref={ref} position={position} scale={echelle}>
      <group ref={axe}>
        <mesh position={[-0.95, 0, 0]}>
          <torusGeometry args={[0.45, 0.12, 16, 48]} />
          {or}
        </mesh>
        <mesh position={[0.35, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 1.8, 16]} />
          {or}
        </mesh>
        {[[0.85, 0.45], [1.15, 0.3]].map(([x, h]) => (
          <mesh key={x} position={[x, -h / 2, 0]}>
            <boxGeometry args={[0.17, h, 0.16]} />
            {or}
          </mesh>
        ))}
      </group>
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

  const or = <meshBasicMaterial color={OR} side={THREE.DoubleSide} />;

  return (
    <group ref={ref} scale={0.5}>
      <mesh scale={[0.55, 0.2, 0.18]}>
        <sphereGeometry args={[1, 20, 16]} />
        {or}
      </mesh>
      <mesh position={[0.55, 0.15, 0]}>
        <sphereGeometry args={[0.15, 16, 16]} />
        {or}
      </mesh>
      <mesh ref={aileAvant} position={[0, 0.05, 0.1]}>
        <shapeGeometry args={[aile]} />
        {or}
      </mesh>
      <mesh ref={aileArriere} position={[0.12, 0.05, -0.1]}>
        <shapeGeometry args={[aile]} />
        {or}
      </mesh>
    </group>
  );
}

/* Lueurs qui tournent doucement en montant */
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

  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    const attr = ref.current.geometry.attributes.position;
    for (let i = 0; i < nombre; i++) {
      const y = attr.getY(i) + delta * (0.15 + (i % 5) * 0.06);
      attr.setY(i, y > hauteur / 2 ? -hauteur / 2 : y);
      attr.setX(i, attr.getX(i) + Math.sin(t + i) * delta * 0.12);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry key={`${largeur}-${hauteur}`}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={OR} size={0.07} transparent opacity={0.75} />
    </points>
  );
}

function Scene({ etape }: { etape: Etape }) {
  const { viewport, size } = useThree();
  const { width: w, height: h } = viewport;
  const ordinateur = size.width >= 992;
  const { porte, tour } = AVANCEE[etape];

  /* Grand écran : porte à gauche, clé à droite. Petit écran : les deux en bas. */
  const e = ordinateur ? Math.min(1.25, w / 11) : 0.42;
  const positionPorte: P = ordinateur ? [-w * 0.33, -h / 2 + 1.7 * e, 0] : [-w * 0.18, -h / 2 + 0.85, 0];
  const positionCle: P = ordinateur ? [w * 0.33, -0.2, 0] : [w * 0.2, -h / 2 + 0.8, 0];

  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <Porte position={positionPorte} echelle={e} ouverture={porte} />
      <Cle position={positionCle} echelle={ordinateur ? e * 1.1 : 0.45} tour={tour} />
      <Colombe depart={1} hauteur={h * 0.4} vitesse={0.7} largeur={w} />
      <Colombe depart={7} hauteur={h * 0.31} vitesse={0.5} largeur={w} />
      <Lueurs nombre={ordinateur ? 90 : 40} largeur={w} hauteur={h} />
    </>
  );
}

/* ---------- Mêmes couleurs que la connexion, plus les nouveautés ---------- */
const STYLE = `
@import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@700&display=swap");
.lg-page {
  position: relative; overflow-x: hidden; min-height: 100vh;
  display: flex; flex-direction: column; justify-content: flex-start; align-items: center;
  background: linear-gradient(180deg, #0B1438 0%, #172554 35%, #5B3F6E 65%, #C9785A 85%, #F2C572 100%) !important;
}
.fp-scene { position: absolute; inset: 0; pointer-events: none; }
.lg-carte {
  position: relative; z-index: 2;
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
.lg-champ input { flex: 1; min-width: 0; background: transparent !important; color: #172554 !important; }
.lg-bouton {
  background: linear-gradient(180deg, #F2D48F, #D4A853) !important;
  color: #172554 !important;
}

/* Logo intégré au ciel d'aube (sans bandeau blanc) */
.fp-entete {
  position: relative;
  z-index: 2;
  align-self: stretch;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px 16px 14px;
  margin-bottom: 14px;
  background: linear-gradient(180deg, rgba(11, 20, 56, 0.72) 0%, rgba(11, 20, 56, 0) 100%);
}
.fp-logo-cadre {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 24px;
  border-radius: 999px;
  background: radial-gradient(ellipse at center, rgba(247, 235, 208, 0.92) 0%, rgba(247, 235, 208, 0.82) 68%, rgba(247, 235, 208, 0) 100%);
  border: 1px solid rgba(212, 168, 83, 0.45);
  box-shadow: 0 10px 30px rgba(5, 10, 30, 0.35), 0 0 28px rgba(212, 168, 83, 0.22);
}
.fp-logo {
  display: block;
  height: clamp(64px, 10vh, 96px);
  width: auto;
  max-width: min(86vw, 440px);
  object-fit: contain;
  filter: drop-shadow(0 2px 6px rgba(23, 37, 84, 0.2));
  animation: fp-flotter 3.5s ease-in-out infinite;
}
@keyframes fp-flotter {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}
@media (prefers-reduced-motion: reduce) { .fp-logo { animation: none; } }

/* Étapes */
.fp-etapes { display: flex; align-items: center; justify-content: center; margin: 6px 0 14px; }
.fp-point { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 50%;
  font-size: .85rem; font-weight: 800; color: #FBF3E1; border: 1.5px solid rgba(212,168,83,.6); transition: .4s; }
.fp-point.actif { background: ${OR}; color: #172554; box-shadow: 0 0 0 5px rgba(212,168,83,.25); }
.fp-trait { width: 44px; height: 3px; background: rgba(255,255,255,.18); }
.fp-trait span { display: block; height: 100%; width: 0; background: ${OR}; transition: width .6s; }
.fp-trait.plein span { width: 100%; }

/* Animations */
.fp-ecran { animation: fp-entree .5s cubic-bezier(.2,.8,.2,1) both; }
@keyframes fp-entree { from { opacity: 0; transform: translateX(40px) scale(.96); filter: blur(6px); } }
.fp-secoue { animation: fp-secoue .45s; }
@keyframes fp-secoue { 20%, 60% { transform: translateX(-8px); } 40%, 80% { transform: translateX(8px); } }

/* Code : 6 cases, un seul champ invisible par-dessus */
.fp-code { position: relative; display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-bottom: 16px; }
.fp-code input { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: text; font-size: 16px; }
.fp-case { height: 52px; display: grid; place-items: center; font-size: 1.5rem; font-weight: 800;
  border-radius: 10px; background: #FFFBF2; color: #172554; border: 2px solid transparent; transition: .2s; }
.fp-code:focus-within .fp-case.courante { border-color: ${OR}; transform: translateY(-4px); }

.fp-oeil { display: inline-flex; background: none; border: 0; color: inherit; cursor: pointer; }
.fp-force { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin: -4px 0 6px; }
.fp-force span { height: 5px; border-radius: 99px; background: rgba(255,255,255,.18); transition: background .3s; }
.fp-aide { display: block; margin-bottom: 10px; font-size: .8rem; color: #FBF3E1; }
.fp-fini { text-align: center; color: #FBF3E1; font-size: 3.5rem; }

@media (max-width: 991px) { .lg-page { padding-bottom: 150px; } }
@media (prefers-reduced-motion: reduce) { .fp-ecran, .fp-secoue { animation: none; } }
`;

/* ---------- Page ---------- */
export default function ForgotPasswordContent() {
  const navigate = useNavigate();
  const [etape, setEtape] = useState<Etape>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [essai, setEssai] = useState(0); // relance la secousse à chaque erreur
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const retour = useRef<number>(0);

  useEffect(() => {
    AOS.init({ duration: 1000, once: true, easing: "ease-out-quart" });
    return () => window.clearTimeout(retour.current);
  }, []);

  const erreur = (text: string) => {
    setMessage({ type: "error", text });
    setEssai((n) => n + 1);
  };
  const succes = (text: string) => setMessage({ type: "success", text });

  /* Exécute un appel API avec chargement et gestion des erreurs */
  const executer = async (action: () => Promise<void>) => {
    setLoading(true);
    setMessage(null);

    try {
      await action();
    } catch (error: any) {
      const status = error?.response?.status;
      const errors = error?.response?.data?.errors;
      const first = errors ? Object.values(errors).flat()[0] : null;

      // Code expiré pendant la saisie du mot de passe : retour à l'écran du code
      if (etape === "password" && status === 422 && !errors) setEtape("code");

      erreur(
        status === 429
          ? "Trop de tentatives. Patientez une minute."
          : String(first || error?.response?.data?.message || "Une erreur est survenue.")
      );
    } finally {
      setLoading(false);
    }
  };

  /* Écran 1 : envoyer (ou renvoyer) le code */
  const envoyerCode = () =>
    executer(async () => {
      const response = await authService.forgotPassword(email.trim());
      setCode("");
      setEtape("code");
      succes(response.message);
    });

  /* Écran 2 : vérifier le code */
  const verifierCode = () =>
    executer(async () => {
      const response = await authService.verifyOtp(email.trim(), code);
      setEtape("password");
      succes(response.message);
    });

  /* Écran 3 : enregistrer le nouveau mot de passe */
  const changerMotDePasse = () => {
    if (password !== confirmation) {
      erreur("Les deux mots de passe sont différents.");
      return;
    }

    executer(async () => {
      const response = await authService.resetPassword({
        email: email.trim(),
        code,
        password,
        password_confirmation: confirmation,
      });
      // La porte finit de s'ouvrir, puis la connexion affiche le message
      setEtape("fini");
      succes(response.message);
      retour.current = window.setTimeout(
        () => navigate("/", { replace: true, state: { message: response.message } }),
        2200
      );
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (etape === "email") envoyerCode();
    else if (etape === "code") verifierCode();
    else if (etape === "password") changerMotDePasse();
  };

  const textes = {
    email: { aide: "Saisissez votre adresse e-mail pour recevoir un code.", bouton: "Recevoir le code" },
    code: { aide: `Saisissez le code envoyé à ${email}.`, bouton: "Vérifier le code" },
    password: { aide: "Choisissez votre nouveau mot de passe.", bouton: "Changer le mot de passe" },
    fini: { aide: "La porte est ouverte !", bouton: "" },
  }[etape];

  const numero = { email: 1, code: 2, password: 3, fini: 4 }[etape];

  // Force indicative : longueur, majuscules et minuscules, chiffre, symbole
  const force = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;

  const styleBoutonLien = { background: "none", border: 0, cursor: "pointer" };

  return (
    <div className="lg-page">
      <style>{STYLE}</style>
      <div className="lg-rayons" aria-hidden="true" />
      <div className="fp-scene" aria-hidden="true">
        <Canvas camera={{ position: [0, 0, 8], fov: 50 }} dpr={[1, 1.25]}
                frameloop={calme() ? "demand" : "always"} style={{ pointerEvents: "none" }}>
          <Scene etape={etape} />
        </Canvas>
      </div>

      <header className="fp-entete">
        <div className="fp-logo-cadre">
          <img src={logo} alt="Logo Éphphata" className="fp-logo" />
        </div>
      </header>

      <div className="lg-carte" data-aos="zoom-in-up">
        <div key={essai} className={essai ? "fp-secoue" : ""}>
          <div className="lg-embleme" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
              <path d="M10.5 2h3v5.5H19v3h-5.5V22h-3V10.5H5v-3h5.5z" />
            </svg>
          </div>

          <h1 className="lg-titre">EPHPHATA</h1>
          <p className="lg-sous-titre">Mot de passe oublié ?</p>

          <div className="fp-etapes" aria-label={`Étape ${Math.min(numero, 3)} sur 3`}>
            {[1, 2, 3].map((n) => (
              <React.Fragment key={n}>
                {n > 1 && <div className={`fp-trait ${numero >= n ? "plein" : ""}`}><span /></div>}
                <div className={`fp-point ${numero >= n ? "actif" : ""}`}>{numero > n ? <MdCheck /> : n}</div>
              </React.Fragment>
            ))}
          </div>

          <p className="lg-texte">{textes.aide}</p>

          {message && (
            <div role="alert" className={`lg-message lg-message--${message.type}`}>
              {message.type === "success" ? <MdCheckCircleOutline /> : <MdErrorOutline />}
              <span>{message.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {etape === "email" && (
              <div key="email" className="fp-ecran">
                <label htmlFor="forgot-email" className="lg-label">Adresse e-mail</label>
                <div className="lg-champ">
                  <MdEmail />
                  <input
                    id="forgot-email" type="email" autoComplete="email" required
                    placeholder="vous@exemple.com"
                    value={email} onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
            )}

            {etape === "code" && (
              <div key="code" className="fp-ecran">
                <label htmlFor="forgot-code" className="lg-label">Code à 6 chiffres</label>
                <div className="fp-code">
                  {Array.from({ length: 6 }, (_, i) => (
                    <span key={i} aria-hidden="true"
                          className={`fp-case ${i === Math.min(code.length, 5) ? "courante" : ""}`}>
                      {code[i] ?? ""}
                    </span>
                  ))}
                  <input
                    id="forgot-code" type="text" inputMode="numeric" autoComplete="one-time-code"
                    pattern="[0-9]{6}" required autoFocus title="6 chiffres"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  />
                </div>
              </div>
            )}

            {etape === "password" && (
              <div key="password" className="fp-ecran">
                <label htmlFor="forgot-password" className="lg-label">Nouveau mot de passe</label>
                <div className="lg-champ">
                  <MdLock />
                  <input
                    id="forgot-password" type={visible ? "text" : "password"} autoComplete="new-password"
                    minLength={8} required autoFocus
                    placeholder="8 caractères minimum"
                    value={password} onChange={(e) => setPassword(e.target.value)}
                  />
                  <button type="button" className="fp-oeil" onClick={() => setVisible(!visible)}
                          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                    {visible ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
                <div className="fp-force" aria-hidden="true">
                  {[1, 2, 3, 4].map((n) => (
                    <span key={n} style={n <= force
                      ? { background: ["#EF4444", "#F59E0B", OR, "#22C55E"][force - 1] } : undefined} />
                  ))}
                </div>

                <label htmlFor="forgot-confirmation" className="lg-label">Confirmer le mot de passe</label>
                <div className="lg-champ">
                  <MdLock />
                  <input
                    id="forgot-confirmation" type={visible ? "text" : "password"} autoComplete="new-password"
                    minLength={8} required
                    value={confirmation} onChange={(e) => setConfirmation(e.target.value)}
                  />
                </div>
                {confirmation && (
                  <small className="fp-aide">
                    {confirmation === password ? "✓ Les mots de passe correspondent" : "Les mots de passe sont différents"}
                  </small>
                )}
              </div>
            )}

            {etape === "fini" ? (
              <div className="fp-fini fp-ecran"><MdCheckCircleOutline /></div>
            ) : (
              <button type="submit" disabled={loading} className="lg-bouton">
                {loading ? (
                  <span className="lg-chargement" aria-label="Envoi en cours" />
                ) : (
                  <>{textes.bouton} <MdArrowForward /></>
                )}
              </button>
            )}

            {etape === "code" && (
              <div>
                <button type="button" className="lg-lien" style={styleBoutonLien} onClick={envoyerCode} disabled={loading}>
                  Renvoyer le code
                </button>
                {" · "}
                <button
                  type="button" className="lg-lien" style={styleBoutonLien} disabled={loading}
                  onClick={() => { setEtape("email"); setMessage(null); }}
                >
                  Changer d’adresse
                </button>
              </div>
            )}
          </form>

          <Link to="/" className="lg-lien">
            <MdArrowBack /> Retour à la connexion
          </Link>
        </div>
      </div>
    </div>
  );
}