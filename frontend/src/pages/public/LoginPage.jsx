import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Bus,
  Lock,
  Mail,
  AlertCircle,
  KeyRound,
  Shield,
  CheckCircle,
  User,
  Eye,
  EyeOff,
  UserPlus,
  HelpCircle,
  BadgeCheck
} from 'lucide-react';

const LoginPage = ({ defaultRole }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  // Role tab: 'CONDUCTOR' | 'PASSENGER' | 'ADMIN'
  const [activeTab, setActiveTab] = useState(defaultRole || 'CONDUCTOR');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If explicit defaultRole is passed via prop
    if (defaultRole) {
      setActiveTab(defaultRole.toUpperCase());
    } else {
      // Check path e.g. /login/conductor, /login/passenger, /login/admin
      const path = location.pathname.toLowerCase();
      if (path.includes('conductor')) {
        setActiveTab('CONDUCTOR');
      } else if (path.includes('passenger')) {
        setActiveTab('PASSENGER');
      } else if (path.includes('admin')) {
        setActiveTab('ADMIN');
      } else {
        // Check url search params e.g. /login?role=admin or /login?role=passenger
        const params = new URLSearchParams(location.search);
        const roleParam = params.get('role');
        if (roleParam) {
          const upper = roleParam.toUpperCase();
          if (['ADMIN', 'PASSENGER', 'CONDUCTOR'].includes(upper)) {
            setActiveTab(upper);
          }
        }
      }
    }

    if (location.state?.registeredEmail) {
      setActiveTab('PASSENGER');
      setUsername(location.state.registeredEmail);
      setInfoMsg('Account created successfully! Please sign in with your password.');
    } else if (location.state?.registeredIdentifier) {
      setActiveTab('CONDUCTOR');
      setUsername(location.state.registeredIdentifier);
      setInfoMsg(
        location.state.message ||
          'Conductor account created and activated! Please sign in with your password.'
      );
    }
  }, [defaultRole, location.pathname, location.search, location.state]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setUsername('');
    setPassword('');
    setError('');
    setInfoMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const user = await login(username.trim(), password, activeTab);
      if (user.role.includes('ADMIN')) {
        navigate('/admin/dashboard');
      } else if (user.role.includes('CONDUCTOR')) {
        navigate('/conductor/dashboard');
      } else {
        navigate('/passenger/dashboard');
      }
    } catch (err) {
      const backendMsg = err.response?.data?.message || err.message;
      setError(
        backendMsg ||
          'Invalid credentials or inactive account. Please verify your details and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50 py-6 sm:py-12 px-3.5 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 sm:space-y-7">
        
        {/* Header */}
        <div className="text-center">
          <div
            className={`mx-auto h-12 w-12 sm:h-14 sm:w-14 rounded-2xl flex items-center justify-center shadow-md transition ${
              activeTab === 'CONDUCTOR'
                ? 'bg-yellow-400 text-gray-950'
                : activeTab === 'ADMIN'
                ? 'bg-gray-900 text-white'
                : 'bg-red-700 text-white'
            }`}
          >
            <Bus className="h-7 w-7 sm:h-8 sm:w-8" />
          </div>
          <h2 className="mt-3 sm:mt-4 text-2xl sm:text-3xl font-black text-gray-900">
            {activeTab === 'CONDUCTOR' && 'Conductor Sign In'}
            {activeTab === 'PASSENGER' && 'Passenger Sign In'}
            {activeTab === 'ADMIN' && 'Admin Portal Sign In'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-gray-500">
            {activeTab === 'CONDUCTOR' &&
              'Enter your Employee ID or Username to access duty roster & QR scanner'}
            {activeTab === 'PASSENGER' &&
              'Sign in to access your digital pass, renewals, and travel history'}
            {activeTab === 'ADMIN' &&
              'Tasgaon Taluka Bus Depot Authority & Fleet Management'}
          </p>
        </div>

        {/* 3 Separate Login Option Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-200/80 rounded-xl">
          <button
            type="button"
            onClick={() => handleTabChange('CONDUCTOR')}
            className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition ${
              activeTab === 'CONDUCTOR'
                ? 'bg-yellow-400 text-gray-950 shadow-sm'
                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Conductor</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('PASSENGER')}
            className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition ${
              activeTab === 'PASSENGER'
                ? 'bg-red-700 text-white shadow-sm'
                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Passenger</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('ADMIN')}
            className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition ${
              activeTab === 'ADMIN'
                ? 'bg-gray-900 text-white shadow-sm'
                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Feedback Notifications */}
        {infoMsg && (
          <div className="bg-green-50 border-l-4 border-green-600 p-3 sm:p-4 rounded-md flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
            <p className="text-xs sm:text-sm text-green-800 font-medium">{infoMsg}</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-l-4 border-red-600 p-3 sm:p-4 rounded-md flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
            <p className="text-xs sm:text-sm text-red-700 font-medium">{error}</p>
          </div>
        )}

        {/* Sign In Form */}
        <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-xl border border-gray-100">
          <form className="space-y-4 sm:space-y-5" onSubmit={handleSubmit}>
            
            {/* Identifier input */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                {activeTab === 'CONDUCTOR' && 'Employee ID or Username'}
                {activeTab === 'PASSENGER' && 'Email Address or Mobile Number'}
                {activeTab === 'ADMIN' && 'Admin Email or Username'}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  {activeTab === 'CONDUCTOR' ? (
                    <KeyRound className="h-5 w-5 text-yellow-600" />
                  ) : activeTab === 'ADMIN' ? (
                    <Shield className="h-5 w-5 text-gray-700" />
                  ) : (
                    <Mail className="h-5 w-5 text-red-600" />
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={
                    activeTab === 'CONDUCTOR'
                      ? 'e.g. COND001 or cond_ramesh'
                      : activeTab === 'ADMIN'
                      ? 'admin@tasgaonbus.com'
                      : 'name@email.com or 10-digit phone'
                  }
                  className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Password input with show/hide toggle */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700">
                  Password
                </label>
                <Link
                  to={`/forgot-password?role=${activeTab.toLowerCase()}`}
                  className="text-xs text-red-700 hover:text-red-800 hover:underline font-medium"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full font-bold py-3 px-4 rounded-lg shadow transition flex items-center justify-center gap-2 ${
                activeTab === 'CONDUCTOR'
                  ? 'bg-yellow-400 hover:bg-yellow-500 text-gray-950 font-black'
                  : activeTab === 'ADMIN'
                  ? 'bg-gray-900 hover:bg-gray-800 text-white'
                  : 'bg-red-700 hover:bg-red-800 text-white'
              }`}
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>
              ) : (
                `Sign In as ${
                  activeTab === 'CONDUCTOR'
                    ? 'Conductor'
                    : activeTab === 'ADMIN'
                    ? 'Admin'
                    : 'Passenger'
                }`
              )}
            </button>
          </form>

          {/* Quick Registration Links specific to role */}
          <div className="mt-6 pt-5 border-t border-gray-200">
            {activeTab === 'CONDUCTOR' && (
              <div className="text-center space-y-2">
                <p className="text-xs text-gray-600">New conductor on duty in Tasgaon Taluka?</p>
                <Link
                  to="/register/conductor"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-yellow-50 border border-yellow-300 text-xs font-bold text-yellow-950 hover:bg-yellow-100 transition shadow-sm"
                >
                  <UserPlus className="h-4 w-4 text-yellow-700" />
                  <span>Register as Conductor (Instant Activation)</span>
                </Link>
                <p className="text-[11px] text-gray-400">
                  Instant registration with Employee ID. No depot admin approval required.
                </p>
              </div>
            )}

            {activeTab === 'PASSENGER' && (
              <div className="text-center space-y-2">
                <p className="text-xs text-gray-600">Need a student or commuter bus pass?</p>
                <Link
                  to="/register/passenger"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-900 hover:bg-red-100 transition shadow-sm"
                >
                  <UserPlus className="h-4 w-4 text-red-700" />
                  <span>Create Passenger Account & Apply Pass</span>
                </Link>
                <p className="text-[11px] text-gray-400">
                  For students and daily commuters across Tasgaon Taluka.
                </p>
              </div>
            )}

            {activeTab === 'ADMIN' && (
              <div className="text-center space-y-1">
                <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                  <Shield className="h-3.5 w-3.5 text-gray-600" />
                  <span>Restricted to Tasgaon Bus Depot Admin Staff</span>
                </p>
                <p className="text-[11px] text-gray-400">
                  Admin credentials are issued and maintained by the Depot Superintendent.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Global Assistance Footer */}
        <div className="text-center space-y-1">
          <p className="text-xs text-gray-500">
            Need technical assistance or pass renewal support?
          </p>
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-gray-700 hover:text-gray-900 underline inline-flex items-center gap-1"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Visit Account Recovery Helpdesk</span>
          </Link>
        </div>

      </div>
    </div>
  );
};

export default LoginPage;
