import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MdAutoAwesome, MdCheck, MdClose, MdContentCopy, MdPeople } from 'react-icons/md';

const ANNEE = 2027;
const COULEURS = ['#D4A853', '#F3E9D2', '#A78BFA', '#F472B6', '#34D399', '#60A5FA'];
const VOEUX = `Bonne et heureuse année ${ANNEE} ! Que Dieu te bénisse, te garde et t’accorde la santé et la paix. Au plaisir de te voir dimanche.`;

type Particule = { x: number; y: number; vx: number; vy: number; vie: number; couleur: string };
type Fusee = { x: number; y: number; cible: number; couleur: string };

const hasard = (min: number, max: number) => min + Math.random() * (max - min);

export default function BonneAnnee2027({ prenom }: { prenom?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fermee, setFermee] = useState(false);
  const [copie, setCopie] = useState(false);

  // Affichée uniquement en janvier 2027
  const maintenant = new Date();
  const visible = !fermee && maintenant.getFullYear() === ANNEE && maintenant.getMonth() === 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!visible || !canvas || !ctx) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let largeur = 0;
    let hauteur = 0;
    let image = 0;
    let dernierTir = 0;
    let fusees: Fusee[] = [];
    let particules: Particule[] = [];

    const redimensionner = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      largeur = canvas.clientWidth;
      hauteur = canvas.clientHeight;
      canvas.width = largeur * dpr;
      canvas.height = hauteur * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const tirer = (x: number, cible: number) => {
      const couleur = COULEURS[Math.floor(Math.random() * COULEURS.length)];
      fusees.push({ x, y: hauteur, cible, couleur });
    };

    const exploser = ({ x, y, couleur }: Fusee) => {
      for (let i = 0; i < 46; i++) {
        const angle = (Math.PI * 2 * i) / 46;
        const force = hasard(0.8, 2.6);
        particules.push({ x, y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force, vie: 1, couleur });
      }
    };

    const dessiner = (temps: number) => {
      if (temps - dernierTir > 700) {
        tirer(hasard(largeur * 0.08, largeur * 0.92), hasard(hauteur * 0.15, hauteur * 0.55));
        dernierTir = temps;
      }

      // Efface progressivement pour laisser des traînées, sans masquer le fond
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(0, 0, largeur, hauteur);
      ctx.globalCompositeOperation = 'source-over';

      fusees = fusees.filter((f) => {
        f.y -= 5;
        ctx.globalAlpha = 1;
        ctx.fillStyle = f.couleur;
        ctx.fillRect(f.x - 1, f.y, 2, 8);
        if (f.y > f.cible) return true;
        exploser(f);
        return false;
      });

      particules = particules.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.025;
        p.vie -= 0.013;
        if (p.vie <= 0) return false;
        ctx.globalAlpha = p.vie;
        ctx.fillStyle = p.couleur;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
        return true;
      });

      image = requestAnimationFrame(dessiner);
    };

    // Un clic sur la bannière lance un feu à cet endroit
    const auClic = (e: MouseEvent) => {
      const zone = canvas.getBoundingClientRect();
      tirer(e.clientX - zone.left, e.clientY - zone.top);
    };

    redimensionner();
    const observateur = new ResizeObserver(redimensionner);
    observateur.observe(canvas);
    const banniere = canvas.parentElement;
    banniere?.addEventListener('click', auClic);
    image = requestAnimationFrame(dessiner);

    return () => {
      cancelAnimationFrame(image);
      observateur.disconnect();
      banniere?.removeEventListener('click', auClic);
    };
  }, [visible]);

  if (!visible) return null;

  const fermer = () => setFermee(true);

  const copier = () => {
    navigator.clipboard
      ?.writeText(VOEUX)
      .then(() => {
        setCopie(true);
        window.setTimeout(() => setCopie(false), 2500);
      })
      .catch(() => {});
  };

  return (
    <section className="ba-banniere" aria-label={`Vœux de bonne année ${ANNEE}`}>
      <style>{`
        .ba-banniere { position: relative; overflow: hidden; margin-bottom: 16px; padding: 40px 20px; text-align: center;
          color: #fff; border-radius: var(--eph-radius-lg); border: 2px solid var(--eph-or-doux);
          background: radial-gradient(circle at 50% 120%, var(--eph-violet-royal), var(--eph-bleu-nuit) 70%); }
        .ba-ciel { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
        .ba-contenu { position: relative; max-width: 620px; margin: 0 auto; text-shadow: 0 2px 8px rgba(0,0,0,.6); }
        .ba-titre { font-family: "Cormorant Garamond", Georgia, serif; font-weight: 700; line-height: 1.05;
          color: var(--eph-or-doux); font-size: clamp(2.2rem, 7vw, 3.8rem); }
        .ba-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
        .ba-bouton { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; font-weight: 700;
          text-decoration: none; text-shadow: none; border: 1px solid var(--eph-or-doux);
          border-radius: var(--eph-radius-md, 12px); background: var(--eph-or-doux); color: var(--eph-bleu-nuit); }
        .ba-bouton:hover { color: var(--eph-bleu-nuit); filter: brightness(1.08); }
        .ba-bouton--clair, .ba-bouton--clair:hover { background: transparent; color: #fff; }
        .ba-fermer { position: absolute; top: 8px; right: 8px; z-index: 1; width: 36px; height: 36px; display: grid;
          place-items: center; border: 0; border-radius: 50%; background: rgba(255,255,255,.15); color: #fff; }
      `}</style>

      <canvas ref={canvasRef} className="ba-ciel" aria-hidden="true" />

      <button type="button" className="ba-fermer" onClick={(e) => { e.stopPropagation(); fermer(); }}
              aria-label="Fermer le message de bonne année">
        <MdClose />
      </button>

      <div className="ba-contenu">
        <h2 className="ba-titre mb-2"><MdAutoAwesome aria-hidden="true" /> Bonne année {ANNEE}{prenom ? `, ${prenom}` : ''} !</h2>
        <p className="mb-2">
          Que cette nouvelle année vous apporte la santé, la paix et la joie, à vous et à chacune de vos brebis.
        </p>
        <p className="small mb-3">
          « Tu couronnes l’année de tes biens » <span>(Psaume 65:12)</span>
        </p>
        <div className="ba-actions">
          
          <Link to="/berger/brebis" className="ba-bouton ba-bouton--clair">
            <MdPeople /> Souhaiter la bonne année à mes brebis
          </Link>
        </div>
      </div>
    </section>
  );
}