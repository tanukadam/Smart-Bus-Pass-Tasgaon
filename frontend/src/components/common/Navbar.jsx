import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Bus,
  LogOut,
  MapPin,
  Compass,
  Shield,
  Menu,
  X,
  Home,
  User,
  ArrowRight
} from 'lucide-react';
import api from '../../services/api';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [backendStatus, setBackendStatus] = useState('checking');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    api.get('/health')
      .then(() => setBackendStatus('online'))
      .catch(() => setBackendStatus('offline'));
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const getDashboardPath = () => {
    if (!user) return '/';

    if (user.role?.includes('ADMIN')) {
      return '/admin/dashboard';
    }

    if (user.role?.includes('CONDUCTOR')) {
      return '/conductor/dashboard';
    }

    return '/passenger/dashboard';
  };

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="bg-red-700 text-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Brand Logo */}
          <Link to="/" className="flex items-center space-x-2.5 sm:space-x-3 group min-w-0">
            <div className="bg-white text-red-700 p-1.5 sm:p-2 rounded-lg shadow group-hover:scale-105 transition shrink-0">
              <Bus className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>

            <div className="min-w-0">
              <span className="font-extrabold text-base sm:text-lg tracking-wide block leading-tight truncate">
                SmartBusPass{' '}
                <span className="text-yellow-300">
                  Tasgaon
                </span>
              </span>

              <span className="text-[10px] sm:text-xs text-red-200 block truncate">
                MSRTC Taluka Transit & Tracking
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
            <Link
              to="/"
              className={`hover:text-yellow-300 transition ${location.pathname === '/' ? 'text-yellow-300 font-bold' : ''}`}
            >
              Home
            </Link>

            <Link
              to="/routes"
              className={`hover:text-yellow-300 transition flex items-center gap-1 ${location.pathname === '/routes' ? 'text-yellow-300 font-bold' : ''}`}
            >
              <Compass className="h-4 w-4" />
              Routes & Stops
            </Link>

            <Link
              to="/live-map"
              className={`hover:text-yellow-300 transition flex items-center gap-1 ${location.pathname === '/live-map' ? 'text-yellow-300 font-bold' : ''}`}
            >
              <MapPin className="h-4 w-4" />
              Live Bus Tracking
            </Link>
          </nav>

          {/* Right Action / Auth Controls */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {isAuthenticated ? (
              <div className="flex items-center space-x-2 sm:space-x-3">
                <Link
                  to={getDashboardPath()}
                  className="bg-red-800 hover:bg-red-900 px-2.5 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition flex items-center gap-1.5 border border-red-600 shadow-sm"
                >
                  <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-yellow-300" />
                  <span className="max-w-[70px] sm:max-w-none truncate">
                    {user?.fullName
                      ? user.fullName.split(' ')[0]
                      : 'Portal'}
                  </span>
                  <span className="hidden sm:inline-block bg-yellow-400 text-gray-900 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ml-0.5">
                    {user?.role
                      ? user.role.replace('ROLE_', '')
                      : 'USER'}
                  </span>
                </Link>

                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="p-1.5 bg-red-800 hover:bg-red-900 rounded-md text-red-200 hover:text-white transition"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded-md text-sm font-medium text-white hover:bg-red-800 transition"
                >
                  Sign In
                </Link>

                <Link
                  to="/register"
                  className="px-3 py-1.5 rounded-md text-sm font-medium bg-yellow-400 text-gray-900 hover:bg-yellow-300 transition font-semibold shadow-sm"
                >
                  Apply Pass
                </Link>
              </div>
            )}

            {/* Mobile Hamburger Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-red-100 hover:text-white hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-yellow-300 transition"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Navigation Drawer / Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-red-800 border-t border-red-600 px-4 pt-3 pb-5 space-y-2 shadow-2xl transition-all animate-fadeIn">
          <nav className="space-y-1.5">
            <Link
              to="/"
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
                location.pathname === '/' ? 'bg-red-900 text-yellow-300 font-bold' : 'text-red-100 hover:bg-red-700/60'
              }`}
            >
              <Home className="h-4 w-4" /> Home
            </Link>

            <Link
              to="/routes"
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
                location.pathname === '/routes' ? 'bg-red-900 text-yellow-300 font-bold' : 'text-red-100 hover:bg-red-700/60'
              }`}
            >
              <Compass className="h-4 w-4" /> Routes, Halts & Timings
            </Link>

            <Link
              to="/live-map"
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
                location.pathname === '/live-map' ? 'bg-red-900 text-yellow-300 font-bold' : 'text-red-100 hover:bg-red-700/60'
              }`}
            >
              <MapPin className="h-4 w-4" /> Live Bus GPS Tracking
            </Link>
          </nav>

          <div className="pt-3 border-t border-red-700/80">
            {isAuthenticated ? (
              <div className="space-y-2">
                <div className="px-3 py-2 bg-red-900/50 rounded-lg text-xs">
                  <p className="text-red-200">Signed in as:</p>
                  <p className="font-bold text-white text-sm">{user?.fullName}</p>
                  <span className="inline-block bg-yellow-400 text-gray-900 text-[10px] font-extrabold px-2 py-0.5 rounded mt-1">
                    {user?.role?.replace('ROLE_', '')} PORTAL
                  </span>
                </div>

                <Link
                  to={getDashboardPath()}
                  className="w-full flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold text-xs py-2.5 px-4 rounded-lg shadow transition"
                >
                  <Shield className="h-4 w-4" /> Go to My Portal Dashboard
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 bg-red-900 hover:bg-red-950 text-red-200 hover:text-white font-medium text-xs py-2 px-4 rounded-lg transition"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  to="/login"
                  className="flex items-center justify-center gap-1.5 bg-red-900 hover:bg-red-950 text-white font-bold text-xs py-2.5 px-3 rounded-lg border border-red-700 transition"
                >
                  <User className="h-3.5 w-3.5" /> Sign In
                </Link>
                <Link
                  to="/register"
                  className="flex items-center justify-center gap-1 bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold text-xs py-2.5 px-3 rounded-lg shadow transition"
                >
                  Apply Pass <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;