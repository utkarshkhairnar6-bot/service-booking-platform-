import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ShoppingCart } from 'lucide-react';

export default function Navbar() {
    const { isAuthenticated, logout, user } = useAuth();
    const { cartItems } = useCart();
    // ... logic

    return (
        <nav className="sticky top-0 z-50 border-b border-surface-200 bg-white/80 backdrop-blur-md">
            <div className="section-container flex h-16 items-center justify-between">
                {/* Logo */}
                <Link to="/" className="flex items-center gap-2 text-2xl font-bold text-primary-600">
                    <div className="h-8 w-8 rounded-lg bg-primary-600 text-white flex items-center justify-center">S</div>
                    ServeX
                </Link>

                {/* Desktop Nav */}
                <div className="hidden md:flex items-center gap-8">
                    <Link to="/services/all" className="text-sm font-medium text-surface-600 hover:text-primary-600">Services</Link>
                    <Link to="/about" className="text-sm font-medium text-surface-600 hover:text-primary-600">About</Link>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-4">
                    {/* Cart Icon */}
                    <Link to="/cart" className="relative p-2 text-surface-600 hover:text-primary-600 transition-colors">
                        <ShoppingCart className="h-5 w-5" />
                        {cartItems.length > 0 && (
                            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm animate-scale-in">
                                {cartItems.length}
                            </span>
                        )}
                    </Link>

                    {isAuthenticated ? (
                        <div className="flex items-center gap-4">
                            <Link
                                to={user?.role === 'admin' ? '/admin-dashboard' : user?.role === 'agent' ? '/agent-dashboard' : '/dashboard'}
                                className="text-sm font-medium text-surface-900 hover:text-primary-600"
                            >
                                Dashboard
                            </Link>
                            <button onClick={logout} className="btn-secondary px-4 py-2 text-xs">
                                Logout
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link to="/login" className="text-sm font-medium text-surface-600 hover:text-primary-600 px-3 py-2">
                                Login
                            </Link>
                            <Link to="/register" className="btn-primary px-4 py-2 text-xs">
                                Get Started
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
}
