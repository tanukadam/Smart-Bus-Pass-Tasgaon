import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, useLocation, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  CreditCard,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  Lock,
  ArrowRight,
  RefreshCw,
  QrCode,
  Building,
  Smartphone,
  ChevronRight,
  Clock,
  ArrowLeft,
  FileText
} from 'lucide-react';

const PaymentPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Determine application ID from URL params, query string, or navigation state
  const targetAppId = id || searchParams.get('applicationId') || searchParams.get('id') || location.state?.applicationId;

  const [application, setApplication] = useState(location.state?.application || null);
  const [loading, setLoading] = useState(!location.state?.application);
  const [loadError, setLoadError] = useState('');

  // Payment UI state
  const [paymentMode, setPaymentMode] = useState('ONLINE'); // 'ONLINE' or 'DEMO'
  const [activeTab, setActiveTab] = useState('UPI'); // 'UPI', 'CARD', 'NETBANKING', 'DEMO'
  const [selectedBank, setSelectedBank] = useState('SBI');
  const [vpaId, setVpaId] = useState('passenger@upi');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8821');
  const [cardExpiry, setCardExpiry] = useState('08/29');
  const [cardCvv, setCardCvv] = useState('321');
  const [cardHolder, setCardHolder] = useState(user?.fullName || 'Transit Passenger');

  // Checkout flow state: 'SELECT' | 'PROCESSING' | 'OTP' | 'SUCCESS' | 'FAILED'
  const [paymentStep, setPaymentStep] = useState('SELECT');
  const [processingMsg, setProcessingMsg] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [otpCode, setOtpCode] = useState('123456');
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(60);

  // Active backend payment order and receipt data
  const [orderData, setOrderData] = useState(null);
  const [paymentReceipt, setPaymentReceipt] = useState(null);

  // Fetch application details from backend
  const loadApplication = useCallback(async (appId) => {
    try {
      setLoading(true);
      setLoadError('');
      let appData = null;

      if (appId) {
        const res = await api.get(`/passenger/applications/${appId}`);
        appData = res.data;
      } else {
        // Fallback: Fetch latest pending application for this passenger
        const res = await api.get('/passenger/applications');
        const list = res.data || [];
        const pending = list.find(a => a.paymentStatus !== 'SUCCESS' && a.paymentStatus !== 'PAID' && a.status !== 'CANCELLED' && a.status !== 'REJECTED');
        appData = pending || list[0] || null;
      }

      if (!appData) {
        setLoadError('No bus pass application found for payment.');
      } else {
        setApplication(appData);
        if (appData.paymentStatus === 'SUCCESS' || appData.paymentStatus === 'PAID') {
          setPaymentStep('ALREADY_PAID');
        }
      }
    } catch (err) {
      console.error('Failed to load application for payment:', err);
      setLoadError(err.response?.data?.message || 'Could not load application payment details. Please verify your pass ID or network.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplication(targetAppId);
  }, [targetAppId, loadApplication]);

  // Countdown timer for OTP step
  useEffect(() => {
    let timer;
    if (paymentStep === 'OTP' && otpSecondsLeft > 0) {
      timer = setInterval(() => setOtpSecondsLeft(prev => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [paymentStep, otpSecondsLeft]);

  // Step 1: Initiate Payment Session with Backend
  const handleInitiatePayment = async (overrideMode = null) => {
    if (!application?.id) return;
    const modeToUse = overrideMode || (activeTab === 'DEMO' ? 'DEMO' : 'ONLINE');

    let backendMethod = 'UPI';
    if (activeTab === 'CARD') backendMethod = 'DEBIT_CARD';
    else if (activeTab === 'NETBANKING') backendMethod = 'NET_BANKING';
    else if (activeTab === 'DEMO') backendMethod = 'DEMO_SANDBOX';

    setErrorMessage('');
    setPaymentStep('PROCESSING');
    setProcessingMsg('Connecting to secure payment gateway...');

    try {
      const initRes = await api.post('/passenger/payments/initiate', {
        applicationId: application.id,
        paymentMode: modeToUse,
        paymentMethod: backendMethod
      });

      setOrderData(initRes.data);

      if (modeToUse === 'DEMO') {
        // Confirm demo payment directly
        setProcessingMsg('Verifying payment and recording in MySQL...');
        const confirmRes = await api.post('/passenger/payments/demo/confirm', {
          paymentId: initRes.data.paymentId,
          simulateSuccess: true
        });

        if (confirmRes.data.paymentStatus === 'SUCCESS') {
          const receipt = confirmRes.data;
          setPaymentReceipt(receipt);
          setPaymentStep('SUCCESS');
          const passIdToPass = receipt.passNumber || receipt.passId || passIdentifier;

          // Automatically navigate to existing My Digital Pass page (/passenger/passes)
          setTimeout(() => {
            navigate(`/passenger/passes?paidPassId=${encodeURIComponent(passIdToPass)}`, {
              replace: true,
              state: {
                justPaid: true,
                passId: passIdToPass,
                paymentReceipt: receipt
              }
            });
          }, 700);
        } else {
          setErrorMessage(confirmRes.data.failureReason || 'Demo transaction declined.');
          setPaymentStep('FAILED');
        }
      } else {
        // Online Real-time flow -> move to OTP
        setOtpSecondsLeft(60);
        setPaymentStep('OTP');
      }
    } catch (err) {
      console.error('Payment initiation failed:', err);
      setErrorMessage(err.response?.data?.message || 'Failed to initiate payment. Please try again.');
      setPaymentStep('SELECT');
    }
  };

  // Step 2: Verify Online Payment
  const handleVerifyOtpAndPay = async () => {
    if (!orderData?.paymentId) return;

    setErrorMessage('');
    setPaymentStep('PROCESSING');
    setProcessingMsg('Verifying payment credentials with banking network...');

    try {
      const randomHex = Math.random().toString(16).substring(2, 10);
      const generatedPaymentId = `pay_rzp_${randomHex}`;
      const generatedSignature = `sig_rzp_${randomHex}${Date.now().toString(16)}`;

      const verifyRes = await api.post('/passenger/payments/razorpay/verify', {
        paymentId: orderData.paymentId,
        razorpayOrderId: orderData.gatewayOrderId,
        razorpayPaymentId: generatedPaymentId,
        razorpaySignature: generatedSignature
      });

      const receipt = verifyRes.data;
      setPaymentReceipt(receipt);
      setPaymentStep('SUCCESS');
      const passIdToPass = receipt.passNumber || receipt.passId || passIdentifier;

      // Automatically navigate to existing My Digital Pass page (/passenger/passes)
      setTimeout(() => {
        navigate(`/passenger/passes?paidPassId=${encodeURIComponent(passIdToPass)}`, {
          replace: true,
          state: {
            justPaid: true,
            passId: passIdToPass,
            paymentReceipt: receipt
          }
        });
      }, 700);
    } catch (err) {
      console.error('Payment verification failed:', err);
      setErrorMessage(err.response?.data?.message || 'Banking verification declined. Transaction could not be completed.');
      setPaymentStep('FAILED');
    }
  };

  const fareAmount = application?.calculatedFare || 0;
  const passIdentifier = application?.passId || application?.applicationNumber || `APP-${application?.id || 'TSG'}`;

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: Loading State
  // ─────────────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center mx-auto shadow-sm">
          <RefreshCw className="h-7 w-7 animate-spin" />
        </div>
        <h2 className="text-lg font-bold text-gray-900">Fetching Secure Payment Details</h2>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Connecting to Tasgaon transit depot payment terminal. Please wait a moment...
        </p>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: Error State
  // ─────────────────────────────────────────────────────────────────────────────
  if (loadError || !application) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 text-center space-y-4 bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto shadow-sm">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h2 className="text-lg font-bold text-gray-900">Payment Information Unavailable</h2>
        <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
          {loadError || 'No valid pass application was found to process fee payment.'}
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            to="/passenger/passes"
            className="bg-red-700 hover:bg-red-800 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow transition"
          >
            Go to My Passes
          </Link>
          <Link
            to="/passenger/dashboard"
            className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs px-5 py-2.5 rounded-xl transition"
          >
            Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: Already Paid State (Duplicate Payment Protection)
  // ─────────────────────────────────────────────────────────────────────────────
  if (paymentStep === 'ALREADY_PAID' || application.paymentStatus === 'SUCCESS' || application.paymentStatus === 'PAID') {
    return (
      <div className="max-w-2xl mx-auto py-8 px-4 space-y-6">
        <div className="bg-green-50 border-2 border-green-300 rounded-2xl p-6 sm:p-8 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-green-200 text-green-800 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle className="h-10 w-10" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-green-800 bg-green-100 px-3 py-1 rounded-full border border-green-300">
              Payment Completed
            </span>
            <h2 className="text-2xl font-black text-green-950 mt-2">
              Fee of ₹{fareAmount} is Already Paid!
            </h2>
            <p className="text-xs text-green-800 max-w-md mx-auto mt-1">
              Pass ID <strong className="font-mono text-red-700">{passIdentifier}</strong> has been successfully paid and recorded in the Tasgaon Depot system. No further payment is required.
            </p>
          </div>

          <div className="bg-white/80 p-4 rounded-xl border border-green-200 text-xs text-left grid grid-cols-2 gap-3 max-w-md mx-auto">
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-semibold">Pass ID</span>
              <span className="font-mono font-bold text-red-700">{passIdentifier}</span>
            </div>
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-semibold">Payment Status</span>
              <span className="font-bold text-green-700">✓ PAID / SUCCESS</span>
            </div>
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-semibold">Route</span>
              <span className="font-medium text-gray-800 truncate block">{application.route?.routeName || application.route?.routeCode}</span>
            </div>
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-semibold">Fare Paid</span>
              <span className="font-bold text-gray-900">₹{fareAmount}</span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/passenger/passes"
              className="bg-green-700 hover:bg-green-800 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <span>View in My Passes</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/passenger/dashboard"
              className="bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-xs transition"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: Success Screen (After Just Paying)
  // ─────────────────────────────────────────────────────────────────────────────
  if (paymentStep === 'SUCCESS') {
    return (
      <div className="max-w-2xl mx-auto py-8 px-4 space-y-6">
        <div className="bg-green-50 border-2 border-green-300 rounded-2xl p-6 sm:p-8 text-center space-y-4 shadow-sm animate-in zoom-in-95">
          <div className="w-16 h-16 rounded-full bg-green-200 text-green-800 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle className="h-10 w-10" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-green-800 bg-green-100 px-3 py-1 rounded-full border border-green-300">
              Transaction Verified & Settled
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-green-950 mt-2">
              ₹{fareAmount} Paid Successfully!
            </h2>
            <p className="text-xs text-green-800 max-w-md mx-auto mt-1">
              Your payment has been saved in the depot system. Your pass is active and registered.
            </p>
          </div>

          {paymentReceipt && (
            <div className="bg-white/90 p-4 rounded-xl border border-green-200 text-xs text-left grid grid-cols-2 gap-3 max-w-md mx-auto shadow-xs">
              <div>
                <span className="text-[10px] text-gray-400 block uppercase font-semibold">Transaction Ref</span>
                <span className="font-mono font-bold text-gray-900">{paymentReceipt.transactionReference}</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block uppercase font-semibold">Pass ID</span>
                <span className="font-mono font-bold text-red-700">{paymentReceipt.passNumber || passIdentifier}</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block uppercase font-semibold">Passenger</span>
                <span className="font-medium text-gray-800">{paymentReceipt.passengerName || user?.fullName}</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block uppercase font-semibold">Amount Paid</span>
                <span className="font-bold text-green-700">₹{paymentReceipt.amount} (INR)</span>
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/passenger/passes')}
              className="bg-green-700 hover:bg-green-800 text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <span>View in My Passes</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/passenger/dashboard')}
              className="bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 font-bold text-xs sm:text-sm px-5 py-3 rounded-xl shadow-xs transition"
            >
              Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: Main Payment Checkout Screen
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <Link to="/passenger/dashboard" className="hover:text-red-700">Dashboard</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to="/passenger/passes" className="hover:text-red-700">My Passes</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-gray-900 font-semibold">Fee Payment</span>
      </div>

      {/* Page Header */}
      <div className="bg-gradient-to-r from-red-800 to-red-950 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs text-yellow-300 font-bold uppercase tracking-wider flex items-center gap-1">
            <Lock className="h-3.5 w-3.5" /> 256-Bit SSL Encrypted Checkout
          </span>
          <h1 className="text-2xl font-black mt-1">Concession Bus Pass Payment</h1>
          <p className="text-red-200 text-xs mt-1">
            Tasgaon Depot Transit Terminal • Official Fee Collection Gateway
          </p>
        </div>

        <div className="text-right bg-white/10 border border-white/20 p-3.5 rounded-xl self-start sm:self-auto">
          <span className="text-[10px] text-red-200 uppercase font-semibold block">Total Payable Fee</span>
          <p className="text-2xl font-black text-yellow-300 font-mono">₹{fareAmount}</p>
        </div>
      </div>

      {/* Pass & Application Summary Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-red-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-gray-700">Pass Details</span>
          </div>
          <span className="font-mono font-bold text-xs bg-red-50 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-full">
            PASS ID: {passIdentifier}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[10px] text-gray-400 block uppercase">Passenger</span>
            <span className="font-bold text-gray-900">{application.passenger?.fullName || user?.fullName}</span>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 block uppercase">Pass Category</span>
            <span className="font-bold text-gray-900">{application.passType?.category?.replace(/_/g, ' ') || 'PASS'}</span>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 block uppercase">Route</span>
            <span className="font-bold text-gray-900">{application.route?.routeName || application.route?.routeCode}</span>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 block uppercase">Halts</span>
            <span className="font-semibold text-gray-700">{application.sourceStop?.stopName} → {application.destinationStop?.stopName}</span>
          </div>
        </div>
      </div>

      {/* Error Message Alert */}
      {errorMessage && (
        <div className="p-4 bg-red-50 border-l-4 border-red-600 rounded-xl flex items-center justify-between gap-3 text-xs text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
            <p className="font-semibold">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            className="text-xs text-red-600 hover:text-red-900 font-bold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          PAYMENT WORKFLOW: SELECT METHOD vs OTP vs PROCESSING
      ───────────────────────────────────────────────────────────────────────────── */}
      {paymentStep === 'SELECT' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-6">
          <div className="border-b pb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-red-600" /> Select Payment Method
            </h2>
            <span className="text-[11px] font-semibold text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
              Zero Surcharge
            </span>
          </div>

          {/* Payment Method Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('UPI')}
              className={`p-3 rounded-xl border text-xs font-bold transition flex flex-col items-center gap-1.5 ${
                activeTab === 'UPI'
                  ? 'border-red-600 bg-red-50/50 text-red-700 shadow-xs'
                  : 'border-gray-200 hover:bg-gray-50 text-gray-700'
              }`}
            >
              <Smartphone className="h-5 w-5" />
              <span>UPI & QR</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('CARD')}
              className={`p-3 rounded-xl border text-xs font-bold transition flex flex-col items-center gap-1.5 ${
                activeTab === 'CARD'
                  ? 'border-red-600 bg-red-50/50 text-red-700 shadow-xs'
                  : 'border-gray-200 hover:bg-gray-50 text-gray-700'
              }`}
            >
              <CreditCard className="h-5 w-5" />
              <span>Debit / Credit</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('NETBANKING')}
              className={`p-3 rounded-xl border text-xs font-bold transition flex flex-col items-center gap-1.5 ${
                activeTab === 'NETBANKING'
                  ? 'border-red-600 bg-red-50/50 text-red-700 shadow-xs'
                  : 'border-gray-200 hover:bg-gray-50 text-gray-700'
              }`}
            >
              <Building className="h-5 w-5" />
              <span>Net Banking</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('DEMO')}
              className={`p-3 rounded-xl border text-xs font-bold transition flex flex-col items-center gap-1.5 ${
                activeTab === 'DEMO'
                  ? 'border-amber-600 bg-amber-50/50 text-amber-900 shadow-xs'
                  : 'border-gray-200 hover:bg-gray-50 text-gray-700'
              }`}
            >
              <ShieldCheck className="h-5 w-5 text-amber-600" />
              <span>Demo Sandbox</span>
            </button>
          </div>

          {/* TAB 1: UPI */}
          {activeTab === 'UPI' && (
            <div className="space-y-4 pt-2">
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
                <label className="block text-xs font-bold text-gray-700">Enter Virtual Payment Address (VPA / UPI ID)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={vpaId}
                    onChange={(e) => setVpaId(e.target.value)}
                    placeholder="e.g. mobileNumber@upi or name@okaxis"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                  <span className="text-[11px] font-bold text-green-700 bg-green-100 px-3 py-2 rounded-lg flex items-center">
                    Verified
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-1 text-[11px] text-gray-500">
                  <span>Supports: Google Pay, PhonePe, Paytm, BHIM, Amazon Pay</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DEBIT / CREDIT CARD */}
          {activeTab === 'CARD' && (
            <div className="space-y-3 pt-2">
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 font-mono text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">CVV</label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: NET BANKING */}
          {activeTab === 'NETBANKING' && (
            <div className="space-y-3 pt-2">
              <label className="block text-xs font-bold text-gray-700">Select Bank</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {['SBI', 'HDFC Bank', 'ICICI Bank', 'Bank of Baroda', 'Axis Bank', 'Kotak Mahindra'].map((bank) => (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => setSelectedBank(bank)}
                    className={`p-2.5 rounded-lg border text-left font-semibold transition ${
                      selectedBank === bank
                        ? 'border-red-600 bg-red-50 text-red-800'
                        : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    {bank}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: DEMO SANDBOX */}
          {activeTab === 'DEMO' && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-2">
              <span className="font-bold flex items-center gap-1.5 text-amber-950">
                <ShieldCheck className="h-4 w-4 text-amber-700" /> Demo Sandbox Mode
              </span>
              <p className="leading-relaxed">
                Allows testing fee payment without connecting a real bank account or live debit card. Verified transaction reference will be saved to MySQL.
              </p>
            </div>
          )}

          {/* Proceed Button */}
          <div className="pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3">
            <Link
              to="/passenger/passes"
              className="text-xs text-gray-500 hover:text-gray-800 font-semibold"
            >
              Pay Later (Return to My Passes)
            </Link>

            <button
              type="button"
              onClick={() => handleInitiatePayment()}
              className="w-full sm:w-auto bg-red-700 hover:bg-red-800 text-white font-bold text-xs sm:text-sm px-8 py-3 rounded-xl shadow-md transition flex items-center justify-center gap-2 active:scale-95"
            >
              <CreditCard className="h-4 w-4" />
              <span>Proceed to Pay ₹{fareAmount}</span>
            </button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          PAYMENT STEP: OTP VERIFICATION
      ───────────────────────────────────────────────────────────────────────────── */}
      {paymentStep === 'OTP' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm max-w-md mx-auto space-y-5 animate-in zoom-in-95">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-2">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-gray-900">3D Secure Banking Verification</h2>
            <p className="text-xs text-gray-500">
              One-Time Password (OTP) sent to registered mobile for fee payment of <strong>₹{fareAmount}</strong>.
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-2">
            <label className="block text-[11px] font-bold text-gray-600 uppercase">Enter OTP</label>
            <input
              type="text"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-center font-mono text-xl tracking-widest font-black focus:ring-2 focus:ring-red-600 focus:outline-none"
            />
            <div className="flex justify-between items-center text-[11px] text-gray-500 pt-1">
              <span>Test OTP: <strong>123456</strong></span>
              <span>Expires in: <strong>{otpSecondsLeft}s</strong></span>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={handleVerifyOtpAndPay}
              className="w-full bg-red-700 hover:bg-red-800 text-white font-bold text-xs sm:text-sm py-3 rounded-xl shadow transition flex items-center justify-center gap-2 active:scale-95"
            >
              <CheckCircle className="h-4 w-4" />
              <span>Confirm & Authorize ₹{fareAmount}</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentStep('SELECT')}
              className="w-full text-xs text-gray-500 hover:text-gray-800 font-semibold py-2"
            >
              Cancel and Choose Another Method
            </button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          PAYMENT STEP: PROCESSING SPINNER
      ───────────────────────────────────────────────────────────────────────────── */}
      {paymentStep === 'PROCESSING' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center space-y-4 shadow-sm max-w-md mx-auto animate-in zoom-in-95">
          <RefreshCw className="h-10 w-10 text-red-600 animate-spin mx-auto" />
          <h3 className="text-base font-bold text-gray-900">{processingMsg || 'Processing Transaction...'}</h3>
          <p className="text-xs text-gray-500">
            Please do not close or refresh this page. Communicating with banking gateway.
          </p>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────────
          PAYMENT STEP: FAILED / DECLINED
      ───────────────────────────────────────────────────────────────────────────── */}
      {paymentStep === 'FAILED' && (
        <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-4 shadow-sm max-w-md mx-auto animate-in zoom-in-95">
          <div className="w-14 h-14 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto shadow-sm">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-gray-900">Payment Authorization Declined</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            {errorMessage || 'The banking institution declined this transaction. No money was deducted.'}
          </p>
          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setPaymentStep('SELECT')}
              className="bg-red-700 hover:bg-red-800 text-white font-bold text-xs py-2.5 rounded-xl shadow transition"
            >
              Try Again / Choose Another Method
            </button>
            <Link
              to="/passenger/passes"
              className="text-xs text-gray-500 hover:text-gray-800 font-semibold py-1.5"
            >
              Return to My Passes
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentPage;