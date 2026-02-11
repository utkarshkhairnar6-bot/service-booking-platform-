import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);

    // Load user from token on mount
    useEffect(() => {
        const initAuth = async () => {
            const savedToken = localStorage.getItem('token');
            const savedUser = localStorage.getItem('user');

            if (savedToken && savedUser) {
                try {
                    setToken(savedToken);
                    setUser(JSON.parse(savedUser));
                    // Optionally verify token with backend
                    const { data } = await authAPI.getProfile();
                    setUser(data.user || data);
                    localStorage.setItem('user', JSON.stringify(data.user || data));
                } catch {
                    // Token invalid — clear
                    logout();
                }
            }
            setLoading(false);
        };

        initAuth();
    }, []);

    const login = useCallback(async (credentials) => {
        const { data } = await authAPI.login(credentials);
        const userData = data.user || data;
        const authToken = data.token;

        localStorage.setItem('token', authToken);
        localStorage.setItem('user', JSON.stringify(userData));
        setToken(authToken);
        setUser(userData);

        return userData;
    }, []);

    const register = useCallback(async (formData) => {
        const { data } = await authAPI.register(formData);
        const userData = data.user || data;
        const authToken = data.token;

        if (authToken) {
            localStorage.setItem('token', authToken);
            localStorage.setItem('user', JSON.stringify(userData));
            setToken(authToken);
            setUser(userData);
        }

        return userData;
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
    }, []);

    const isAuthenticated = !!token && !!user;
    const isAdmin = user?.role === 'admin';
    const isAgent = user?.role === 'agent';
    const isUser = user?.role === 'user';

    const value = {
        user,
        token,
        loading,
        isAuthenticated,
        isAdmin,
        isAgent,
        isUser,
        login,
        register,
        logout,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

export default AuthContext;
