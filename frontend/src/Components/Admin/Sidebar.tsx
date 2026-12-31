import React, { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  MdLogout,
  MdAccountCircle,
  MdMenu,
  MdClose,
  MdDashboard,
  MdPeople,
  MdGroupAdd,
  MdChurch,
  MdNotifications,
  MdBarChart,
  MdInsights,
  MdQueryStats,
  MdLeaderboard,
  MdEventAvailable,
  MdFlag,
  MdHowToReg,
  MdExpandMore,
  MdPublic,
  MdTrackChanges,
  MdAccountTree,
  MdFeedback,
} from "react-icons/md";
import { GiSheep } from "react-icons/gi";
import { authService } from "../../Services/AuthService";
import notificationService from "../../Services/Notification";

const BLEU_NUIT = "#172554";
const ACCENT = "#6D28D9";
const OR = "#D4A853";

const iconStyle: React.CSSProperties = {
  color: OR,
  flexShrink: 0,
  display: "block",
};

interface LienMenu {
  to: string;
  label: string;
  icone: React.ElementType;
  badgeKey?: "notifications";
}

interface GroupeMenu {
  titre: string;
  icone: React.ElementType;
  badgeKey?: "notifications";
  liens: LienMenu[];
}

/* MENUS ET SOUS-MENUS */
const MENUS: GroupeMenu[] = [
  {
    titre: "Gestion des personnes",
    icone: MdPeople,
    liens: [
      { to: "/admin/users", label: "Utilisateurs", icone: MdPeople },
      { to: "/admin/brebis", label: "Brebis", icone: GiSheep },
      { to: "/admin/sheep-global", label: "Brebis globales", icone: MdPublic },
      {
        to: "/admin/ranking-berger",
        label: "Classement des bergers",
        icone: MdLeaderboard,
      },
    ],
  },
  {
    titre: "Gestion des départements",
    icone: MdAccountTree,
    liens: [
      {
        to: "/admin/departments",
        label: "Départements",
        icone: MdAccountTree,
      },
      {
        to: "/admin/departments-members",
        label: "Membres des départements",
        icone: MdGroupAdd,
      },
    ],
  },
  {
    titre: "Gestion des cultes",
    icone: MdChurch,
    liens: [
      { to: "/admin/sundays", label: "Culte du dimanche", icone: MdChurch },
      {
        to: "/admin/availabilities",
        label: "Disponibilités",
        icone: MdEventAvailable,
      },
      {
        to: "/admin/service-attendance",
        label: "Présence aux services",
        icone: MdHowToReg,
      },
      { to: "/admin/goals", label: "Objectifs", icone: MdFlag },
      {
        to: "/admin/goal-sunday",
        label: "Objectifs du dimanche",
        icone: MdTrackChanges,
      },
    ],
  },
  {
    titre: "Suivi et statistiques",
    icone: MdBarChart,
    liens: [
      { to: "/admin/stats", label: "Statistiques", icone: MdInsights },
      {
        to: "/admin/stats-global",
        label: "Statistiques globales",
        icone: MdQueryStats,
      },
    ],
  },
  {
    titre: "Communication",
    icone: MdNotifications,
    badgeKey: "notifications",
    liens: [
      {
        to: "/admin/notifications",
        label: "Notifications",
        icone: MdNotifications,
        badgeKey: "notifications",
      },
      {
        to: "/admin/feedbacks",
        label: "Retours",
        icone: MdFeedback,
      },
    ],
  },
  {
    titre: "Mon compte",
    icone: MdAccountCircle,
    liens: [
      { to: "/admin/profile", label: "Mon profil", icone: MdAccountCircle },
    ],
  },
];

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  setIsCollapsed,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const prevPathnameRef = useRef(pathname);

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [ouverts, setOuverts] = useState<Record<string, boolean>>({});
  const [nonLues, setNonLues] = useState(0);

  /* ============================================================
     NOTIFICATIONS NON LUES
     ============================================================ */

  useEffect(() => {
    const majNotifications = () => {
      notificationService
        .getUnreadCount()
        .then(setNonLues)
        .catch(() => {});
    };

    majNotifications();

    const minuteur = window.setInterval(majNotifications, 60000);
    window.addEventListener("notifications:read", majNotifications);

    return () => {
      window.clearInterval(minuteur);
      window.removeEventListener("notifications:read", majNotifications);
    };
  }, [pathname]);

  // Ouvre automatiquement le sous-menu correspondant à la page active
  useEffect(() => {
    const actif = MENUS.find((m) =>
      m.liens.some((l) => l.to === pathname)
    );

    if (actif) {
      setOuverts((o) => ({
        ...o,
        [actif.titre]: true,
      }));
    }
  }, [pathname]);

  // Ferme le tiroir mobile uniquement lors d'un vrai changement de route
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      onCloseMobile?.();
    }
  }, [pathname, onCloseMobile]);

  // Ferme le tiroir mobile avec Échap
  useEffect(() => {
    if (!isMobileOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseMobile?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const confirmLogout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error("Erreur lors de la déconnexion", error);
    }

    setShowLogoutModal(false);
    onCloseMobile?.();
    navigate("/");
  };

  const renderBadge = (count: number) => {
    if (count <= 0) return null;
    return (
      <span
        className="sidebar-badge"
        aria-label={`${count} notifications non lues`}
      >
        {count > 99 ? "99+" : count}
      </span>
    );
  };

  const renderLink = ({
    to,
    label,
    icone: Icone,
    badgeKey,
  }: LienMenu) => {
    const badge = badgeKey === "notifications" ? nonLues : 0;

    return (
      <li key={to} className="mb-1">
        <NavLink
          to={to}
          end
          onClick={() => onCloseMobile?.()}
          className={({ isActive }) =>
            `lien-menu ${isActive ? "actif" : ""}`
          }
          title={isCollapsed ? label : undefined}
          aria-label={label}
        >
          <span className="lien-label">{label}</span>

          <span className="sidebar-icon-wrapper">
            <Icone
              size={isCollapsed ? 22 : 19}
              style={iconStyle}
            />
            {renderBadge(badge)}
          </span>
        </NavLink>
      </li>
    );
  };

  return (
    <>
      <style>{`
        .sidebar-container,
        .sidebar-container * {
          box-sizing: border-box;
        }

        .sidebar-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.58);
          backdrop-filter: blur(2px);
          z-index: 1040;
        }

        @media (min-width: 992px) {
          .sidebar-backdrop {
            display: none;
          }
        }

        .sidebar-container {
          display: flex;
          flex-direction: column;
          width: min(280px, 85vw);
          height: 100dvh;
          padding: 1rem;
          background-color: ${BLEU_NUIT};
          color: #ffffff;
          border-right: 1px solid ${OR}55;
          position: fixed;
          left: 0;
          top: 0;
          z-index: 1050;
          overflow: hidden;
          transform: translateX(-100%);
          transition: transform 0.28s ease, width 0.3s ease;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
        }

        .sidebar-container.mobile-open {
          transform: translateX(0);
        }

        @media (min-width: 992px) {
          .sidebar-container {
            width: 270px;
            transform: translateX(0);
            z-index: 1000;
            box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15);
          }

          .sidebar-container.collapsed {
            width: 80px;
          }
        }

        .collapse-desktop-btn {
          display: none;
        }

        .close-mobile-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          border: none;
          padding: 0;
          font-size: 28px;
          cursor: pointer;
        }

        @media (min-width: 992px) {
          .collapse-desktop-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: transparent;
            border: none;
            padding: 0;
            font-size: 28px;
            cursor: pointer;
          }

          .close-mobile-btn {
            display: none;
          }
        }

        /* ZONE DÉFILANTE */
        .zone-defilante {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          list-style: none;
          margin: 0;
          padding: 0 6px 0 0;
          scrollbar-width: thin;
          scrollbar-color: ${OR} rgba(255,255,255,0.08);
        }

        @media (min-width: 992px) {
          .sidebar-container.collapsed .zone-defilante {
            padding: 0 3px 0 0;
          }
        }

        .zone-defilante::-webkit-scrollbar {
          width: 5px;
        }

        .zone-defilante::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.08);
          border-radius: 10px;
        }

        .zone-defilante::-webkit-scrollbar-thumb {
          background: ${OR};
          border-radius: 10px;
        }

        .zone-defilante::-webkit-scrollbar-thumb:hover {
          background: #e7bd70;
        }

        /* TITRES DES MENUS : nom avant l'icône sur mobile */
        .titre-menu {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          width: 100%;
          padding: 11px 12px;
          background: transparent;
          border: none;
          border-radius: 10px;
          color: #fff;
          font-weight: 700;
          font-size: 0.9rem;
          text-align: left;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .titre-menu-left {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .titre-menu .sidebar-icon-wrapper {
          order: 2;
        }

        .titre-menu .titre-label {
          order: 1;
        }

        .titre-menu .fleche {
          order: 3;
          margin-left: 4px;
          flex-shrink: 0;
          transition: transform 0.3s ease;
        }

        .titre-menu[aria-expanded="true"] .fleche {
          transform: rotate(180deg);
        }

        /* SOUS-MENUS */
        .sous-menu {
          display: grid;
          grid-template-rows: 0fr;
          visibility: hidden;
          transition:
            grid-template-rows 0.3s ease,
            visibility 0.3s;
        }

        .sous-menu.ouvert {
          grid-template-rows: 1fr;
          visibility: visible;
        }

        .sous-menu > ul {
          overflow: hidden;
          min-height: 0;
          list-style: none;
          margin: 0 0 0 12px;
          padding: 0 10px 0 0;
          border-right: 1px solid ${OR}66;
        }

        /* LIENS : nom avant l'icône sur mobile */
        .lien-menu {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 10px;
          color: #fff;
          font-weight: 600;
          font-size: 0.88rem;
          text-decoration: none;
          transition: background 0.2s ease;
        }

        .lien-menu .lien-label {
          order: 1;
        }

        .lien-menu .sidebar-icon-wrapper {
          order: 2;
        }

        /* Desktop >= 992px : icône avant le nom */
        @media (min-width: 992px) {
          .titre-menu {
            justify-content: flex-start;
          }

          .titre-menu .sidebar-icon-wrapper {
            order: 1;
          }

          .titre-menu .titre-label {
            order: 2;
          }

          .titre-menu .fleche {
            order: 3;
            margin-left: auto;
          }

          .sous-menu > ul {
            margin: 0 0 0 21px;
            padding: 0 0 0 10px;
            border-right: none;
            border-left: 1px solid ${OR}66;
          }

          .lien-menu {
            justify-content: flex-start;
          }

          .lien-menu .sidebar-icon-wrapper {
            order: 1;
          }

          .lien-menu .lien-label {
            order: 2;
          }

          .sidebar-container.collapsed .lien-menu {
            justify-content: center;
            padding: 12px 0;
          }

          .sidebar-container.collapsed .lien-label {
            display: none;
          }
        }

        .lien-menu:hover,
        .titre-menu:hover {
          background: rgba(212,168,83,0.12);
          color: #fff;
        }

        .lien-menu.actif,
        .lien-menu.actif:hover {
          background: ${ACCENT};
          box-shadow: inset 3px 0 0 ${OR};
        }

        /* WRAPPER ICONE + BADGE */
        .sidebar-icon-wrapper {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .sidebar-badge {
          position: absolute;
          top: -8px;
          right: -10px;
          min-width: 19px;
          height: 19px;
          padding: 0 5px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          background: ${OR};
          color: ${BLEU_NUIT};
          font-size: 0.7rem;
          font-weight: 800;
          line-height: 1;
          border: 2px solid ${BLEU_NUIT};
        }

        .logout-btn {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
          width: 100%;
          padding: 1rem;
          border-radius: 12px;
          background-color: rgba(212, 168, 83, 0.14);
          border: none;
          color: ${OR};
        }

        @media (min-width: 992px) {
          .logout-btn {
            justify-content: flex-start;
          }

          .logout-btn.is-collapsed {
            justify-content: center;
          }

          .logout-btn .logout-label {
            order: 2;
          }

          .logout-btn .logout-icon {
            order: 1;
          }
        }
      `}</style>

      {isMobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => onCloseMobile?.()}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar-container ${
          isCollapsed ? "collapsed" : ""
        } ${isMobileOpen ? "mobile-open" : ""}`}
        aria-label="Navigation administration"
      >
        {/* EN-TÊTE */}
        <div
          className={`d-flex align-items-center mt-2 ${
            isCollapsed
              ? "justify-content-center"
              : "justify-content-between"
          }`}
        >
          {!isCollapsed && (
            <div className="d-flex align-items-center">
              <span className="fs-4 fw-bold text-white me-2">
                Admin
              </span>
              <MdDashboard
                size={32}
                style={iconStyle}
              />
            </div>
          )}

          <button
            type="button"
            className="collapse-desktop-btn"
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label="Réduire ou agrandir le menu"
          >
            <MdMenu style={iconStyle} />
          </button>

          <button
            type="button"
            className="close-mobile-btn"
            onClick={() => onCloseMobile?.()}
            aria-label="Fermer le menu"
          >
            <MdClose style={iconStyle} />
          </button>
        </div>

        <hr style={{ borderColor: `${OR}99` }} />

        {/* NAVIGATION */}
        <ul className="zone-defilante">
          {/* ACCUEIL */}
          {renderLink({
            to: "/admin/home",
            label: "Accueil",
            icone: MdDashboard,
          })}

          {/* AUTRES MENUS */}
          {isCollapsed
            ? MENUS.flatMap((m) => m.liens).map(renderLink)
            : MENUS.map(({ titre, icone: Icone, badgeKey, liens }) => {
                const estOuvert = !!ouverts[titre];
                const badgeGroupe =
                  !estOuvert && badgeKey === "notifications" ? nonLues : 0;

                return (
                  <li key={titre} className="mb-1">
                    <button
                      type="button"
                      className="titre-menu"
                      aria-expanded={estOuvert}
                      onClick={() =>
                        setOuverts((o) => ({
                          ...o,
                          [titre]: !o[titre],
                        }))
                      }
                    >
                      <span className="titre-label">{titre}</span>

                      <span className="sidebar-icon-wrapper">
                        <Icone size={21} style={iconStyle} />
                        {renderBadge(badgeGroupe)}
                      </span>

                      <MdExpandMore
                        size={20}
                        className="fleche"
                        color={OR}
                      />
                    </button>

                    <div
                      className={`sous-menu ${
                        estOuvert ? "ouvert" : ""
                      }`}
                    >
                      <ul>{liens.map(renderLink)}</ul>
                    </div>
                  </li>
                );
              })}
        </ul>

        <hr style={{ borderColor: `${OR}99` }} />

        {/* DÉCONNEXION */}
        <button
          type="button"
          onClick={() => setShowLogoutModal(true)}
          className={`btn logout-btn ${isCollapsed ? "is-collapsed" : ""}`}
          aria-label="Déconnexion"
        >
          {!isCollapsed && (
            <span className="fw-bold logout-label">Déconnexion</span>
          )}
          <MdLogout size={22} style={iconStyle} className="logout-icon" />
        </button>
      </aside>

      {/* MODAL DE DÉCONNEXION */}
      {showLogoutModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(23, 37, 84, 0.7)",
            backdropFilter: "blur(4px)",
            zIndex: 1060,
          }}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            style={{ maxWidth: "400px" }}
          >
            <div
              className="modal-content shadow-lg"
              style={{
                borderRadius: "20px",
                backgroundColor: "#ffffff",
                border: `2px solid ${OR}`,
              }}
            >
              <div className="modal-body p-4 text-center">
                <div className="mb-3 d-flex justify-content-center">
                  <MdLogout size={50} style={iconStyle} />
                </div>

                <h5
                  className="fw-bold mb-3"
                  style={{ color: BLEU_NUIT }}
                >
                  Déconnexion
                </h5>

                <p style={{ color: "#475569" }}>
                  Êtes-vous sûr de vouloir quitter votre session ?
                </p>

                <div className="d-flex gap-2 mt-4">
                  <button
                    type="button"
                    className="btn fw-bold w-50 py-2"
                    style={{
                      color: BLEU_NUIT,
                      border: `1px solid ${BLEU_NUIT}`,
                      borderRadius: "10px",
                    }}
                    onClick={() => setShowLogoutModal(false)}
                  >
                    Annuler
                  </button>

                  <button
                    type="button"
                    className="btn fw-bold w-50 py-2 shadow-sm text-white"
                    style={{
                      backgroundColor: ACCENT,
                      borderRadius: "10px",
                    }}
                    onClick={confirmLogout}
                  >
                    Oui, quitter
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;