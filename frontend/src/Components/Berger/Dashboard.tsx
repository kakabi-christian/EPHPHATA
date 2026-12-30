import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
//@ts-ignore
import '../../App.css';
import Sidebar from '../Berger/Sidebar';
import TopBarAdmin from '../Admin/TopBarAdmin';

const DashboardBerger: React.FC = () => {
    // État pour la réduction de la sidebar (desktop)
    const [isCollapsed, setIsCollapsed] = useState(true);
    // État pour le tiroir off-canvas (mobile)
    const [isMobileOpen, setIsMobileOpen] = useState(false);

    return (
        <div
            className="d-flex"
            style={{
                minHeight: '100vh',
                backgroundColor: 'var(--eph-surface)',
                overflowX: 'hidden',
            }}
        >
            {/* 1. SIDEBAR Berger */}
            <Sidebar
                isCollapsed={isCollapsed}
                setIsCollapsed={setIsCollapsed}
                isMobileOpen={isMobileOpen}
                setIsMobileOpen={setIsMobileOpen}
            />

            {/* 2. ZONE DE DROITE (TopBar + Contenu) */}
            <div
                className={`d-flex flex-column flex-grow-1 berger-main-wrapper ${
                    isCollapsed ? 'sidebar-collapsed' : 'sidebar-expanded'
                }`}
                style={{
                    minHeight: '100vh',
                    minWidth: 0,
                    width: '100%',
                    backgroundColor: 'var(--eph-surface)',
                }}
            >
                <TopBarAdmin onMenuClick={() => setIsMobileOpen(true)} />

                {/* CONTENU DYNAMIQUE DES PAGES */}
                <main className="py-3 py-md-4 px-3 px-md-4 flex-grow-1">
                    <div className="container-fluid p-0 animate__animated animate__fadeIn">
                        <Outlet />
                    </div>
                </main>

                {/* Footer */}
                <footer
                    className="px-3 px-md-4 py-3 text-center"
                    style={{
                        fontSize: '0.85rem',
                        color: 'var(--eph-text-muted)',
                        borderTop: '1px solid var(--eph-or-doux)',
                    }}
                >
                    &copy; {new Date().getFullYear()}{' '}
                    <strong style={{ color: 'var(--eph-violet-royal)' }}>EPHPHATA</strong> — Église de Limoges, espace de gestion.
                </footer>
            </div>

            <style>{`
                body {
                    overflow-x: hidden;
                    background-color: var(--eph-surface);
                }

                .berger-main-wrapper {
                    margin-left: 0;
                    transition: margin-left 0.3s ease;
                }

                @media (min-width: 992px) {
                    .berger-main-wrapper.sidebar-collapsed {
                        margin-left: 80px;
                    }
                    .berger-main-wrapper.sidebar-expanded {
                        margin-left: 280px;
                    }
                }

                .animate__fadeIn {
                    animation-duration: 0.6s;
                }

                /* Scrollbar personnalisée */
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