import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    MdLogout,
    MdPerson,
    MdLightMode,
    MdDarkMode,
    MdKeyboardArrowDown,
    MdMenu
} from 'react-icons/md';
import { authService } from '../../Services/AuthService';
import type { Utilisateur } from '../../Models/Utilisateur';
//@ts-ignore
import '../../App.css';
import { photoSrc } from '../../Services/UtilisateurService';
// ─── Props ────────────────────────────────────────────────────────────────────

interface TopBarAdminProps {
    onMenuClick?: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

const TopBarAdmin: React.FC<TopBarAdminProps> = ({ onMenuClick }) => {
    const navigate = useNavigate();
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [user, setUser] = useState<Utilisateur | null>(null);
    const [photoEnErreur, setPhotoEnErreur] = useState('');
    const profileRef = useRef<HTMLDivElement>(null);

    // 👤 Récupération dynamique de l'utilisateur
    useEffect(() => {
        const lire = () => setUser(authService.getStoredUser());
        lire();
        // Mise à jour immédiate quand la photo change sur la page Profil
        window.addEventListener('eph:user-updated', lire);
        return () => window.removeEventListener('eph:user-updated', lire);
    }, []);

    // 🖱️ Fermer le menu si clic extérieur
    useEffect(() => {
        const closeMenu = (e: MouseEvent) => {
            if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
                setShowProfileMenu(false);
            }
        };
        document.addEventListener('mousedown', closeMenu);
        return () => document.removeEventListener('mousedown', closeMenu);
    }, []);

    const handleLogout = async () => {
        try {
            await authService.logout();
            navigate("/login");
        } catch {
            localStorage.removeItem('access_token');
            localStorage.removeItem('eph_user');
            navigate("/login");
        }
    };

    const fullName = [user?.prenom, user?.nom].filter(Boolean).join(' ');
    const userInitial = (fullName || user?.email || 'A').charAt(0).toUpperCase();

    // Photo si elle existe et se charge, sinon l'initiale
    const photo = photoSrc(user?.photo);

    return (
        <header className="topbar-admin">
            {/* ── GAUCHE : Hamburger (mobile) ── */}
            <div className="topbar-left">
                {onMenuClick && (
                    <button
                        type="button"
                        className="hamburger-btn"
                        onClick={onMenuClick}
                        aria-label="Ouvrir le menu"
                    >
                        <MdMenu size={26} />
                    </button>
                )}
            </div>

            {/* ── DROITE : Actions ── */}
            <div className="topbar-actions">

                {/* Theme Switcher */}
                <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setIsDarkMode(!isDarkMode)}
                    aria-label="Changer le thème"
                >
                    {isDarkMode
                        ? <MdLightMode size={22} className="eph-accent-icon" />
                        : <MdDarkMode size={22} />
                    }
                </button>

                {/* Profil Dropdown */}
                <div className="position-relative" ref={profileRef}>
                    <button
                        type="button"
                        className="profile-trigger"
                        onClick={() => setShowProfileMenu(!showProfileMenu)}
                        aria-expanded={showProfileMenu}
                        aria-label="Menu du profil"
                    >
                        {photo && photo !== photoEnErreur ? (
                            <img src={photo} alt="" className="avatar" onError={() => setPhotoEnErreur(photo)} />
                        ) : (
                            <span className="avatar">{userInitial}</span>
                        )}
                        <MdKeyboardArrowDown
                            className={`arrow-icon ${showProfileMenu ? 'rotated' : ''}`}
                        />
                    </button>

                    {showProfileMenu && (
                        <div className="profile-dropdown">
                            <div className="profile-info">
                                <small>Connecté en tant que</small>
                                <span className="profile-name">{fullName || 'Admin'}</span>
                                <small className="text-truncate">{user?.email}</small>
                            </div>

                            <button
                                type="button"
                                className="drop-item"
                                onClick={() => {
                                    setShowProfileMenu(false);
                                    navigate('/admin/profile');
                                }}
                            >
                                <MdPerson size={18} /> Mon Profil
                            </button>

                            <hr className="drop-divider" />

                            <button type="button" className="drop-item danger" onClick={handleLogout}>
                                <MdLogout size={18} /> Déconnexion
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                /* Header */
                .topbar-admin {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    height: 70px;
                    padding: 0 1.25rem;
                    position: sticky;
                    top: 0;
                    z-index: 999;
                    background: var(--eph-bleu-nuit);
                    border-bottom: 1px solid rgba(212, 168, 83, 0.35);
                }

                @media (min-width: 768px) {
                    .topbar-admin { padding: 0 2rem; }
                }

                /* Left */
                .topbar-left {
                    display: flex;
                    align-items: center;
                }

                /* Actions */
                .topbar-actions {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                }

                @media (min-width: 768px) {
                    .topbar-actions { gap: 1rem; }
                }

                /* Boutons à icône */
                .hamburger-btn,
                .icon-btn {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: none;
                    border: none;
                    padding: 0.4rem;
                    border-radius: var(--eph-radius-sm);
                    color: var(--eph-blanc-casse);
                    cursor: pointer;
                    transition: background 0.2s, color 0.2s;
                }
                .hamburger-btn:hover,
                .icon-btn:hover { background: var(--eph-bleu-nuit-hover); }

                /* Hamburger : visible sur mobile seulement */
                @media (min-width: 769px) {
                    .hamburger-btn { display: none; }
                }

                /* Profil */
                .profile-trigger {
                    display: flex;
                    align-items: center;
                    gap: 0.4rem;
                    padding: 0.3rem 0.5rem;
                    background: none;
                    border: none;
                    border-radius: 999px;
                    color: var(--eph-blanc-casse);
                    cursor: pointer;
                    transition: background 0.2s;
                }
                .profile-trigger:hover { background: var(--eph-bleu-nuit-hover); }

                /* Avatar */
                .avatar {
                    width: 38px;
                    height: 38px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    border-radius: 50%;
                    object-fit: cover;
                    border: 2px solid var(--eph-or-doux);
                    background: linear-gradient(135deg, var(--eph-violet-royal), var(--eph-bleu-nuit));
                    color: var(--eph-surface);
                    font-weight: 700;
                    font-size: 0.95rem;
                }

                /* Flèche */
                .arrow-icon { transition: transform 0.3s ease; }
                .arrow-icon.rotated { transform: rotate(180deg); }

                /* Menu déroulant */
                .profile-dropdown {
                    position: absolute;
                    right: 0;
                    top: calc(100% + 8px);
                    min-width: 220px;
                    padding: 0.5rem;
                    z-index: 1000;
                    background: var(--eph-surface);
                    color: var(--eph-gris-ardoise);
                    border: 1px solid var(--eph-border);
                    border-top: 3px solid var(--eph-or-doux);
                    border-radius: var(--eph-radius-lg);
                    box-shadow: var(--eph-shadow-md);
                    animation: fadeInDown 0.2s ease;
                }

                @keyframes fadeInDown {
                    from { opacity: 0; transform: translateY(-6px); }
                    to   { opacity: 1; transform: translateY(0); }
                }

                /* Infos du profil */
                .profile-info {
                    display: flex;
                    flex-direction: column;
                    padding: 0.75rem 0.85rem;
                    margin-bottom: 0.4rem;
                    border-bottom: 1px solid var(--eph-border);
                }
                .profile-info small { font-size: 0.7rem; color: var(--eph-text-muted); }
                .profile-name {
                    font-weight: 700;
                    font-size: 0.92rem;
                    color: var(--eph-bleu-nuit);
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                /* Éléments du menu */
                .drop-item {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    width: 100%;
                    padding: 0.5rem 0.85rem;
                    background: none;
                    border: none;
                    border-radius: var(--eph-radius-md);
                    color: var(--eph-gris-ardoise);
                    font-size: 0.9rem;
                    text-align: left;
                    cursor: pointer;
                    transition: background 0.2s, color 0.2s;
                }
                .drop-item:hover { background: var(--eph-violet-royal); color: var(--eph-surface); }
                .drop-item.danger { color: #B91C1C; font-weight: 600; }
                .drop-item.danger:hover { background: #B91C1C; color: var(--eph-surface); }

                /* Séparateur */
                .drop-divider {
                    margin: 0.4rem 0;
                    border: 0;
                    border-top: 1px solid var(--eph-border);
                    opacity: 1;
                }
            `}</style>
        </header>
    );
};

export default TopBarAdmin;