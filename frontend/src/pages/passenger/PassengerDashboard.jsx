import React, { useCallback, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import PaymentReceiptModal from './PaymentReceiptModal';
import RealTimePaymentGatewayModal from './RealTimePaymentGatewayModal';
import {
  QrCode,
  FileCheck,
  MapPin,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  CreditCard,
  History,
  RefreshCw,
  CheckCircle,
  Clock,
  Bus,
  Calendar,
  X,
  Sparkles,
  RotateCcw
} from 'lucide-react';

const getEffectivePassStatus = (pass, now) => {
  if (!pass) return 'Pending';
  if (pass.status === 'EXPIRED') return 'Expired';
  if (pass.status !== 'ACTIVE') return pass.status || 'Pending';

  const start = pass.startDate ? new Date(`${pass.startDate}T00:00:00`) : null;
  const expiry = pass.expiryDate ? new Date(`${pass.expiryDate}T00:00:00`) : null;
  if (start && Number.isNaN(start.getTime())) return 'Pending';
  if (expiry && Number.isNaN(expiry.getTime())) return 'Pending';
  if (start && now < start) return 'Pending';
  if (expiry) {
    const expiresAt = new Date(expiry);
    expiresAt.setDate(expiresAt.getDate() + 1);
    if (now >= expiresAt) return 'Expired';
  }
  return 'Active';
};

const getExpiryCountdown = (expiryDate, now) => {
  if (!expiryDate) return 'Expiry date unavailable';
  const expiry = new Date(`${expiryDate}T00:00:00`);
  if (Number.isNaN(expiry.getTime())) return 'Expiry date unavailable';
  expiry.setDate(expiry.getDate() + 1);
  const remainingMs = expiry.getTime() - now.getTime();
  if (remainingMs <= 0) return 'Expired';
  const remainingDays = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
  return remainingDays === 1 ? 'Expires today' : `${remainingDays} days remaining`;
};

const getApplicationVerification = (status) => {
  if (status === 'REJECTED' || status === 'DOCS_REJECTED') return 'Rejected';
  if (['APPROVED', 'APPROVED_AWAITING_PAYMENT', 'ISSUED'].includes(status)) return 'Verified';
  if (status === 'DRAFT') return 'Draft';
  return 'Submitted';
};

const PassengerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activePass, setActivePass] = useState(null);
  const [recentApplications, setRecentApplications] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [travelHistory, setTravelHistory] = useState([]);
  const [todayTripsInfo, setTodayTripsInfo] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [now, setNow] = useState(() => new Date());

  // Pass Renewal Modal states
  const [showRenewalModal, setShowRenewalModal] = useState(false);
  const [renewalDuration, setRenewalDuration] = useState('MONTHLY');
  const [renewalLoading, setRenewalLoading] = useState(false);
  const [renewalError, setRenewalError] = useState('');
  const [paymentApplication, setPaymentApplication] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [activePassRes, passesRes, appRes, paymentRes, historyRes, todayTripsRes] = await Promise.all([
        api.get('/passenger/passes/active'),
        api.get('/passenger/passes'),
        api.get('/passenger/applications'),
        api.get('/passenger/payments/history'),
        api.get('/passenger/travel-history'),
        api.get('/passenger/today-trips')
      ]);
      const passes = passesRes.data || [];
      const latestUsablePass = passes.find((pass) => ['ACTIVE', 'EXPIRED'].includes(pass.status));
      setActivePass(activePassRes.data?.passNumber || latestUsablePass?.passNumber
        ? (activePassRes.data?.passNumber ? activePassRes.data : latestUsablePass)
        : null);
      setRecentApplications(appRes.data || []);
      setRecentPayments(paymentRes.data || []);
      setTravelHistory(historyRes.data || []);
      setTodayTripsInfo(todayTripsRes.data || null);
    } catch (err) {
      console.error('Error loading passenger dashboard', err);
      setLoadError('Dashboard data could not be refreshed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, [loadDashboard]);

  const handleStartRenewal = async () => {
    if (!activePass?.passNumber) return;
    setRenewalLoading(true);
    setRenewalError('');
    try {
      const res = await api.post('/passenger/renew', {
        passNumber: activePass.passNumber,
        duration: renewalDuration
      });
      const data = res.data;
      setShowRenewalModal(false);
      // Navigate immediately to dedicated Payment Page
      navigate(`/passenger/payment/${data.applicationId || data.id}`, {
        state: { applicationId: data.applicationId || data.id }
      });
    } catch (err) {
      console.error('Failed to initiate renewal', err);
      setRenewalError(err.response?.data?.message || 'Unable to create renewal application. Please try again.');
    } finally {
      setRenewalLoading(false);
    }
  };

  const passStatus = getEffectivePassStatus(activePass, now);

  return (
    <div className="space-y-6">
      {/* Welcome Greeting */}
      <div className="bg-gradient-to-r from-red-700 to-red-900 rounded-2xl p-4 sm:p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] sm:text-xs text-yellow-300 font-extrabold uppercase tracking-wider">
            Tasgaon Passenger Portal
          </span>
          <h1 className="text-xl sm:text-3xl font-black mt-0.5 truncate">Welcome, {user?.fullName}!</h1>
          <p className="text-red-100 text-xs sm:text-sm mt-1">
            Registered Resident: {user?.villageName || 'Tasgaon Taluka'} | Phone: {user?.phoneNumber}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/passenger/apply"
            className="flex-1 sm:flex-none justify-center bg-yellow-400 hover:bg-yellow-300 text-gray-900 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center gap-1.5"
          >
            <FileCheck className="h-4 w-4" /> Apply New Pass
          </Link>
          <Link
            to="/passenger/track"
            className="flex-1 sm:flex-none justify-center bg-white/10 hover:bg-white/20 text-white border border-white/30 text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl transition flex items-center gap-1.5"
          >
            <MapPin className="h-4 w-4 text-yellow-300" /> Track My Bus
          </Link>
        </div>
      </div>

      {loadError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold hover:bg-red-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Retry
          </button>
        </div>
      )}

      {/* Main Grid: Active Pass Card + Quick Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Pass Spotlight Card */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between border-b pb-4 mb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <QrCode className="h-5 w-5 text-red-600" /> Current Bus Pass
              </h2>
              <p className="text-xs text-gray-500">Present your pass QR code to the conductor upon boarding</p>
            </div>
            {activePass && (
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                passStatus === 'Active' ? 'bg-green-100 text-green-800' :
                passStatus === 'Expired' ? 'bg-red-100 text-red-800' :
                'bg-amber-100 text-amber-800'
              }`}>
                {passStatus === 'Active' ? <ShieldCheck className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                {passStatus}
              </span>
            )}
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-400">Loading pass details...</div>
          ) : activePass ? (
            <div className="bg-gradient-to-br from-red-50 to-orange-50 border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row items-center gap-6">
              {/* QR Code Container */}
              <div className="bg-white p-3 rounded-xl shadow-md border border-gray-200 shrink-0 text-center">
                <img
                  src={activePass.qrImageUrl || '/bus-icon.svg'}
                  alt={`Pass QR code for ${activePass.passNumber}`}
                  className={`w-40 h-40 object-contain mx-auto ${passStatus !== 'Active' ? 'grayscale opacity-50' : ''}`}
                />
                <span className="text-[11px] text-red-700 font-mono font-bold block mt-1">
                  Pass ID: {activePass.passNumber}
                </span>
                <span className="text-[10px] text-gray-500 block mt-1">Saved pass QR</span>
              </div>

              {/* Pass details */}
              <div className="space-y-3 flex-1 text-xs sm:text-sm w-full">
                <div>
                  <span className="text-[10px] font-bold text-red-700 uppercase tracking-wider">Permitted Route</span>
                  <p className="font-bold text-gray-900 text-base">{activePass.route?.routeName || 'Route unavailable'}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-white/80 p-3 rounded-lg border border-red-100">
                  <div>
                    <span className="text-gray-500 block text-[10px]">Source Stop</span>
                    <span className="font-semibold text-gray-800">{activePass.sourceStop?.stopName || '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[10px]">Destination Stop</span>
                    <span className="font-semibold text-gray-800">{activePass.destinationStop?.stopName || '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[10px]">Valid From</span>
                    <span className="font-semibold text-gray-800">{activePass.startDate || '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[10px]">Valid Until</span>
                    <span className="font-bold text-red-600">{activePass.expiryDate || '—'}</span>
                    <span className="block mt-0.5 text-[10px] text-gray-500" aria-live="polite">
                      {getExpiryCountdown(activePass.expiryDate, now)}
                    </span>
                  </div>
                </div>

                {passStatus !== 'Active' && (
                  <p className="text-xs font-medium text-amber-800" role="status">
                    {passStatus === 'Expired'
                      ? 'This pass has expired. Apply to renew before travelling.'
                      : 'This pass is not yet valid for travel.'}
                  </p>
                )}

                <div className="pt-1 flex flex-wrap gap-2">
                  <Link
                    to="/passenger/passes"
                    className="bg-red-700 hover:bg-red-800 text-white text-xs font-semibold px-4 py-2 rounded-lg transition"
                  >
                    View Printable ID Pass
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowRenewalModal(true)}
                    className="border border-red-300 bg-white text-red-700 hover:bg-red-50 text-xs font-semibold px-4 py-2 rounded-lg transition flex items-center gap-1.5 shadow-sm"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Renew Pass
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-10 px-4 bg-gray-50 rounded-xl border border-dashed border-gray-300">
              <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-2" />
              <h3 className="font-bold text-gray-800 text-sm">No Active Bus Pass</h3>
              {recentApplications.some((app) => !['REJECTED', 'DOCS_REJECTED', 'CANCELLED', 'ISSUED'].includes(app.status)) && (
                <span className="inline-block mt-2 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                  Application Pending
                </span>
              )}
              <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-4">
                Apply for a pass or check the application tracker for a pending decision.
              </p>
              <Link
                to="/passenger/apply"
                className="bg-red-700 hover:bg-red-800 text-white font-bold text-xs px-4 py-2 rounded-lg shadow transition"
              >
                Apply for Bus Pass Now
              </Link>
            </div>
          )}
        </div>

        {/* Right Widget: Application Tracker */}
        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-900 text-base mb-3 flex items-center justify-between">
              <span>My Applications</span>
              <span className="text-xs text-gray-400">Recent</span>
            </h3>

            {recentApplications.length === 0 ? (
              <p className="text-xs text-gray-400 py-6 text-center">No applications submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {recentApplications.slice(0, 3).map((app) => {
                  const verification = getApplicationVerification(app.status);
                  const rejected = verification === 'Rejected';
                  const isPaid = app.paymentStatus === 'SUCCESS' || app.paymentStatus === 'PAID';

                  return (
                    <div key={app.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs">
                      <div className="flex justify-between items-center mb-1 gap-2">
                        <span className="font-bold text-red-700 font-mono">{app.passId || app.applicationNumber}</span>
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            rejected ? 'bg-red-100 text-red-800' :
                            verification === 'Verified' ? 'bg-green-100 text-green-800' :
                            verification === 'Draft' ? 'bg-gray-200 text-gray-700' :
                            'bg-amber-100 text-amber-800'
                          }`}>
                            {verification}
                          </span>
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            isPaid ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'
                          }`}>
                            {isPaid ? '✓ PAID' : 'UNPAID'}
                          </span>
                        </div>
                      </div>
                      <p className="text-gray-600 truncate">{app.route?.routeName || app.route?.routeCode}</p>
                      <p className="text-gray-400 text-[10px] mt-1">
                        Fee: <strong>₹{app.calculatedFare}</strong>
                      </p>

                      {/* Pay Now button if unpaid */}
                      {!isPaid && !rejected && app.status !== 'CANCELLED' && (
                        <div className="mt-2 pt-2 border-t border-gray-200 flex items-center justify-between">
                          <span className="text-[10px] text-amber-700 font-semibold">Payment Pending</span>
                          <Link
                            to={`/passenger/payment/${app.id}`}
                            className="bg-red-700 hover:bg-red-800 text-white font-bold text-[10px] px-3 py-1.5 rounded-lg shadow-xs flex items-center gap-1 transition"
                          >
                            <CreditCard className="h-3 w-3" /> Pay ₹{app.calculatedFare}
                          </Link>
                        </div>
                      )}

                      {rejected && app.adminRemarks && (
                        <p className="mt-2 rounded border border-red-100 bg-white p-2 text-[11px] text-red-800">
                          Admin feedback: {app.adminRemarks}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-gray-100 mt-4">
            <Link
              to="/passenger/complaints"
              className="text-xs text-red-700 hover:text-red-900 font-semibold flex items-center justify-between"
            >
              <span>Have an issue? Submit feedback</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Daily Commute Status & Outward/Return Commute Tracker */}
      <section className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Bus className="h-5 w-5 text-red-600" />
              <h2 className="text-base font-bold text-gray-900">
                Daily Commute Allowance • Outward & Return Commute
              </h2>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Tasgaon Taluka Transit • Rule: 2 Trips per Day (Outward Commute & Return Commute)
            </p>
          </div>
          <div className="flex items-center gap-2">
            {todayTripsInfo?.tripsToday >= 2 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                <CheckCircle className="h-3.5 w-3.5 text-amber-700" /> Daily Quota Used (2/2 Commutes)
              </span>
            ) : todayTripsInfo?.tripsToday === 1 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-300">
                <Clock className="h-3.5 w-3.5 text-blue-700" /> 1 Return Commute Left
              </span>
            ) : todayTripsInfo?.canTravelToday ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-900 border border-green-300">
                <CheckCircle className="h-3.5 w-3.5 text-green-700" /> 2 Commutes Available Today
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700">
                No Active Pass
              </span>
            )}
          </div>
        </div>

        {/* Real-Time Outward & Return Commute Visual Punch Stamps */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Outward Commute Card */}
          <div className={`p-4 rounded-xl border-2 transition ${
            todayTripsInfo?.outwardTripUsed
              ? 'border-green-300 bg-green-50/70'
              : 'border-blue-200 bg-blue-50/40'
          }`}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  todayTripsInfo?.outwardTripUsed ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'
                }`}>
                  <ArrowRight className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
                    Trip 1 • Daily Allowance
                  </span>
                  <h3 className="font-extrabold text-sm text-gray-900">Outward Commute</h3>
                </div>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                todayTripsInfo?.outwardTripUsed
                  ? 'bg-green-200 text-green-900'
                  : 'bg-blue-200 text-blue-900'
              }`}>
                {todayTripsInfo?.outwardTripUsed ? 'COMPLETED' : 'AVAILABLE'}
              </span>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-200/70 text-xs">
              {todayTripsInfo?.outwardTripUsed ? (
                <div className="text-green-900 font-medium flex items-center justify-between">
                  <span>Boarded & verified at:</span>
                  <strong className="font-mono text-green-800">{todayTripsInfo?.outwardTripTime || 'Earlier today'} IST</strong>
                </div>
              ) : (
                <div className="text-blue-900 flex items-center justify-between">
                  <span>Allowance ready:</span>
                  <span className="font-semibold text-blue-800">Scan QR when boarding outward bus</span>
                </div>
              )}
            </div>
          </div>

          {/* Return Commute Card */}
          <div className={`p-4 rounded-xl border-2 transition ${
            todayTripsInfo?.returnTripUsed
              ? 'border-green-300 bg-green-50/70'
              : 'border-blue-200 bg-blue-50/40'
          }`}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  todayTripsInfo?.returnTripUsed ? 'bg-green-600 text-white' : 'bg-indigo-600 text-white'
                }`}>
                  <RotateCcw className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
                    Trip 2 • Daily Allowance
                  </span>
                  <h3 className="font-extrabold text-sm text-gray-900">Return Commute</h3>
                </div>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                todayTripsInfo?.returnTripUsed
                  ? 'bg-green-200 text-green-900'
                  : 'bg-indigo-200 text-indigo-900'
              }`}>
                {todayTripsInfo?.returnTripUsed ? 'COMPLETED' : 'AVAILABLE'}
              </span>
            </div>
            <div className="mt-3 pt-2.5 border-t border-gray-200/70 text-xs">
              {todayTripsInfo?.returnTripUsed ? (
                <div className="text-green-900 font-medium flex items-center justify-between">
                  <span>Boarded & verified at:</span>
                  <strong className="font-mono text-green-800">{todayTripsInfo?.returnTripTime || 'Earlier today'} IST</strong>
                </div>
              ) : (
                <div className="text-indigo-900 flex items-center justify-between">
                  <span>Allowance ready:</span>
                  <span className="font-semibold text-indigo-800">Valid for return commute to destination</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Context Notice */}
        {todayTripsInfo?.tripsToday >= 2 ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
            <Clock className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Both Daily Commutes Completed (2 of 2 Trips Used)</p>
              <p className="mt-0.5 text-amber-800">
                You have finished both your Outward Commute ({todayTripsInfo?.outwardTripTime}) and Return Commute ({todayTripsInfo?.returnTripTime}).
                Per MSRTC Smart Pass regulations, your 2-trip quota will automatically reset tomorrow at <strong>12:00 AM IST</strong>.
              </p>
            </div>
          </div>
        ) : todayTripsInfo?.tripsToday === 1 ? (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-900 flex items-start gap-2.5">
            <CheckCircle className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Outward Commute Completed • Return Commute Ready</p>
              <p className="mt-0.5 text-blue-800">
                Outward commute was completed at {todayTripsInfo?.outwardTripTime}. Your digital pass is valid and ready for your return commute.
              </p>
            </div>
          </div>
        ) : null}

        {/* Travel History Table */}
        <div className="overflow-x-auto pt-2">
          {travelHistory.length === 0 ? (
            <p className="text-xs text-gray-400 py-6 text-center">No travel recorded yet on your pass.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b">
                <tr>
                  <th className="py-2.5 px-3">Pass ID</th>
                  <th className="py-2.5 px-3">Travel Date</th>
                  <th className="py-2.5 px-3">Commute</th>
                  <th className="py-2.5 px-3">Scan Time</th>
                  <th className="py-2.5 px-3">Route</th>
                  <th className="py-2.5 px-3">Bus No.</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {travelHistory.slice(0, 5).map((trip) => (
                  <tr key={trip.id} className="hover:bg-gray-50">
                    <td className="py-2.5 px-3 font-mono font-bold text-gray-800">
                      {trip.pass?.passNumber || activePass?.passNumber || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-gray-700 font-medium">{trip.travelDate}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        trip.tripType === 'OUTWARD' || trip.tripNumber === 1
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}>
                        {trip.tripType === 'OUTWARD' || trip.tripNumber === 1 ? '➡️ Outward Commute' : '↩️ Return Commute'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-gray-600">
                      {trip.tripTime ? new Date(trip.tripTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-gray-800 font-medium">
                      {trip.route?.routeName || activePass?.route?.routeName || 'Tasgaon Central'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-gray-600">
                      {trip.busNumber || 'MH-10-AZ-1001'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-800 border border-green-200">
                        {trip.scanStatus || 'TRIP_ALLOWED'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Recent payment activity */}
      <section className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4" aria-labelledby="recent-payments-title">
        <div className="flex items-center justify-between border-b pb-3">
          <h2 id="recent-payments-title" className="text-base font-bold text-gray-900 flex items-center gap-2">
            <History className="h-4 w-4 text-red-600" /> Recent Payments
          </h2>
          <Link to="/passenger/passes" className="text-xs font-semibold text-red-700 hover:text-red-900">
            Full history
          </Link>
        </div>
        {recentPayments.length === 0 ? (
          <p className="py-4 text-center text-xs text-gray-400">No payment transactions found.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentPayments.slice(0, 3).map((payment) => (
              <div key={payment.paymentId || payment.transactionReference} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 text-xs">
                <div>
                  <p className="font-mono font-bold text-gray-900">{payment.transactionReference}</p>
                  <p className="mt-0.5 text-gray-500">
                    {payment.applicationNumber} · {payment.paymentTimestamp ? new Date(payment.paymentTimestamp).toLocaleString() : 'Date unavailable'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-gray-900">₹{payment.amount}</span>
                  <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                    payment.paymentStatus === 'SUCCESS' ? 'bg-green-100 text-green-800' :
                    payment.paymentStatus === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                    'bg-red-100 text-red-800'
                  }`}>{payment.paymentStatus}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedReceipt(payment)}
                    className="inline-flex items-center gap-1 rounded border border-gray-200 px-2.5 py-1 font-semibold text-gray-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    <CreditCard className="h-3 w-3" /> Receipt
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pass Renewal Modal */}
      {showRenewalModal && activePass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-gray-100">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5 text-red-700" />
                <h3 className="font-bold text-gray-900 text-base">Renew Bus Pass</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRenewalModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-gray-50 rounded-xl p-3 text-xs space-y-1.5 border border-gray-200">
              <div className="flex justify-between">
                <span className="text-gray-500">Current Pass ID:</span>
                <span className="font-mono font-bold text-red-700">{activePass.passNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Route:</span>
                <span className="font-semibold text-gray-800">{activePass.route?.routeName || 'Route'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Current Expiry:</span>
                <span className="font-bold text-gray-800">{activePass.expiryDate || '—'}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700">Choose Renewal Duration:</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRenewalDuration('MONTHLY')}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                    renewalDuration === 'MONTHLY'
                      ? 'border-red-600 bg-red-50 ring-2 ring-red-600/20'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <span className="font-bold text-xs text-gray-900">Monthly Pass</span>
                  <span className="text-[11px] text-gray-500 mt-1">30 Days Validity</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRenewalDuration('THREE_MONTHS')}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                    renewalDuration === 'THREE_MONTHS'
                      ? 'border-red-600 bg-red-50 ring-2 ring-red-600/20'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <span className="font-bold text-xs text-gray-900">Three Monthly Pass</span>
                  <span className="text-[11px] text-gray-500 mt-1">90 Days Validity</span>
                </button>
              </div>
              <p className="text-[11px] text-gray-500">
                * If your pass is currently active, the renewal validity begins seamlessly from your current expiry date.
              </p>
            </div>

            {renewalError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                {renewalError}
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2 border-t">
              <button
                type="button"
                onClick={() => setShowRenewalModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 hover:bg-gray-100 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={renewalLoading}
                onClick={handleStartRenewal}
                className="px-5 py-2 bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5"
              >
                {renewalLoading ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Processing...
                  </>
                ) : (
                  <>
                    <CreditCard className="h-3.5 w-3.5" /> Proceed to Pay
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real-time Payment Gateway Modal for Renewal */}
      {paymentApplication && (
        <RealTimePaymentGatewayModal
          application={paymentApplication}
          onClose={() => setPaymentApplication(null)}
          onSuccess={() => {
            setPaymentApplication(null);
            loadDashboard();
          }}
        />
      )}

      {selectedReceipt && (
        <PaymentReceiptModal receipt={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      )}
    </div>
  );
};

export default PassengerDashboard;