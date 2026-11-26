import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import {
  Bus,
  User,
  Mail,
  Phone,
  Lock,
  Home,
  Shield,
  AlertCircle,
  CheckCircle,
  MapPin,
  Eye,
  EyeOff,
  KeyRound
} from 'lucide-react';

const RegisterPage = () => {
  const navigate = useNavigate();
  const [villages, setVillages] = useState([]);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    aadharNumber: '',
    address: '',
    villageId: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/transit/villages')
      .then((res) => setVillages(res.data || []))
      .catch((err) => console.error(err));
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // Validations
    if (!formData.fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!formData.email.trim()) {
      setError('Email address is required.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(formData.phoneNumber.trim())) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!formData.address.trim()) {
      setError('Residential address is required.');
      return;
    }
    if (!formData.villageId) {
      setError('Please select your resident village in Tasgaon Taluka.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please re-enter confirm password.');
      return;
    }
    if (formData.aadharNumber.trim()) {
      const cleanAadhar = formData.aadharNumber.replace(/\s+/g, '');
      if (!/^\d{12}$/.test(cleanAadhar)) {
        setError('Aadhar number must be a 12-digit numeric UID (or leave it blank).');
        return;
      }
    }

    setLoading(true);
    try {
      const cleanAadhar = formData.aadharNumber.trim()
        ? formData.aadharNumber.replace(/\s+/g, '')
        : null;

      await api.post('/auth/register', {
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phoneNumber: formData.phoneNumber.trim(),
        password: formData.password,
        address: formData.address.trim(),
        aadharNumber: cleanAadhar,
        villageId: Number(formData.villageId),
      });

      setSuccessMsg(
        'Registration successful! Your passenger account has been created. Redirecting to login...'
      );
      setTimeout(() => {
        navigate('/login/passenger', {
          state: { registeredEmail: formData.email.trim().toLowerCase() },
        });
      }, 1500);
    } catch (err) {
      const serverMsg =
        err.response?.data?.message || err.response?.data?.error;
      setError(serverMsg || 'Registration failed. Check details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50 py-6 sm:py-12 px-3.5 sm:px-6 lg:px-8">
      <div className="max-w-xl w-full space-y-6 sm:space-y-8">
        
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto h-12 w-12 sm:h-14 sm:w-14 bg-red-700 text-white rounded-2xl flex items-center justify-center shadow-md">
            <Bus className="h-7 w-7 sm:h-8 sm:w-8" />
          </div>
          <h2 className="mt-3 sm:mt-4 text-2xl sm:text-3xl font-black text-gray-900">
            Passenger Registration
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-gray-500">
            Register for digital bus passes and commuter concessions across Tasgaon Taluka
          </p>
        </div>

        {/* Notice for Conductors */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-amber-600 shrink-0" />
            <span>Are you an MSRTC Conductor?</span>
          </div>
          <Link
            to="/register/conductor"
            className="font-bold text-amber-900 hover:text-amber-950 underline shrink-0"
          >
            Conductor Registration &rarr;
          </Link>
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

        {/* Passenger Form */}
        <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-xl border border-gray-100">
          <form className="space-y-4" onSubmit={handleSubmit}>
            
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                Full Name (as per Aadhar / College ID) *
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
                  className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Email & Mobile */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    placeholder="name@gmail.com"
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
              </div>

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
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Residential Address */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                Residential Address *
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  name="address"
                  required
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="House/Plot No., Street, Landmark"
                  className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Resident Village & Aadhar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  Resident Village (Tasgaon Taluka) *
                </label>
                <div className="relative">
                  <Home className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <select
                    name="villageId"
                    value={formData.villageId}
                    onChange={handleChange}
                    required
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                  >
                    <option value="">-- Choose Village --</option>
                    {villages.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.villageName} ({v.pincode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  Aadhar Card Number (Optional)
                </label>
                <div className="relative">
                  <Shield className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    name="aadharNumber"
                    value={formData.aadharNumber}
                    onChange={handleChange}
                    placeholder="12-digit UID"
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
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
                    className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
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

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-700 hover:bg-red-800 text-white font-bold py-3 px-4 rounded-lg shadow transition mt-2 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                'Create Passenger Account'
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-gray-500">
          Already have an account?{' '}
          <Link to="/login/passenger" className="font-semibold text-red-700 hover:text-red-800">
            Sign in to Passenger Portal
          </Link>
        </p>

      </div>
    </div>
  );
};

export default RegisterPage;
