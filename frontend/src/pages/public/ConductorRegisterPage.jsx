import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import {
  Bus,
  User,
  Mail,
  Phone,
  Lock,
  BadgeCheck,
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff,
  KeyRound,
  ShieldAlert
} from 'lucide-react';

const ConductorRegisterPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    employeeId: '',
    username: '',
    phoneNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setSuccessMsg('');

    // Validations
    if (!formData.fullName.trim()) {
      setError('Full Name is required.');
      return;
    }
    if (!formData.employeeId.trim()) {
      setError('Employee ID is required (e.g. COND101).');
      return;
    }
    if (!formData.username.trim()) {
      setError('Username is required.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(formData.phoneNumber.trim())) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!formData.email.trim()) {
      setError('Email address is required.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        employeeId: formData.employeeId.trim().toUpperCase(),
        username: formData.username.trim().toLowerCase(),
        phoneNumber: formData.phoneNumber.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      };

      const res = await api.post('/auth/register/conductor', payload);

      setSuccessMsg(
        res.data?.message ||
          'Conductor account created and activated immediately! No Admin approval required. Redirecting to sign in...'
      );

      setTimeout(() => {
        navigate('/login/conductor', {
          state: {
            registeredIdentifier: formData.employeeId.trim().toUpperCase(),
            message: 'Registration successful! Please sign in with your credentials.',
          },
        });
      }, 1800);
    } catch (err) {
      const serverMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Registration failed. Please check your details and try again.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50 py-6 sm:py-12 px-3.5 sm:px-6 lg:px-8">
      <div className="max-w-xl w-full space-y-6 sm:space-y-8">
        
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto h-12 w-12 sm:h-14 sm:w-14 bg-yellow-400 text-gray-950 rounded-2xl flex items-center justify-center shadow-md">
            <Bus className="h-7 w-7 sm:h-8 sm:w-8" />
          </div>
          <h2 className="mt-3 sm:mt-4 text-2xl sm:text-3xl font-black text-gray-900">
            Conductor Self-Registration
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-gray-500">
            MSRTC Tasgaon Depot – Instant Account Activation (No Admin Approval Required)
          </p>
          <div className="inline-flex items-center gap-1.5 mt-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
            <BadgeCheck className="h-4 w-4 text-emerald-600" />
            <span>Instant Access to QR Pass Scanner & Duty Roster</span>
          </div>
        </div>

        {/* Feedback Alerts */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-600 p-3 sm:p-4 rounded-md flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
            <p className="text-xs sm:text-sm text-red-700 font-medium">{error}</p>
          </div>
        )}

        {successMsg && (
          <div className="bg-green-50 border-l-4 border-green-600 p-3 sm:p-4 rounded-md flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
            <p className="text-xs sm:text-sm text-green-800 font-medium">{successMsg}</p>
          </div>
        )}

        {/* Registration Form */}
        <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-xl border border-gray-100">
          <form className="space-y-4" onSubmit={handleSubmit}>
            
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                Full Name (as per MSRTC Service Record) *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  name="fullName"
                  required
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="e.g. Ramesh Shankar Patil"
                  className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Employee ID & Username */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  Employee ID (Unique) *
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-3 h-5 w-5 text-yellow-600" />
                  <input
                    type="text"
                    name="employeeId"
                    required
                    value={formData.employeeId}
                    onChange={handleChange}
                    placeholder="e.g. COND104"
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm uppercase font-mono focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  Username (Unique) *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    name="username"
                    required
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="e.g. cond_ramesh"
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm lowercase focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Mobile Number & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  Mobile Number (10 digits) *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="tel"
                    name="phoneNumber"
                    required
                    pattern="[6-9][0-9]{9}"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    placeholder="9822000000"
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="conductor@tasgaonbus.com"
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  Password (min 6 characters) *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    minLength={6}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:outline-none"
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

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    required
                    minLength={6}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 focus:outline-none"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-400 hover:bg-yellow-500 text-gray-950 font-black py-3 px-4 rounded-lg shadow transition mt-2 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-950"></div>
              ) : (
                'Register & Activate Account'
              )}
            </button>
          </form>
        </div>

        {/* Footer Navigation */}
        <div className="space-y-2 text-center text-xs text-gray-500">
          <p>
            Already registered as conductor?{' '}
            <Link to="/login/conductor" className="font-bold text-yellow-600 hover:text-yellow-700 underline">
              Sign In to Conductor Portal
            </Link>
          </p>
          <p>
            Commuter or student applying for a pass?{' '}
            <Link to="/register" className="font-semibold text-red-700 hover:text-red-800">
              Go to Passenger Registration
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
};

export default ConductorRegisterPage;
