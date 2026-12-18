import { useState, useEffect }               from 'react';
import { NavLink, useNavigate, useLocation }   from 'react-router-dom';
import { useAuth }                           from '../../context/AuthContext';
import { notificationAPI }                   from '../../api';
import EditorialFooter                       from './EditorialFooter';
import ThemeToggle                           from './ThemeToggle';
import toast                                 from 'react-hot-toast';

const NAV_ITEMS = [
    { path: '/dashboard',     label: 'Dashboard'     },
    { path: '/workouts',      label: 'Workouts'      },
    { path: '/nutrition',     label: 'Nutrition'     },
    { path: '/feed',          label: 'Feed'          },
    { path: '/challenges',    label: 'Challenges'    },
    { path: '/notifications', label: 'Notifications' },
];

const Layout = ({ children }) => {
    const [drawerOpen,  setDrawerOpen]  = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const { user, logout }              = useAuth();
    const navigate                      = useNavigate();
    const location                      = useLocation();

    // ── Fetch unread notification count ───────────────────────
    useEffect(() => {
        const fetchUnread = async () => {
            try {
                const res = await notificationAPI.getUnreadCount();
                setUnreadCount(res.data.unreadCount);
            } catch {
                // silently fail — don't block the UI
            }
        };

        fetchUnread();
        const interval = setInterval(fetchUnread, 30000);
        return () => clearInterval(interval);
    }, []);

    // Close drawer on route change
    useEffect(() => {
        setDrawerOpen(false);
    }, [location.pathname]);

    const handleLogout = () => {
        logout();
        toast.success('Logged out successfully');
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-canvas text-ink flex flex-col">

            {/* ── Top Utility Header ────────────────────────────── */}
            <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-border">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-2">

                    {/* Left: Menu Trigger */}
                    <div className="flex items-center justify-self-start">
                        <button
                            onClick={() => setDrawerOpen(true)}
                            aria-label="Open navigation menu"
                            className="w-10 h-10 rounded-full border border-border flex flex-col items-center justify-center gap-1 hover:border-ink transition"
                        >
                            <span className="w-4 h-[1.5px] bg-ink block" />
                            <span className="w-4 h-[1.5px] bg-ink block" />
                        </button>
                    </div>

                    {/* Center: Brand Wordmark */}
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="justify-self-center font-display font-extrabold text-lg sm:text-xl tracking-[0.16em] uppercase text-ink hover:opacity-80 transition"
                    >
                        FITAPP
                    </button>

                    {/* Right: Theme Toggle, Notifications, Profile & Logout */}
                    <div className="flex items-center gap-1.5 sm:gap-2 justify-self-end">
                        <ThemeToggle />

                        <button
                            onClick={() => navigate('/notifications')}
                            aria-label="Notifications"
                            className="relative h-10 px-2.5 sm:px-3 rounded-full border border-border bg-card flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] hover:border-ink transition"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                            {unreadCount > 0 && (
                                <span className="bg-cta text-cta-ink text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </button>

                        <button
                            onClick={() => navigate(`/profile/${user?._id}`)}
                            className="h-10 pl-1.5 pr-1.5 md:pr-3 rounded-full border border-border bg-card flex items-center gap-2 hover:border-ink transition"
                        >
                            {user?.profilePicture ? (
                                <img
                                    src={user.profilePicture}
                                    alt="avatar"
                                    className="w-7 h-7 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-7 h-7 rounded-full bg-cta text-cta-ink flex items-center justify-center text-xs font-bold">
                                    {user?.name?.charAt(0).toUpperCase()}
                                </div>
                            )}
                            <span className="hidden md:inline text-xs font-medium uppercase tracking-[0.12em] max-w-[90px] truncate">
                                {user?.name?.split(' ')[0]}
                            </span>
                        </button>

                        <button
                            onClick={handleLogout}
                            title="Logout"
                            className="hidden sm:inline-flex h-10 px-3.5 rounded-full border border-border bg-card items-center text-[10px] font-medium uppercase tracking-[0.16em] text-muted hover:text-red-500 hover:border-red-400 transition"
                        >
                            Logout
                        </button>
                    </div>
                </div>

                {/* ── Sub-Header Pill Nav Bar (hidden on mobile) ───── */}
                <div className="hidden md:block border-t border-border bg-canvas">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-center">
                        <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                            {NAV_ITEMS.slice(0, 5).map((item) => (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    className={({ isActive }) => `
                                        px-3.5 py-1.5 rounded-full text-[10px] font-medium uppercase tracking-[0.16em]
                                        border whitespace-nowrap transition
                                        ${isActive
                                            ? 'bg-cta border-cta text-cta-ink'
                                            : 'bg-card border-border text-muted hover:border-ink hover:text-ink'
                                        }
                                    `}
                                >
                                    {item.label}
                                </NavLink>
                            ))}
                        </nav>
                    </div>
                </div>
            </header>

            {/* ── Slide-Out Navigation Drawer ───────────────────── */}
            {drawerOpen && (
                <div className="fixed inset-0 z-50 flex">
                    <div
                        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                        onClick={() => setDrawerOpen(false)}
                    />
                    <aside className="relative z-10 w-80 max-w-[85vw] bg-card border-r border-border flex flex-col justify-between p-6">
                        <div>
                            <div className="flex items-center justify-between pb-6 border-b border-border">
                                <div>
                                    <h2 className="font-display font-bold text-lg tracking-[0.14em] uppercase">
                                        FITAPP
                                    </h2>
                                    <p className="text-[10px] uppercase tracking-[0.2em] text-muted mt-0.5">
                                        Track · Connect · Achieve
                                    </p>
                                </div>
                                <button
                                    onClick={() => setDrawerOpen(false)}
                                    className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-sm hover:border-ink"
                                >
                                    ✕
                                </button>
                            </div>

                            <nav className="mt-6 space-y-1.5">
                                {NAV_ITEMS.map((item, idx) => (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        className={({ isActive }) => `
                                            flex items-center justify-between px-4 py-3 rounded-xl text-xs uppercase tracking-[0.16em] font-medium transition
                                            ${isActive
                                                ? 'bg-cta text-cta-ink'
                                                : 'text-ink hover:bg-stone-soft'
                                            }
                                        `}
                                    >
                                        <span className="flex items-center gap-3">
                                            <span className="font-display text-[10px] opacity-60">
                                                0{idx + 1}
                                            </span>
                                            <span>{item.label}</span>
                                        </span>
                                        {item.path === '/notifications' && unreadCount > 0 && (
                                            <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                                {unreadCount}
                                            </span>
                                        )}
                                    </NavLink>
                                ))}
                            </nav>
                        </div>

                        <div className="pt-6 border-t border-border space-y-3">
                            <div className="flex items-center justify-between px-1">
                                <span className="text-[10px] uppercase tracking-[0.18em] text-muted">
                                    Appearance
                                </span>
                                <ThemeToggle />
                            </div>
                            <div
                                onClick={() => navigate(`/profile/${user?._id}`)}
                                className="flex items-center gap-3 p-3 rounded-xl bg-stone-soft cursor-pointer hover:bg-stone transition"
                            >
                                <div className="w-9 h-9 rounded-full bg-cta text-cta-ink flex items-center justify-center font-bold text-sm">
                                    {user?.name?.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-ink truncate">{user?.name}</p>
                                    <p className="text-[11px] text-muted truncate">
                                        {user?.isGuest ? 'Guest session' : user?.email}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="w-full py-2.5 rounded-full border border-border text-xs uppercase tracking-[0.16em] text-muted hover:text-red-500 hover:border-red-400 transition"
                            >
                                Logout
                            </button>
                        </div>
                    </aside>
                </div>
            )}

            {/* ── Main Content ──────────────────────────────────── */}
            <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {children}
            </main>

            {/* ── Editorial Dark Footer ─────────────────────────── */}
            <EditorialFooter />
        </div>
    );
};

export default Layout;
