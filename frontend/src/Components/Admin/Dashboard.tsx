import React, { useCallback, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
//@ts-ignore
import '../../App.css';
import TopBarAdmin from './TopBarAdmin';

const Dashboard: React.FC = () => {
    // État pour la réduction de la sidebar admin (desktop)
    const [isCollapsed, setIsCollapsed] = useState(true);
    // État pour le tiroir mobile (< 992px)
    const [isMobileOpen, setIsMobileOpen] = useState(false);

    const handleCloseMobile = useCallback(() => {
        setIsMobileOpen(false);
    }, []);

    return (
        <div className="d-flex admin-layout" style={{ minHeight: '100dvh', backgroundColor: 'var(--eph-surface)' }}>
            {/* 1. SIDEBAR ADMIN (Tiroir mobile + Fixe desktop) */}
            <Sidebar
                isCollapsed={isCollapsed}
                setIsCollapsed={setIsCollapsed}
                isMobileOpen={isMobileOpen}
                onCloseMobile={handleCloseMobile}
            />

            {/* 2. ZONE DE DROITE (TopBar + Contenu Admin) */}
            <div
                className={`d-flex flex-column flex-grow-1 admin-main-shell ${
                    isCollapsed ? 'is-collapsed' : 'is-expanded'
                }`}
            >
                <TopBarAdmin onMenuClick={() => setIsMobileOpen(true)} />

                {/* CONTENU DYNAMIQUE DES PAGES ADMIN */}
                <main className="py-4 px-3 px-md-4 flex-grow-1">
                    <div className="container-fluid p-0 animate__animated animate__fadeIn">
                        <Outlet />
                    </div>
                </main>

                {/* Footer Admin */}
                <footer
                    className="px-4 py-3 text-center"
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

                .admin-layout {
                    width: 100%;
                    overflow-x: clip;
                }

                .admin-main-shell {
                    margin-left: 0;
                    min-height: 100dvh;
                    min-width: 0;
                    width: 100%;
                    background-color: var(--eph-surface);
                    transition: margin-left 0.3s ease;
                }

                @media (min-width: 992px) {
                    .admin-main-shell.is-collapsed {
                        margin-left: 80px;
                        width: calc(100% - 80px);
                    }
                    .admin-main-shell.is-expanded {
                        margin-left: 270px;
                        width: calc(100% - 270px);
                    }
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

export default Dashboard;