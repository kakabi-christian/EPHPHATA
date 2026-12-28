// Contents/Auth/ForgotPasswordContent.tsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  MdEmail, MdLock, MdPin, MdArrowForward, MdArrowBack,
  MdErrorOutline, MdCheckCircleOutline,
} from "react-icons/md";
//@ts-ignore
import AOS from "aos";
//@ts-ignore
import "aos/dist/aos.css";
import { authService } from "../../Services/AuthService";
// @ts-ignore - the project CSS import declarations may not include this stylesheet
import "../../App.css";
// @ts-ignore - the project CSS import declarations may not include this stylesheet
import  "../../Styles/LoginContent.css"; // même style que la page de connexion

type Etape = "email" | "code" | "password";

export default function ForgotPasswordContent() {
  const navigate = useNavigate();
  const [etape, setEtape] = useState<Etape>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    AOS.init({ duration: 1000, once: true, easing: "ease-out-quart" });
  }, []);

  // Anime aussi les champs qui apparaissent à chaque changement d'écran
  useEffect(() => {
    AOS.refreshHard();
  }, [etape]);

  const erreur = (text: string) => setMessage({ type: "error", text });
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
      // La page de connexion affichera ce message
      navigate("/", { replace: true, state: { message: response.message } });
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (etape === "email") envoyerCode();
    else if (etape === "code") verifierCode();
    else changerMotDePasse();
  };

  const textes = {
    email: { aide: "Saisissez votre adresse e-mail pour recevoir un code.", bouton: "Recevoir le code" },
    code: { aide: `Saisissez le code envoyé à ${email}.`, bouton: "Vérifier le code" },
    password: { aide: "Choisissez votre nouveau mot de passe.", bouton: "Changer le mot de passe" },
  }[etape];

  const styleBoutonLien = { background: "none", border: 0, cursor: "pointer" };

  return (
    <div className="lg-page">
      <div className="lg-rayons" aria-hidden="true" />

      <div className="lg-carte" data-aos="fade-up">
        <div className="lg-embleme" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
            <path d="M10.5 2h3v5.5H19v3h-5.5V22h-3V10.5H5v-3h5.5z" />
          </svg>
        </div>

        <h1 className="lg-titre">EPHPHATA</h1>
        <p className="lg-sous-titre">Mot de passe oublié ?</p>
        <p className="lg-texte">{textes.aide}</p>

        {message && (
          <div role="alert" className={`lg-message lg-message--${message.type}`}>
            {message.type === "success" ? <MdCheckCircleOutline /> : <MdErrorOutline />}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {etape === "email" && (
            <div key="email" data-aos="fade-left">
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
            <div key="code" data-aos="fade-left">
              <label htmlFor="forgot-code" className="lg-label">Code à 6 chiffres</label>
              <div className="lg-champ">
                <MdPin />
                <input
                  id="forgot-code" type="text" inputMode="numeric" autoComplete="one-time-code"
                  pattern="[0-9]{6}" maxLength={6} required autoFocus
                  placeholder="123456"
                  value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                />
              </div>
            </div>
          )}

          {etape === "password" && (
            <div key="password" data-aos="fade-left">
              <label htmlFor="forgot-password" className="lg-label">Nouveau mot de passe</label>
              <div className="lg-champ">
                <MdLock />
                <input
                  id="forgot-password" type="password" autoComplete="new-password"
                  minLength={8} required autoFocus
                  placeholder="8 caractères minimum"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <label htmlFor="forgot-confirmation" className="lg-label">Confirmer le mot de passe</label>
              <div className="lg-champ">
                <MdLock />
                <input
                  id="forgot-confirmation" type="password" autoComplete="new-password"
                  minLength={8} required
                  value={confirmation} onChange={(e) => setConfirmation(e.target.value)}
                />
              </div>
            </div>
          )}

          <button type="submit" disabled={loading} className="lg-bouton">
            {loading ? (
              <span className="lg-chargement" aria-label="Envoi en cours" />
            ) : (
              <>{textes.bouton} <MdArrowForward /></>
            )}
          </button>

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
  );
}