import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../../services/api';
import {
  Bus,
  KeyRound,
  ShieldAlert,
  AlertCircle,
  CheckCircle,
  ArrowLeft,
  Phone,
  Mail,
  User,
  Shield,
  HelpCircle
} from 'lucide-react';

const ForgotPasswordPage = () => {
  const location = useLocation();
  const [role, setRole] = useState('CONDUCTOR');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const r = params.get('role');
    if (r) {
      const upper = r.toUpperCase();
      if (['CONDUCTOR', 'PASSENGER', 'ADMIN'].includes(upper)) {
        setRole(upper);
      }
    }
  }, [location.search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!identifier.trim()) {
      setError('Please enter your Employee ID, Username, Email, or Mobile Number.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', {
        identifier: identifier.trim(),
        role: role,
      });
      setResult(res.data);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to process password reset request. Please contact Tasgaon Depot Authority.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50 py-6 sm:py-12 px-3.5 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6">
        
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto h-12 w-12 sm:h-14 sm:w-14 bg-red-700 text-white rounded-2xl flex items-center justify-center shadow-md">
            <Bus className="h-7 w-7 sm:h-8 sm:w-8" />
          </div>
          <h2 className="mt-3 sm:mt-4 text-2xl sm:text-3xl font-black text-gray-900">
            Account Recovery
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-gray-500">
            Recover credentials for Smart Bus Pass – Tasgaon Taluka
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-200/80 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setRole('CONDUCTOR');
              setResult(null);
              setError('');
            }}
            className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition ${
              role === 'CONDUCTOR'
                ? 'bg-yellow-400 text-gray-950 shadow-sm'
                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Conductor</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('PASSENGER');
              setResult(null);
              setError('');
            }}
            className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition ${
              role === 'PASSENGER'
                ? 'bg-red-700 text-white shadow-sm'
                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Passenger</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('ADMIN');
              setResult(null);
              setError('');
            }}
            className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition ${
              role === 'ADMIN'
                ? 'bg-gray-900 text-white shadow-sm'
                : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-600 p-3 sm:p-4 rounded-md flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
            <p className="text-xs sm:text-sm text-red-700 font-medium">{error}</p>
          </div>
        )}

        {/* Success / Recovery Instructions Result */}
        {result ? (
          <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100 space-y-4">
            <div className="flex items-center gap-3 text-emerald-700">
              <CheckCircle className="h-6 w-6 shrink-0" />
              <h3 className="text-base font-bold text-gray-900">Request Recorded</h3>
            </div>

            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
              {result.message}
            </p>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 text-amber-600 shrink-0" />
                <span>Transit Security Notice & Assistance</span>
              </div>
              <p className="leading-relaxed">
                {result.instructions ||
                  'If automated SMS/SMTP dispatch is in maintenance, present your valid Employee ID or Passenger ID at the Tasgaon Bus Depot Admin Desk for immediate identity verification and pin renewal.'}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <Link
                to={
                  role === 'CONDUCTOR'
                    ? '/login/conductor'
                    : role === 'ADMIN'
                    ? '/login/admin'
                    : '/login/passenger'
                }
                className="w-full text-center py-2.5 px-4 rounded-lg bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 transition"
              >
                Return to {role === 'CONDUCTOR' ? 'Conductor' : role === 'ADMIN' ? 'Admin' : 'Passenger'} Sign In
              </Link>
            </div>
          </div>
        ) : (
          /* Input Form */
          <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-xl border border-gray-100">
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  {role === 'CONDUCTOR' && 'Employee ID or Conductor Username'}
                  {role === 'PASSENGER' && 'Registered Email or Mobile Number'}
                  {role === 'ADMIN' && 'Depot Admin Username or Email'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    {role === 'CONDUCTOR' ? (
                      <KeyRound className="h-5 w-5 text-yellow-600" />
                    ) : role === 'ADMIN' ? (
                      <Shield className="h-5 w-5 text-gray-700" />
                    ) : (
                      <Mail className="h-5 w-5 text-red-600" />
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      role === 'CONDUCTOR'
                        ? 'e.g. COND001 or cond_ramesh'
                        : role === 'ADMIN'
                        ? 'admin@tasgaonbus.com'
                        : 'name@email.com or 10-digit mobile'
                    }
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-red-700 hover:bg-red-800 text-white font-bold py-3 px-4 rounded-lg shadow transition flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  'Submit Recovery Request'
                )}
              </button>
            </form>
          </div>
        )}

        {/* Back Link */}
        <div className="text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Portal Sign In</span>
          </Link>
        </div>

      </div>
    </div>
  );
};

export default ForgotPasswordPage;
