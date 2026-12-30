// src/components/Sidebar.tsx

import React, { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  MdLogout,
  MdAccountCircle,
  MdMenu,
  MdClose,
  MdDashboard,
  MdHome,
  MdPeople,
  MdEvent,
  MdFlag,
  MdFeedback,
  MdNotifications,
  MdBarChart,
} from "react-icons/md";

import { authService } from "../../Services/AuthService";
import notificationService from "../../Services/Notification";

/* ============================================================
   THEME
   ============================================================ */

const BLEU_NUIT = "#172554";
const ACCENT = "#6D28D9";
const OR = "#D4A853";

const iconStyle: React.CSSProperties = {
  color: OR,
  flexShrink: 0,
  display: "block",
};

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  isMobileOpen?: boolean;
  setIsMobileOpen?: (open: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  setIsCollapsed,
  isMobileOpen: externalMobileOpen,
  setIsMobileOpen: setExternalMobileOpen,
}) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const isMobileOpen = externalMobileOpen ?? internalMobileOpen;
  const setMobileOpen = (open: boolean) => {
    setInternalMobileOpen(open);
    setExternalMobileOpen?.(open);
  };

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [nonLues, setNonLues] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState(
    typeof window !== "undefined" ? window.innerWidth < 992 : false
  );

  /* ============================================================
     DETECTION VIEWPORT MOBILE / DESKTOP
     ============================================================ */

  useEffect(() => {
    const handleResize = () => {
      setIsMobileViewport(window.innerWidth < 992);
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const showLabels = isMobileViewport ? true : !isCollapsed;

  /* ============================================================
     FERMETURE AUTO SUR MOBILE AU CHANGEMENT DE ROUTE
     ============================================================ */

  useEffect(() => {
    setMobileOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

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

  /* ============================================================
     DECONNEXION
     ============================================================ */

  const confirmLogout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error("Erreur lors de la déconnexion", error);
      localStorage.removeItem("auth_token");
      localStorage.removeItem("user_data");
    } finally {
      setShowLogoutModal(false);
      setMobileOpen(false);
      navigate("/");
    }
  };

  /* ============================================================
     STYLES DES LIENS
     ============================================================ */

  const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "nav-link active fw-bold shadow-sm"
      : "nav-link text-white fw-bold opacity-75";

  const navLinkStyle = ({ isActive }: { isActive: boolean }) => ({
    borderRadius: "10px",
    transition: "all 0.3s ease",
    backgroundColor: isActive ? ACCENT : "transparent",
    color: "#ffffff",
    boxShadow: isActive ? `inset 3px 0 0 ${OR}` : "none",
    display: "flex",
    alignItems: "center",
    justifyContent: showLabels ? "flex-start" : "center",
    width: "100%",
    padding: showLabels ? "11px 15px" : "11px 0",
    position: "relative" as const,
    boxSizing: "border-box" as const,
  });

  /* ============================================================
     COMPOSANT LIEN
     ============================================================ */

  const renderLink = (
    to: string,
    label: string,
    Icon: React.ElementType,
    badge?: number
  ) => (
    <li className="nav-item mb-1 sidebar-nav-item" key={to}>
      <NavLink
        to={to}
        end
        className={navLinkClasses}
        style={navLinkStyle}
        data-label={label}
        title={!showLabels ? label : undefined}
        onClick={() => setMobileOpen(false)}
      >
        <div className="sidebar-link-content">
          <span className="sidebar-icon-wrapper">
            <Icon size={22} style={iconStyle} />

            {badge !== undefined && badge > 0 && (
              <span
                className="sidebar-badge"
                aria-label={`${badge} notifications non lues`}
              >
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </span>

          {showLabels && (
            <span className="sidebar-link-label">{label}</span>
          )}
        </div>
      </NavLink>
    </li>
  );

  /* ============================================================
     TITRE DE SECTION
     ============================================================ */

  const renderSection = (label: string) =>
    showLabels && (
      <li className="sidebar-section-title">
        {label}
      </li>
    );

  return (
    <>
      <style>{`
        /* =========================================
           BOUTON FLOTTANT / MOBILE TRIGGER
        ========================================= */

        .sidebar-mobile-trigger {
          position: fixed;
          top: 14px;
          left: 14px;
          z-index: 1040;
          width: 42px;
          height: 42px;
          border-radius: 10px;
          background: ${BLEU_NUIT};
          border: 1px solid ${OR}88;
          display: none;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
        }

        .sidebar-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.55);
          backdrop-filter: blur(2px);
          z-index: 1045;
        }

        /* =========================================
           SIDEBAR GENERALE
        ========================================= */

        .sidebar-container {
          box-sizing: border-box;
          overflow-x: hidden;
          overflow-y: auto;
          position: fixed;
          left: 0;
          top: 0;
          height: 100vh;
          min-height: 100vh;
          background-color: ${BLEU_NUIT};
          color: #ffffff;
          border-right: 1px solid ${OR}55;
          transition: width 0.3s ease, transform 0.3s ease;
          z-index: 1050;
          width: 280px;
        }

        .sidebar-container.collapsed {
          width: 80px;
        }

        .sidebar-container .sidebar-nav-item {
          width: 100%;
        }

        .sidebar-container .sidebar-link-content {
          display: flex;
          align-items: center;
          min-height: 22px;
          width: 100%;
        }

        .sidebar-container .sidebar-icon-wrapper {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .sidebar-container .sidebar-link-label {
          white-space: nowrap;
          margin-left: 12px;
        }

        /* =========================================
           SIDEBAR REDUITE : CENTRAGE DES ICONES (DESKTOP)
        ========================================= */

        @media (min-width: 992px) {
          .sidebar-container.collapsed .sidebar-nav-item {
            width: 100%;
            display: flex;
            justify-content: center;
          }

          .sidebar-container.collapsed .nav-item .nav-link {
            width: 100%;
            min-height: 48px;
            padding: 11px 0 !important;
            margin: 0 auto;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            text-align: center;
          }

          .sidebar-container.collapsed .sidebar-link-content {
            width: 100%;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            margin: 0;
            padding: 0;
          }

          .sidebar-container.collapsed .sidebar-icon-wrapper {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            margin: 0 !important;
          }

          .sidebar-container.collapsed .sidebar-link-content svg {
            margin: 0 !important;
            display: block;
            flex-shrink: 0;
          }

          .sidebar-container.collapsed .nav-item .nav-link::after {
            content: attr(data-label);
            position: absolute;
            left: calc(100% + 12px);
            top: 50%;
            transform: translateY(-50%);
            padding: 7px 12px;
            background: ${OR};
            color: ${BLEU_NUIT};
            font-weight: 600;
            border-radius: 6px;
            white-space: nowrap;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.2s ease, visibility 0.2s ease;
            z-index: 2000;
            font-size: 0.8rem;
            box-shadow: 0 4px 10px rgba(0,0,0,0.2);
            pointer-events: none;
          }

          .sidebar-container.collapsed .nav-item .nav-link:hover::after {
            opacity: 1;
            visibility: visible;
          }

          .sidebar-container.collapsed .sidebar-logout {
            justify-content: center !important;
            padding: 12px 0 !important;
          }

          .sidebar-container.collapsed .sidebar-logout svg {
            margin: 0 !important;
          }
        }

        /* =========================================
           BADGE NOTIFICATIONS
        ========================================= */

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

        /* =========================================
           EFFET HOVER
        ========================================= */

        .sidebar-container .nav-link:hover {
          background-color: rgba(212, 168, 83, 0.12) !important;
        }

        .sidebar-container .nav-link.active:hover {
          background-color: ${ACCENT} !important;
        }

        .sidebar-container button:hover {
          filter: brightness(1.15);
        }

        /* =========================================
           TITRES DES SECTIONS
        ========================================= */

        .sidebar-section-title {
          list-style: none;
          color: ${OR};
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 1.2px;
          text-transform: uppercase;
          padding: 15px 12px 7px;
        }

        /* =========================================
           RESPONSIVE MOBILE (< 992px)
        ========================================= */

        @media (max-width: 991.98px) {
          .sidebar-mobile-trigger {
            display: inline-flex;
          }

          .sidebar-container,
          .sidebar-container.collapsed {
            width: 280px;
            transform: translateX(-100%);
            box-shadow: 8px 0 28px rgba(0, 0, 0, 0.35);
          }

          .sidebar-container.mobile-open,
          .sidebar-container.collapsed.mobile-open {
            transform: translateX(0);
          }

          .sidebar-desktop-toggle {
            display: none !important;
          }
        }
      `}</style>

      {/* BOUTON OUVERTURE MOBILE */}
      <button
        type="button"
        className="sidebar-mobile-trigger"
        onClick={() => setMobileOpen(true)}
        aria-label="Ouvrir le menu"
      >
        <MdMenu size={24} style={iconStyle} />
      </button>

      {/* BACKDROP MOBILE */}
      {isMobileOpen && (
        <div
          className="sidebar-backdrop d-lg-none"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`d-flex flex-column flex-shrink-0 p-3 shadow sidebar-container ${
          isCollapsed ? "collapsed" : ""
        } ${isMobileOpen ? "mobile-open" : ""}`}
        aria-label="Navigation principale Berger"
      >
        {/* EN-TETE BERGER */}
        <div
          className={`d-flex align-items-center mb-3 mt-2 ${
            !showLabels ? "justify-content-center" : "justify-content-between"
          }`}
        >
          {showLabels && (
            <div className="d-flex align-items-center">
              <MdDashboard size={32} style={iconStyle} className="me-2" />
              <span className="fs-4 fw-bold text-white">Berger</span>
            </div>
          )}

          {/* Bouton réduire/agrandir (Desktop) */}
          <button
            type="button"
            className="btn p-0 border-0 sidebar-desktop-toggle"
            onClick={() => setIsCollapsed(!isCollapsed)}
            style={{ fontSize: "28px", background: "transparent" }}
            aria-label="Réduire ou agrandir le menu"
          >
            <MdMenu style={iconStyle} />
          </button>

          {/* Bouton fermer (Mobile) */}
          <button
            type="button"
            className="btn p-0 border-0 d-lg-none"
            onClick={() => setMobileOpen(false)}
            style={{ fontSize: "26px", background: "transparent" }}
            aria-label="Fermer le menu"
          >
            <MdClose style={iconStyle} />
          </button>
        </div>

        <hr style={{ borderColor: `${OR}99` }} />

        {/* NAVIGATION */}
        <ul className="nav nav-pills flex-column mb-auto">
          {renderLink("/berger/home", "Accueil", MdHome)}

          {renderSection("Gestion des brebis")}
          {renderLink("/berger/brebis", "Mes Brebis", MdPeople)}

          {renderSection("Suivi des cultes")}
          {renderLink("/berger/availabilities", "Disponibilités", MdEvent)}
          {renderLink("/berger/goals", "Objectifs", MdFlag)}
          {renderLink("/berger/stats", "Statistiques", MdBarChart)}

          {renderSection("Communication")}
          {renderLink("/berger/notifications", "Notifications", MdNotifications, nonLues)}
          {renderLink("/berger/feedback", "Feedback", MdFeedback)}

          {renderSection("Mon compte")}
          {renderLink("/berger/profile", "Mon profil", MdAccountCircle)}
        </ul>

        <hr style={{ borderColor: `${OR}99` }} />

        {/* DECONNEXION */}
        <div className="mt-auto">
          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            className={`sidebar-logout btn w-100 d-flex align-items-center gap-2 p-3 ${
              !showLabels ? "justify-content-center" : "justify-content-start"
            }`}
            style={{
              borderRadius: "12px",
              backgroundColor: "rgba(212, 168, 83, 0.14)",
              border: "none",
              color: OR,
              transition: "all 0.2s",
            }}
          >
            <MdLogout size={22} style={iconStyle} />
            {showLabels && <span className="fw-bold">Déconnexion</span>}
          </button>
        </div>
      </aside>

      {/* MODALE DE DECONNEXION */}
      {showLogoutModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(23, 37, 84, 0.7)",
            backdropFilter: "blur(4px)",
            zIndex: 2100,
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
                <div className="mb-3">
                  <MdLogout size={50} style={{ color: ACCENT }} />
                </div>

                <h5 className="fw-bold mb-3" style={{ color: BLEU_NUIT }}>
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