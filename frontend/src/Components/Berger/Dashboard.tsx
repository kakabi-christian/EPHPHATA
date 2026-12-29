import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
//@ts-ignore
import '../../App.css';
import Sidebar from '../Berger/Sidebar';
import TopBarAdmin from '../Admin/TopBarAdmin';
const DashboardBerger: React.FC = () => {
    // État pour la réduction de la sidebar admin
    const [isCollapsed, setIsCollapsed] = useState(true);

    return (
        <div className="d-flex" style={{ minHeight: '100vh', backgroundColor: 'var(--eph-surface)' }}>

            {/* 1. SIDEBAR Berger (Fixe) */}
            <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />

            {/* 2. ZONE DE DROITE (TopBar + Contenu Admin) */}
            <div
                className="d-flex flex-column flex-grow-1"
                style={{
                    // Ajustement dynamique pour laisser la place à la Sidebar admin
                    marginLeft: isCollapsed ? '80px' : '280px',
                    transition: 'margin-left 0.3s ease',
                    minHeight: '100vh',
                    minWidth: 0,
                    backgroundColor: 'var(--eph-surface)'
                }}
            >
                <TopBarAdmin />

                {/* CONTENU DYNAMIQUE DES PAGES ADMIN (petite marge à gauche et à droite) */}
                <main className="py-4 px-3 px-md-4 flex-grow-1">
                    {/* Petit badge pour indiquer qu'on est en mode Admin */}
                    

                    <div className="container-fluid p-0 animate__animated animate__fadeIn">
                        <Outlet />
                    </div>
                </main>

                {/* Footer Admin */}
                <footer className="px-4 py-3 text-center" style={{ fontSize: '0.85rem', color: 'var(--eph-text-muted)', borderTop: '1px solid var(--eph-or-doux)' }}>
                    &copy; {new Date().getFullYear()} <strong style={{ color: 'var(--eph-violet-royal)' }}>EPHPHATA</strong> — Église de Limoges, espace de gestion.
                </footer>
            </div>

            <style>{`
                body {
                    overflow-x: hidden;
                    background-color: var(--eph-surface);
                }
                .animate__fadeIn {
                    animation-duration: 0.6s;
                }
                /* Scrollbar personnalisée pour la zone admin */
                ::-webkit-scrollbar {
                    width: 6px;
                }
                ::-webkit-scrollbar-track {
                    background: var(--eph-surface-subtle);
                }
                ::-webkit-scrollbar-thumb {
                    background: var(--eph-violet-royal);
                    border-radius: 10px;
                }
            `}</style>
        </div>
    );
};

export default DashboardBerger;