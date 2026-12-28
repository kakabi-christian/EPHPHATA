import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
//@ts-ignore
import AOS from 'aos';
import 'aos/dist/aos.css';
import {
  MdVisibility, MdVisibilityOff, MdPerson, MdBadge, MdEmail, MdPhone, MdLock,
  MdVerifiedUser, MdSchedule, MdAdminPanelSettings,
} from 'react-icons/md';
import { authService } from '../../Services/AuthService';
import type { Utilisateur } from '../../Models/Utilisateur';
import '../../App.css';

const MOTS_DE_PASSE_VIDES = {
  current_password: '',
  password: '',
  password_confirmation: '',
};

type Champ = keyof typeof MOTS_DE_PASSE_VIDES;

const texteErreur = (error: any, secours: string): string => {
  const errors = error?.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : null;
  return String(first || error?.response?.data?.message || secours);
};

export default function ProfilePage() {
  const navigate = useNavigate();

  const [user, setUser] = useState<Utilisateur | null>(authService.getStoredUser());
  const [form, setForm] = useState(MOTS_DE_PASSE_VIDES);
  const [visible, setVisible] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [succes, setSucces] = useState('');

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
  }, []);

  /* Informations à jour depuis le serveur */
  useEffect(() => {
    authService
      .getProfile()
      .then(setUser)
      .catch((error) => setErreur(texteErreur(error, 'Impossible de charger le profil.')));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const changerMotDePasse = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur('');

    if (form.password !== form.password_confirmation) {
      setErreur('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setEnvoi(true);
    try {
      const res = await authService.changePassword(form);
      setSucces(`${res.message} Reconnectez-vous.`);
      setForm(MOTS_DE_PASSE_VIDES);
      // Le serveur a supprimé les jetons : on vide la session puis on renvoie à la connexion
      setTimeout(async () => {
        await authService.logout().catch(() => {});
        navigate('/');
      }, 2000);
    } catch (error) {
      setErreur(texteErreur(error, 'Modification impossible.'));
      setEnvoi(false);
    }
  };

  const nomComplet = [user?.prenom, user?.nom].filter(Boolean).join(' ');

  const role = user?.role === 'admin' ? 'Administrateur' : 'Berger';

  const informations = [
    { titre: 'Nom', valeur: user?.nom, Icone: MdPerson },
    { titre: 'Prénom', valeur: user?.prenom, Icone: MdBadge },
    { titre: 'E-mail', valeur: user?.email, Icone: MdEmail },
    { titre: 'Téléphone', valeur: user?.numero, Icone: MdPhone },
    { titre: 'Rôle système', valeur: role, Icone: MdAdminPanelSettings },
    { titre: 'Statut', valeur: user?.status, Icone: MdVerifiedUser },
    {
      titre: 'Dernière connexion',
      valeur: user?.last_login_at ? new Date(user.last_login_at).toLocaleString('fr-FR') : null,
      Icone: MdSchedule,
    },
  ];

  const champ = (name: Champ, label: string, placeholder: string, autoComplete: string) => (
    <div className="mb-3">
      <label htmlFor={name} className="form-label profil-label">{label}</label>
      <input
        id={name} name={name} type={visible ? 'text' : 'password'}
        className="form-control profil-champ" placeholder={placeholder}
        value={form[name]} onChange={handleChange}
        autoComplete={autoComplete} required
        minLength={name === 'current_password' ? undefined : 8}
      />
    </div>
  );

  return (
    <div style={{ width: '100%' }}>
      <style>{`
        .profil-label {
          font-size: 0.8rem; font-weight: 700; text-transform: uppercase;
          color: var(--eph-text-muted);
        }
        .profil-champ {
          border: 0; border-radius: var(--eph-radius-sm); padding: 10px 12px;
          background: var(--eph-surface-subtle); font-size: 0.9rem;
        }
        .profil-champ:focus {
          background: var(--eph-surface-subtle);
          box-shadow: 0 0 0 3px var(--eph-violet-royal-soft);
        }
        .profil-groupe {
          display: flex; align-items: center; gap: 12px; padding: 10px 12px;
          background: var(--eph-surface-subtle); border-radius: var(--eph-radius-sm);
          font-size: 0.9rem;
        }
        .profil-groupe svg { flex-shrink: 0; color: var(--eph-violet-royal); }
        .profil-titre {
          display: flex; align-items: center; gap: 8px; font-size: 1.1rem;
          font-weight: 700; color: var(--eph-bleu-nuit); margin-bottom: 20px;
        }
        .profil-titre svg { color: var(--eph-violet-royal); }
        .eph-card.profil-carte { border: 0; box-shadow: var(--eph-shadow-md); border-radius: var(--eph-radius-lg); padding: 24px; }
        .eph-card.profil-note { border-left: 4px solid var(--eph-or-doux); }
      `}</style>

      {/* En-tête */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4" data-aos="fade-down">
        <div>
          <h1 className="fs-3 fw-bold mb-1" style={{ color: 'var(--eph-bleu-nuit)' }}>Mon Profil</h1>
          <p className="small mb-0" style={{ color: 'var(--eph-text-muted)' }}>
            Consultez vos informations personnelles et gérez votre sécurité
          </p>
        </div>
        <span className="badge px-3 py-2 text-uppercase"
              style={{ background: 'var(--eph-bleu-nuit)', borderRadius: 'var(--eph-radius-sm)' }}>
          {role}
        </span>
      </div>

      {erreur && <div role="alert" className="alert alert-danger">{erreur}</div>}
      {succes && <div role="alert" className="alert alert-success">{succes}</div>}

      <div className="row g-4">
        {/* Colonne gauche : informations en lecture seule */}
        <div className="col-12 col-lg-7" data-aos="fade-right">
          <div className="eph-card profil-carte h-100">
            <h2 className="profil-titre"><MdPerson size={22} /> Informations personnelles</h2>
            <div className="row g-3">
              {informations.map(({ titre, valeur, Icone }) => (
                <div className="col-12 col-md-6" key={titre}>
                  <div className="form-label profil-label">{titre}</div>
                  <div className="profil-groupe">
                    <Icone size={18} />
                    <span className="text-break" style={{ minWidth: 0 }}>{valeur || '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Colonne droite : sécurité */}
        <div className="col-12 col-lg-5" data-aos="fade-left">
          <div className="eph-card profil-carte">
            <h2 className="profil-titre"><MdLock size={22} /> Sécurité</h2>
            <form onSubmit={changerMotDePasse}>
              {champ('current_password', 'Ancien mot de passe', '••••••••', 'current-password')}
              {champ('password', 'Nouveau mot de passe', 'Min. 8 caractères', 'new-password')}
              {champ('password_confirmation', 'Confirmation', 'Confirmer le nouveau', 'new-password')}

              <button type="button" className="btn btn-link btn-sm p-0 mb-3 text-decoration-none"
                      style={{ color: 'var(--eph-violet-royal)' }} onClick={() => setVisible(!visible)}>
                {visible ? <MdVisibilityOff /> : <MdVisibility />} {visible ? 'Masquer' : 'Afficher'} les mots de passe
              </button>

              <button type="submit" className="eph-btn-primary w-100" disabled={envoi}>
                {envoi ? <span className="spinner-border spinner-border-sm" /> : 'Modifier le mot de passe'}
              </button>
            </form>
          </div>

          <div className="eph-card profil-carte profil-note mt-3 py-3" data-aos="fade-up">
            <small style={{ color: 'var(--eph-text-muted)' }}>
              <strong style={{ color: 'var(--eph-gris-ardoise)' }}>Note :</strong> après la modification,
              vous devrez vous reconnecter. Choisissez un mot de passe robuste.
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}