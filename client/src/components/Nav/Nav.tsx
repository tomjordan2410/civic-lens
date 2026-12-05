import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import Offcanvas from "bootstrap/js/dist/offcanvas";
import "./Nav.css";

export default function Nav({ onLogout, onCreate, onFeed }: { onLogout: () => void; onCreate: () => void; onFeed: () => void }) {
    const { pathname } = useLocation();
    const isFeed = pathname === "/issues";
    const menuRef = useRef<HTMLDivElement>(null);
    const drawerRef = useRef<Offcanvas | null>(null);

    useEffect(() => {
        const drawer = new Offcanvas(menuRef.current!);
        drawerRef.current = drawer;
        return () => {
            drawer.dispose();
            drawerRef.current = null;
        };
    }, []);

    const handleAction = (action: () => void) => {
        const menu = menuRef.current!;
        if (menu.classList.contains("show")) {
            menu.addEventListener("hidden.bs.offcanvas", action, { once: true });
            drawerRef.current!.hide();
        } else {
            action();
        }
    };

    return (
    <nav className="civic-navbar navbar navbar-expand-sm bg-primary" data-bs-theme="dark" aria-label="Main navigation">
        <div className="container-fluid">
            <span className="navbar-brand fw-bold">Civic Lens</span>
            <button
                className="navbar-toggler"
                type="button"
                onClick={() => drawerRef.current!.show()}
                aria-controls="civic-menu"
                aria-label="Open navigation menu"
            >
                <span className="navbar-toggler-icon" aria-hidden="true" />
            </button>
            <div
                ref={menuRef}
                className="offcanvas offcanvas-end bg-primary"
                tabIndex={-1}
                id="civic-menu"
                aria-labelledby="civic-menu-title"
            >
                <div className="offcanvas-header">
                    <h2 className="offcanvas-title h5" id="civic-menu-title">Menu</h2>
                    <button
                        className="btn-close"
                        type="button"
                        onClick={() => drawerRef.current!.hide()}
                        aria-label="Close navigation menu"
                    />
                </div>
                <div className="offcanvas-body">
                    <div className="navbar-nav nav-pills ms-auto gap-2">
                        <button className="nav-link px-3" type="button" onClick={() => handleAction(isFeed ? onCreate : onFeed)}>
                            {isFeed ? "Make a New Post" : "Back to Feed"}
                        </button>
                        <button className="nav-link px-3" type="button" onClick={() => handleAction(onLogout)}>
                            Log out
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </nav>
    );
}
