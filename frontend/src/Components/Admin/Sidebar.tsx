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
  MdNotifications
} from "react-icons/md";
import { authService } from "../../Services/AuthService";

/* ============================================================
   THEME — mêmes couleurs que App.css
   ============================================================ */
const BLEU_NUIT = "#172554";
const ACCENT = "#6D28D9";
const OR = "#D4A853";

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

  // Le menu s'adapte au rôle de la personne connectée
  const role = authService.getStoredUser()?.role === "admin" ? "admin" : "berger";
  const estAdmin = role === "admin";
  const lienPrincipal = estAdmin ? "/admin/users" : "/berger/brebis";
  const titrePrincipal = estAdmin ? "Utilisateurs" : "Mes Brebis";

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
    position: "relative" as const
  });

  return (
    <>
      <style>{`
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
      `}</style>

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
          zIndex: 1000
        }}
      >
        {/* HEADER */}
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
              <div className="d-flex flex-column">
                <span
                  className="fs-4 fw-bold text-white"
                  style={{ lineHeight: "1.2" }}
                >
                  {estAdmin ? "Admin" : "Berger"}
                </span>
              </div>
            </div>
          )}

          <button
            className="btn text-white p-0 border-0"
            onClick={() => setIsCollapsed(!isCollapsed)}
            style={{ fontSize: "28px" }}
          >
            <MdMenu style={{ color: OR }} />
          </button>
        </div>

        <hr
          style={{
            backgroundColor: OR,
            height: "1px",
            border: "none"
          }}
        />

        {/* MENU PRINCIPAL */}
        <ul className="nav nav-pills flex-column mb-auto">

          {/* UTILISATEURS (admin) ou BREBIS (berger) */}
          <li className="nav-item mb-2">
            <NavLink
              to={lienPrincipal}
              className={navLinkClasses}
              style={navLinkStyle}
              data-label={titrePrincipal}
            >
              <div className="d-flex align-items-center">
                <MdPeople
                  className={isCollapsed ? "" : "me-2"}
                  size={22}
                />
                {!isCollapsed && <span>{titrePrincipal}</span>}
              </div>
            </NavLink>
          </li>

          {/* CULTE DU DIMANCHE */}
          <li className="nav-item mb-2">
            <NavLink
              to={`/${role}/sundays`}
              className={navLinkClasses}
              style={navLinkStyle}
              data-label="Culte du dimanche"
            >
              <div className="d-flex align-items-center">
                <MdChurch
                  className={isCollapsed ? "" : "me-2"}
                  size={22}
                  style={{ color: OR }}
                />
                {!isCollapsed && (
                  <span>Culte du dimanche</span>
                )}
              </div>
            </NavLink>
          </li>
          {/* NOTIFICATIONS */}
          <li className="nav-item mb-2">
            <NavLink
              to={`/${role}/notifications`}
              className={navLinkClasses}
              style={navLinkStyle}
              data-label="Notifications"
            >
              <div className="d-flex align-items-center">
                <MdNotifications
                  className={isCollapsed ? "" : "me-2"}
                  size={22}
                  style={{ color: OR }}
                />
                {!isCollapsed && (
                  <span>Notifications</span>
                )}
              </div>
            </NavLink>
          </li>

          {/* MON PROFIL */}
          <li className="nav-item mb-2">
            <NavLink
              to={`/${role}/profile`}
              className={navLinkClasses}
              style={navLinkStyle}
              data-label="Mon Profil"
            >
              <div className="d-flex align-items-center">
                <MdAccountCircle
                  className={isCollapsed ? "" : "me-2"}
                  size={22}
                />
                {!isCollapsed && <span>Mon Profil</span>}
              </div>
            </NavLink>
          </li>

        </ul>

        <hr
          style={{
            backgroundColor: OR,
            height: "1px",
            border: "none"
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
              transition: "all 0.2s"
            }}
          >
            <MdLogout size={22} />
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
                  <MdLogout size={50} style={{ color: ACCENT }} />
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