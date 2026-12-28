
// src/components/Sidebar.tsx

import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  MdLogout,
  MdAccountCircle,
  MdMenu,
  MdDashboard,
  MdPeople,
  MdChurch,
  MdNotifications,
  MdBarChart,
  MdEventAvailable,
  MdFlag
} from "react-icons/md";
import { GiSheep } from "react-icons/gi";

import { authService } from "../../Services/AuthService";

const BLEU_NUIT = "#172554";
const ACCENT = "#6D28D9";
const OR = "#D4A853";

const iconStyle: React.CSSProperties = {
  color: OR,
  flexShrink: 0,
  display: "block"
};

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  setIsCollapsed
}) => {
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const confirmLogout = async () => {
    try {
      await authService.logout();
      setShowLogoutModal(false);
      navigate("/");
    } catch (error) {
      console.error("Erreur lors de la déconnexion", error);
      setShowLogoutModal(false);
      navigate("/");
    }
  };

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
    justifyContent: isCollapsed ? "center" : "flex-start",
    width: "100%",
    padding: isCollapsed ? "11px 0" : "11px 15px",
    position: "relative" as const,
    boxSizing: "border-box" as const
  });

  const sectionStyle: React.CSSProperties = {
    color: OR,
    fontSize: "0.72rem",
    fontWeight: 700,
    letterSpacing: "1.2px",
    textTransform: "uppercase",
    padding: "15px 12px 7px"
  };

  const renderLink = (
    to: string,
    label: string,
    Icon: React.ElementType
  ) => (
    <li className="nav-item mb-1 sidebar-nav-item" key={to}>
      <NavLink
        to={to}
        end
        className={navLinkClasses}
        style={navLinkStyle}
        data-label={label}
        title={isCollapsed ? label : undefined}
      >
        <div className="sidebar-link-content">
          <Icon
            size={22}
            style={iconStyle}
            className={isCollapsed ? "" : "me-3"}
          />

          {!isCollapsed && <span>{label}</span>}
        </div>
      </NavLink>
    </li>
  );

  return (
    <>
      <style>{`
        /* =========================================
           SIDEBAR GENERALE
        ========================================= */

        .sidebar-container {
          box-sizing: border-box;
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

        /* =========================================
           SIDEBAR REDUITE : CENTRAGE DES ICONES
        ========================================= */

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

        .sidebar-container.collapsed .sidebar-link-content svg {
          margin: 0 !important;
          display: block;
          flex-shrink: 0;
        }

        /* =========================================
           TOOLTIP AU SURVOL
        ========================================= */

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
           BOUTON DECONNEXION REDUIT
        ========================================= */

        .sidebar-container.collapsed .sidebar-logout {
          justify-content: center !important;
          padding: 12px 0 !important;
        }

        .sidebar-container.collapsed .sidebar-logout svg {
          margin: 0 !important;
        }

        .sidebar-section {
          list-style: none;
          margin: 0;
          padding: 0;
        }
      `}</style>

      <div
        className={`d-flex flex-column flex-shrink-0 p-3 shadow sidebar-container ${
          isCollapsed ? "collapsed" : ""
        }`}
        style={{
          width: isCollapsed ? "80px" : "270px",
          minHeight: "100vh",
          backgroundColor: BLEU_NUIT,
          color: "#ffffff",
          borderRight: `1px solid ${OR}55`,
          transition: "all 0.3s ease",
          position: "fixed",
          left: 0,
          top: 0,
          zIndex: 1000,
          overflowY: "auto",
          overflowX: "hidden"
        }}
      >
        {/* EN-TETE ADMIN */}

        <div
          className={`d-flex align-items-center mb-3 mt-2 ${
            isCollapsed
              ? "justify-content-center"
              : "justify-content-between"
          }`}
        >
          {!isCollapsed && (
            <div className="d-flex align-items-center">
              <MdDashboard
                size={32}
                style={iconStyle}
                className="me-2"
              />

              <span className="fs-4 fw-bold text-white">
                Admin
              </span>
            </div>
          )}

          <button
            className="btn p-0 border-0"
            onClick={() => setIsCollapsed(!isCollapsed)}
            style={{
              fontSize: "28px",
              background: "transparent"
            }}
            aria-label="Réduire ou agrandir le menu"
          >
            <MdMenu style={iconStyle} />
          </button>
        </div>

        <hr style={{ borderColor: `${OR}99` }} />

        {/* NAVIGATION */}

        <ul className="nav nav-pills flex-column mb-auto">

          {/* GESTION DES PERSONNES */}

          {!isCollapsed && (
            <li style={sectionStyle}>
              Gestion des personnes
            </li>
          )}

          {renderLink("/admin/users", "Utilisateurs", MdPeople)}

          {renderLink("/admin/brebis", "Brebis", GiSheep)}

          {/* GESTION DES CULTES */}

          {!isCollapsed && (
            <li style={sectionStyle}>
              Gestion des cultes
            </li>
          )}

          {renderLink(
            "/admin/sundays",
            "Culte du dimanche",
            MdChurch
          )}

          {renderLink(
            "/admin/availabilities",
            "Disponibilités",
            MdEventAvailable
          )}

          {renderLink("/admin/goals", "Objectifs", MdFlag)}

          {/* SUIVI ET STATISTIQUES */}

          {!isCollapsed && (
            <li style={sectionStyle}>
              Suivi et statistiques
            </li>
          )}

          {renderLink(
            "/admin/stats",
            "Statistiques",
            MdBarChart
          )}

          {/* COMMUNICATION */}

          {!isCollapsed && (
            <li style={sectionStyle}>
              Communication
            </li>
          )}

          {renderLink(
            "/admin/notifications",
            "Notifications",
            MdNotifications
          )}

          {/* MON COMPTE */}

          {!isCollapsed && (
            <li style={sectionStyle}>
              Mon compte
            </li>
          )}

          {renderLink(
            "/admin/profile",
            "Mon profil",
            MdAccountCircle
          )}
        </ul>

        <hr style={{ borderColor: `${OR}99` }} />

        {/* DECONNEXION */}

        <div className="mt-auto">
          <button
            onClick={() => setShowLogoutModal(true)}
            className={`sidebar-logout btn w-100 d-flex align-items-center gap-2 p-3 ${
              isCollapsed
                ? "justify-content-center"
                : "justify-content-start"
            }`}
            style={{
              borderRadius: "12px",
              backgroundColor: "rgba(212, 168, 83, 0.14)",
              border: "none",
              color: OR,
              transition: "all 0.2s"
            }}
          >
            <MdLogout size={22} style={iconStyle} />

            {!isCollapsed && (
              <span className="fw-bold">Déconnexion</span>
            )}
          </button>
        </div>
      </div>

      {/* MODAL DE DECONNEXION */}

      {showLogoutModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(23, 37, 84, 0.7)",
            backdropFilter: "blur(4px)",
            zIndex: 1050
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
                border: `2px solid ${OR}`
              }}
            >
              <div className="modal-body p-4 text-center">
                <div className="mb-3">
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
                      borderRadius: "10px"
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
                      borderRadius: "10px"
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
