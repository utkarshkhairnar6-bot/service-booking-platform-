import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import UserDashboard from './pages/UserDashboard';
import AgentDashboard from './pages/AgentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import BookingDetails from './pages/BookingDetails';

function AppLayout() {
  const location = useLocation();
  const isAuthPage = ['/login', '/register'].includes(location.pathname);

  return (
    <div className="flex min-h-screen flex-col">
      {!isAuthPage && <Navbar />}
      <main className="flex-1">
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* User */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute roles={['user']}>
                <UserDashboard />
              </ProtectedRoute>
            }
          />

          {/* Agent */}
          <Route
            path="/agent"
            element={
              <ProtectedRoute roles={['agent']}>
                <AgentDashboard />
              </ProtectedRoute>
            }
          />

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Booking Details — accessible by all authenticated roles */}
          <Route
            path="/bookings/:id"
            element={
              <ProtectedRoute roles={['user', 'agent', 'admin']}>
                <BookingDetails />
              </ProtectedRoute>
            }
          />

          {/* Services listing — reuses Home for now */}
          <Route path="/services" element={<Home />} />
          <Route path="/about" element={<Home />} />

          {/* 404 */}
          <Route
            path="*"
            element={
              <div className="flex min-h-screen items-center justify-center bg-surface-50 pt-20">
                <div className="text-center">
                  <p className="text-6xl font-bold text-surface-200">404</p>
                  <h2 className="mt-2 text-xl font-semibold text-surface-900">Page not found</h2>
                  <p className="mt-1 text-sm text-surface-500">The page you're looking for doesn't exist.</p>
                  <a href="/" className="btn-primary mt-6 inline-flex">Go Home</a>
                </div>
              </div>
            }
          />
        </Routes>
      </main>
      {!isAuthPage && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  );
}
