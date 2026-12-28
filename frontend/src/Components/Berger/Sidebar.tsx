
// src/components/Sidebar.tsx

import React, { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  MdLogout,
  MdAccountCircle,
  MdMenu,
  MdDashboard,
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
};

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  setIsCollapsed,
}) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [showLogoutModal, setShowLogoutModal] = useState(false);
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
      window.removeEventListener(
        "notifications:read",
        majNotifications
      );
    };
  }, [pathname]);

  /* ============================================================
     DECONNEXION
     ============================================================ */

  const confirmLogout = async () => {
    try {
      await authService.logout();

      setShowLogoutModal(false);
      navigate("/");
    } catch (error) {
      console.error("Erreur lors de la déconnexion", error);

      localStorage.removeItem("auth_token");
      localStorage.removeItem("user_data");

      setShowLogoutModal(false);
      navigate("/");
    }
  };

  /* ============================================================
     STYLES DES LIENS
     ============================================================ */

  const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "nav-link active fw-bold shadow-sm"
      : "nav-link text-white fw-bold opacity-75 hover-opacity-100";

  const navLinkStyle = ({ isActive }: { isActive: boolean }) => ({
    borderRadius: "10px",
    transition: "all 0.3s ease",
    backgroundColor: isActive ? ACCENT : "transparent",
    color: "#ffffff",
    boxShadow: isActive ? `inset 3px 0 0 ${OR}` : "none",
    display: "flex",
    alignItems: "center",
    justifyContent: isCollapsed ? "center" : "space-between",
    padding: isCollapsed ? "10px 0" : "10px 15px",
    position: "relative" as const,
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
    <li className="nav-item mb-2" key={to}>
      <NavLink
        to={to}
        className={navLinkClasses}
        style={navLinkStyle}
        data-label={label}
      >
        <div className="d-flex align-items-center">
          <span className="position-relative d-inline-flex">
            <Icon
              size={22}
              style={iconStyle}
              className={isCollapsed ? "" : "me-2"}
            />

            {badge !== undefined && badge > 0 && (
              <span
                className="sidebar-badge"
                aria-label={`${badge} notifications non lues`}
              >
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </span>

          {!isCollapsed && <span>{label}</span>}
        </div>
      </NavLink>
    </li>
  );

  /* ============================================================
     TITRE DE SECTION
     ============================================================ */

  const renderSection = (label: string) =>
    !isCollapsed && (
      <div
        className="px-3 mt-3 mb-2 text-uppercase fw-bold"
        style={{
          color: OR,
          fontSize: "0.68rem",
          letterSpacing: "1px",
        }}
      >
        {label}
      </div>
    );

  return (
    <>
      <style>
        {`
          .sidebar-container.collapsed .nav-item .nav-link::after {
            content: attr(data-label);
            position: absolute;
            left: 100%;
            margin-left: 15px;
            padding: 5px 10px;
            background: ${OR};
            color: ${BLEU_NUIT};
            font-weight: 600;
            border-radius: 5px;
            white-space: nowrap;
            opacity: 0;
            visibility: hidden;
            transition: 0.2s ease;
            z-index: 2000;
            font-size: 0.8rem;
            box-shadow: 0 4px 6px rgba(0,0,0,0.2);
          }

          .sidebar-container.collapsed .nav-item .nav-link:hover::after {
            opacity: 1;
            visibility: visible;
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
        `}
      </style>

      <div
        className={`d-flex flex-column flex-shrink-0 p-3 shadow sidebar-container ${
          isCollapsed ? "collapsed" : ""
        }`}
        style={{
          width: isCollapsed ? "80px" : "280px",
          minHeight: "100vh",
          backgroundColor: BLEU_NUIT,
          color: "#ffffff",
          borderRight: `1px solid ${OR}55`,
          transition: "all 0.3s ease",
          position: "fixed",
          left: 0,
          top: 0,
          zIndex: 1000,
        }}
      >
        {/* EN-TETE */}

        <div
          className={`d-flex align-items-center mb-4 mt-2 ${
            isCollapsed
              ? "justify-content-center"
              : "justify-content-between"
          }`}
        >
          {!isCollapsed && (
            <div className="d-flex align-items-center text-decoration-none">
              <MdDashboard
                style={{ color: OR }}
                className="me-2"
                size={32}
              />

              <span
                className="fs-4 fw-bold text-white"
                style={{ lineHeight: "1.2" }}
              >
                Berger
              </span>
            </div>
          )}

          <button
            className="btn text-white p-0 border-0"
            onClick={() => setIsCollapsed(!isCollapsed)}
            style={{ fontSize: "28px" }}
            aria-label="Réduire ou agrandir le menu"
          >
            <MdMenu style={{ color: OR }} />
          </button>
        </div>

        <hr
          style={{
            backgroundColor: OR,
            height: "1px",
            border: "none",
          }}
        />

        {/* NAVIGATION */}

        <ul className="nav nav-pills flex-column mb-auto">

          {/* GESTION DES BREBIS */}

          {renderSection("Gestion des brebis")}

          {renderLink(
            "/berger/brebis",
            "Mes Brebis",
            MdPeople
          )}

          {/* SUIVI DES CULTES */}

          {renderSection("Suivi des cultes")}

          {renderLink(
            "/berger/availabilities",
            "Disponibilités",
            MdEvent
          )}

          {renderLink(
            "/berger/goals",
            "Objectifs",
            MdFlag
          )}

          {renderLink(
            "/berger/stats",
            "Statistiques",
            MdBarChart
          )}

          {/* COMMUNICATION */}

          {renderSection("Communication")}

          {renderLink(
            "/berger/notifications",
            "Notifications",
            MdNotifications,
            nonLues
          )}

          {renderLink(
            "/berger/feedback",
            "Feedback",
            MdFeedback
          )}

          {/* MON COMPTE */}

          {renderSection("Mon compte")}

          {renderLink(
            "/berger/profile",
            "Mon profil",
            MdAccountCircle
          )}

        </ul>

        <hr
          style={{
            backgroundColor: OR,
            height: "1px",
            border: "none",
          }}
        />

        {/* DECONNEXION */}

        <div className="mt-auto">
          <button
            onClick={() => setShowLogoutModal(true)}
            className={`btn w-100 d-flex align-items-center gap-2 p-3 ${
              isCollapsed
                ? "justify-content-center"
                : "justify-content-start"
            }`}
            style={{
              borderRadius: "12px",
              backgroundColor: "rgba(212, 168, 83, 0.14)",
              border: "none",
              color: OR,
              transition: "all 0.2s",
            }}
          >
            <MdLogout size={22} />

            {!isCollapsed && (
              <span className="fw-bold">Déconnexion</span>
            )}
          </button>
        </div>
      </div>

      {/* MODALE DE DECONNEXION */}

      {showLogoutModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(23, 37, 84, 0.7)",
            backdropFilter: "blur(4px)",
            zIndex: 1050,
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
                  <MdLogout
                    size={50}
                    style={{ color: ACCENT }}
                  />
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
