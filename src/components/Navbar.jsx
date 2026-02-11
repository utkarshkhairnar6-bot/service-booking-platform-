import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    Menu,
    X,
    ChevronDown,
    User,
    LogOut,
    LayoutDashboard,
    Shield,
    Wrench,
} from 'lucide-react';

export default function Navbar() {
    const { isAuthenticated, user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const profileRef = useRef(null);

    // Scroll listener for background blur
    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 10);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Close dropdown on outside click
    useEffect(() => {
        const handleClick = (e) => {
            if (profileRef.current && !profileRef.current.contains(e.target)) {
                setProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    // Close mobile menu on route change
    useEffect(() => {
        setMobileOpen(false);
        setProfileOpen(false);
    }, [location.pathname]);

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const getDashboardLink = () => {
        if (!user) return '/dashboard';
        const map = { admin: '/admin', agent: '/agent', user: '/dashboard' };
        return map[user.role] || '/dashboard';
    };

    const getRoleLabel = () => {
        if (!user) return '';
        const map = { admin: 'Admin', agent: 'Agent', user: 'User' };
        return map[user.role] || 'User';
    };

    const isActive = (path) => location.pathname === path;

    return (
        <header
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
                    ? 'bg-white/80 backdrop-blur-xl border-b border-surface-200 shadow-sm'
                    : 'bg-white/0'
                }`}
        >
            <div className="section-container">
                <div className="flex h-16 items-center justify-between">
                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 group">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 transition-transform duration-200 group-hover:scale-105">
                            <Wrench className="h-5 w-5 text-white" />
                        </div>
                        <span className="text-xl font-bold text-surface-900 tracking-tight">
                            Serve<span className="text-primary-600">X</span>
                        </span>
                    </Link>

                    {/* Desktop Nav */}
                    <nav className="hidden md:flex items-center gap-1">
                        {[
                            { to: '/', label: 'Home' },
                            { to: '/services', label: 'Services' },
                            { to: '/about', label: 'About' },
                        ].map(({ to, label }) => (
                            <Link
                                key={to}
                                to={to}
                                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${isActive(to)
                                        ? 'text-primary-600 bg-primary-50'
                                        : 'text-surface-600 hover:text-surface-900 hover:bg-surface-50'
                                    }`}
                            >
                                {label}
                            </Link>
                        ))}
                    </nav>

                    {/* Right Side */}
                    <div className="hidden md:flex items-center gap-3">
                        {isAuthenticated ? (
                            <div className="relative" ref={profileRef}>
                                <button
                                    onClick={() => setProfileOpen(!profileOpen)}
                                    className="flex items-center gap-2 rounded-xl border border-surface-200 bg-white px-3 py-1.5 text-sm font-medium text-surface-700 shadow-sm transition-all hover:border-surface-300 hover:shadow-md"
                                    id="profile-menu-button"
                                >
                                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-100 text-primary-700">
                                        <User className="h-4 w-4" />
                                    </div>
                                    <span className="max-w-[120px] truncate">{user?.name || 'Account'}</span>
                                    <ChevronDown className={`h-4 w-4 text-surface-400 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {/* Dropdown */}
                                {profileOpen && (
                                    <div className="absolute right-0 mt-2 w-56 rounded-xl border border-surface-200 bg-white p-1.5 shadow-lg animate-scale-in">
                                        <div className="px-3 py-2 border-b border-surface-100 mb-1">
                                            <p className="text-sm font-medium text-surface-900 truncate">{user?.name}</p>
                                            <p className="text-xs text-surface-500 truncate">{user?.email}</p>
                                            <span className="badge-primary mt-1">{getRoleLabel()}</span>
                                        </div>
                                        <Link
                                            to={getDashboardLink()}
                                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 transition-colors"
                                        >
                                            <LayoutDashboard className="h-4 w-4" />
                                            Dashboard
                                        </Link>
                                        {user?.role === 'admin' && (
                                            <Link
                                                to="/admin"
                                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 transition-colors"
                                            >
                                                <Shield className="h-4 w-4" />
                                                Admin Panel
                                            </Link>
                                        )}
                                        <button
                                            onClick={handleLogout}
                                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-danger-500 hover:bg-red-50 transition-colors"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            Sign out
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                <Link to="/login" className="btn-ghost text-sm">
                                    Sign in
                                </Link>
                                <Link to="/register" className="btn-primary text-sm">
                                    Get Started
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Mobile Toggle */}
                    <button
                        onClick={() => setMobileOpen(!mobileOpen)}
                        className="md:hidden rounded-lg p-2 text-surface-600 hover:bg-surface-100 transition-colors"
                        id="mobile-menu-toggle"
                    >
                        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            {mobileOpen && (
                <div className="md:hidden border-t border-surface-200 bg-white/95 backdrop-blur-xl animate-slide-down">
                    <div className="section-container py-4 space-y-1">
                        {[
                            { to: '/', label: 'Home' },
                            { to: '/services', label: 'Services' },
                            { to: '/about', label: 'About' },
                        ].map(({ to, label }) => (
                            <Link
                                key={to}
                                to={to}
                                className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive(to)
                                        ? 'text-primary-600 bg-primary-50'
                                        : 'text-surface-600 hover:bg-surface-50'
                                    }`}
                            >
                                {label}
                            </Link>
                        ))}

                        <div className="border-t border-surface-100 pt-3 mt-3">
                            {isAuthenticated ? (
                                <>
                                    <Link
                                        to={getDashboardLink()}
                                        className="block rounded-lg px-3 py-2.5 text-sm font-medium text-surface-700 hover:bg-surface-50"
                                    >
                                        Dashboard
                                    </Link>
                                    <button
                                        onClick={handleLogout}
                                        className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-danger-500 hover:bg-red-50"
                                    >
                                        Sign out
                                    </button>
                                </>
                            ) : (
                                <div className="flex flex-col gap-2">
                                    <Link to="/login" className="btn-secondary text-sm justify-center">
                                        Sign in
                                    </Link>
                                    <Link to="/register" className="btn-primary text-sm justify-center">
                                        Get Started
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}
