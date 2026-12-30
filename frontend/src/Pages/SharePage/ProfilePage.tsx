import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
//@ts-ignore
import AOS from 'aos';
//@ts-ignore
import 'aos/dist/aos.css';
import {
  MdVisibility, MdVisibilityOff, MdPerson, MdBadge, MdEmail, MdPhone, MdLock,
  MdVerifiedUser, MdSchedule, MdAdminPanelSettings, MdPhotoCamera, MdDeleteOutline,
} from 'react-icons/md';
import { authService } from '../../Services/AuthService';
import { utilisateurService, photoSrc, PHOTO_TYPES } from '../../Services/UtilisateurService';
import type { Utilisateur } from '../../Models/Utilisateur';
//@ts-ignore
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

const synchroniser = (u: Utilisateur) => {
  localStorage.setItem('eph_user', JSON.stringify(u));
  window.dispatchEvent(new Event('eph:user-updated'));
};

export default function ProfilePage() {
  const navigate = useNavigate();

  const [user, setUser] = useState<Utilisateur | null>(authService.getStoredUser());
  const [form, setForm] = useState(MOTS_DE_PASSE_VIDES);
  const [visible, setVisible] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [succes, setSucces] = useState('');
  const [envoiPhoto, setEnvoiPhoto] = useState(false);
  const [suppressionPhoto, setSuppressionPhoto] = useState(false);
  const [photoEnErreur, setPhotoEnErreur] = useState('');

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
  }, []);

  useEffect(() => {
    authService
      .getProfile()
      .then((u) => {
        setUser(u);
        synchroniser(u);
      })
      .catch((error) => setErreur(texteErreur(error, 'Impossible de charger le profil.')));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const changerMotDePasse = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur('');
    setSucces('');

    if (form.password !== form.password_confirmation) {
      setErreur('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setEnvoi(true);
    try {
      const res = await authService.changePassword(form);
      setSucces(`${res.message} Reconnectez-vous.`);
      setForm(MOTS_DE_PASSE_VIDES);
      setTimeout(async () => {
        await authService.logout().catch(() => {});
        navigate('/');
      }, 2000);
    } catch (error) {
      setErreur(texteErreur(error, 'Modification impossible.'));
      setEnvoi(false);
    }
  };

  const changerPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const fichier = input.files?.[0];
    input.value = '';
    if (!fichier || !user) return;

    setErreur('');
    setSucces('');
    setEnvoiPhoto(true);
    try {
      const res = await utilisateurService.uploadPhoto(user.id, fichier);
      setUser(res.data);
      setPhotoEnErreur('');
      synchroniser(res.data);
      setSucces(res.message);
    } catch (error: any) {
      setErreur(error?.message || "L'envoi de la photo a échoué.");
    } finally {
      setEnvoiPhoto(false);
    }
  };

  const retirerPhoto = async () => {
    if (!user || !user.photo) return;

    setErreur('');
    setSucces('');
    setSuppressionPhoto(true);
    try {
      const res = await utilisateurService.deletePhoto(user.id);
      setUser(res.data);
      setPhotoEnErreur('');
      synchroniser(res.data);
      setSucces(res.message);
    } catch (error: any) {
      setErreur(error?.message || 'Impossible de retirer la photo de profil.');
    } finally {
      setSuppressionPhoto(false);
    }
  };

  const photo = photoSrc(user?.photo);
  const photoIllisible = photo !== null && photo === photoEnErreur;
  const initiales = `${user?.prenom?.[0] ?? ''}${user?.nom?.[0] ?? ''}`.toUpperCase();
  const occupePhoto = envoiPhoto || suppressionPhoto;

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
    <div style={{ width: '100%', maxWidth: '100%' }}>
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
          font-size: 0.9rem; min-width: 0;
        }
        .profil-groupe svg { flex-shrink: 0; color: var(--eph-violet-royal); }
        .profil-titre {
          display: flex; align-items: center; gap: 8px; font-size: 1.1rem;
          font-weight: 700; color: var(--eph-bleu-nuit); margin-bottom: 18px;
        }
        .profil-titre svg { color: var(--eph-violet-royal); flex-shrink: 0; }
        .eph-card.profil-carte {
          border: 0; box-shadow: var(--eph-shadow-md);
          border-radius: var(--eph-radius-lg); padding: 18px; min-width: 0;
        }
        @media (min-width: 768px) {
          .eph-card.profil-carte { padding: 24px; }
        }
        .profil-avatar {
          width: 88px; height: 88px; border-radius: 50%; object-fit: cover; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          border: 3px solid var(--eph-or-doux); background: var(--eph-violet-royal-soft);
          color: var(--eph-violet-royal); font-size: 1.7rem; font-weight: 700;
        }
        @media (min-width: 768px) {
          .profil-avatar { width: 96px; height: 96px; font-size: 1.8rem; }
        }
        .profil-bouton-photo:focus-within { outline: 3px solid var(--eph-violet-royal-soft); }
        .eph-card.profil-note { border-left: 4px solid var(--eph-or-doux); }
        @media (max-width: 575.98px) {
          .profil-photo-actions .eph-btn-secondary { flex: 1 1 auto; justify-content: center; }
        }
      `}</style>

      {/* En-tête */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4" data-aos="fade-down">
        <div className="min-w-0">
          <h1 className="fs-3 fw-bold mb-1" style={{ color: 'var(--eph-bleu-nuit)' }}>Mon Profil</h1>
          <p className="small mb-0" style={{ color: 'var(--eph-text-muted)' }}>
            Consultez vos informations personnelles et gérez votre sécurité
          </p>
        </div>
        <span className="badge px-3 py-2 text-uppercase flex-shrink-0"
              style={{ background: 'var(--eph-bleu-nuit)', borderRadius: 'var(--eph-radius-sm)' }}>
          {role}
        </span>
      </div>

      {erreur && <div role="alert" className="alert alert-danger text-break">{erreur}</div>}
      {succes && <div role="alert" className="alert alert-success text-break">{succes}</div>}

      <div className="row g-3 g-lg-4">
        {/* Colonne gauche : informations en lecture seule */}
        <div className="col-12 col-lg-7" data-aos="fade-right">
          <div className="eph-card profil-carte h-100">
            <h2 className="profil-titre"><MdPerson size={22} /> Informations personnelles</h2>

            {/* Photo de profil */}
            <div className="d-flex flex-column flex-sm-row align-items-center align-items-sm-start gap-3 mb-4">
              {photo && !photoIllisible ? (
                <img src={photo} alt="Photo de profil" className="profil-avatar"
                     onError={() => setPhotoEnErreur(photo)} />
              ) : (
                <div className="profil-avatar" aria-hidden="true">{initiales || <MdPerson />}</div>
              )}
              <div className="min-w-0 flex-grow-1 text-center text-sm-start w-100">
                <div className="fw-bold mb-2 text-break" style={{ color: 'var(--eph-bleu-nuit)' }}>{nomComplet}</div>
                <div className="d-flex flex-wrap justify-content-center justify-content-sm-start gap-2 profil-photo-actions">
                  <label className={`eph-btn-secondary profil-bouton-photo ${occupePhoto ? 'disabled' : ''}`}
                         style={{ cursor: 'pointer' }}>
                    {envoiPhoto
                      ? <span className="spinner-border spinner-border-sm" />
                      : <MdPhotoCamera size={18} />}
                    {user?.photo ? ' Changer la photo' : ' Ajouter une photo'}
                    <input type="file" className="visually-hidden" accept={PHOTO_TYPES.join(',')}
                           onChange={changerPhoto} disabled={occupePhoto || !user} />
                  </label>
                  {user?.photo && (
                    <button
                      type="button"
                      className="eph-btn-secondary"
                      style={{ color: '#B91C1C' }}
                      disabled={occupePhoto || !user}
                      onClick={retirerPhoto}
                    >
                      {suppressionPhoto
                        ? <span className="spinner-border spinner-border-sm" />
                        : <MdDeleteOutline size={18} />}
                      Retirer la photo
                    </button>
                  )}
                </div>
                <div className="small mt-1" style={{ color: 'var(--eph-text-muted)' }}>
                  JPG, PNG ou WEBP, 2 Mo maximum
                </div>
                {photoIllisible && (
                  <div className="small mt-1 text-danger text-break">
                    Image introuvable : <a href={photo!} target="_blank" rel="noreferrer">{photo}</a>
                  </div>
                )}
              </div>
            </div>

            <div className="row g-3">
              {informations.map(({ titre, valeur, Icone }) => (
                <div className="col-12 col-md-6" key={titre}>
                  <div className="form-label profil-label">{titre}</div>
                  <div className="profil-groupe">
                    <Icone size={18} />
                    <span className="flex-grow-1" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                      {valeur || '—'}
                    </span>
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

              <button type="submit" className="eph-btn-primary w-100 justify-content-center" disabled={envoi}>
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