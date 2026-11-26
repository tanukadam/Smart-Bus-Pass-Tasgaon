import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import QrScanner from '../../components/QrScanner';
import QrPhotoUploader from '../../components/QrPhotoUploader';
import {
  QrCode,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Camera,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  ArrowRight,
  ArrowLeft,
  Clock,
  Calendar,
  AlertOctagon,
  History,
  ShieldAlert,
  Smartphone,
  Laptop,
  Upload,
  Image as ImageIcon,
  Navigation,
  X
} from 'lucide-react';

const ScanQrPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'upload' ? 'upload' : 'camera';

  const [activeMode, setActiveMode] = useState(initialMode); // 'camera' | 'upload'
  const [scanDirection, setScanDirection] = useState('OUTWARD'); // 'OUTWARD' | 'RETURN'
  const [scanResult, setScanResult] = useState(null);
  const [manualInput, setManualInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [scannerActive, setScannerActive] = useState(initialMode === 'camera');
  const [recentScans, setRecentScans] = useState([]);

  // Sync mode changes with URL query parameter
  const handleModeChange = (newMode) => {
    setActiveMode(newMode);
    setSearchParams({ mode: newMode });
    if (newMode === 'camera') {
      setScannerActive(true);
    } else {
      setScannerActive(false); // Stop camera tracks when on upload mode
    }
  };

  // Synthesized audio feedback via Web Audio API
  const playTone = (isSuccess) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (isSuccess) {
        // High upbeat chime for valid trip
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc.start();
        osc.stop(ctx.currentTime + 0.22);
      } else {
        // Low double tone for rejected pass
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.start();
        osc.stop(ctx.currentTime + 0.38);
      }
    } catch (e) {
      // Audio autoplay may be silenced before user gesture
    }
  };

  const fetchRecentScans = async () => {
    try {
      const res = await api.get('/conductor/history');
      if (Array.isArray(res.data)) {
        setRecentScans(res.data.slice(0, 5));
      }
    } catch (e) {
      // Ignore background history refresh error
    }
  };

  useEffect(() => {
    fetchRecentScans();
  }, []);

  const handleVerify = async (qrData) => {
    if (!qrData || !qrData.trim()) return;
    try {
      setLoading(true);
      // Clear previous scan result before verifying new token
      setScanResult(null);

      const res = await api.post('/conductor/verify', {
        qrPayload: qrData.trim(),
        requestedTripType: scanDirection
      });
      const data = res.data;
      setScanResult(data);

      const isTripAllowed = data.result === 'TRIP_ALLOWED' || data.result === 'VALID';
      playTone(isTripAllowed);

      // If outward scan was successful, suggest switching to RETURN
      if (isTripAllowed && (data.tripType === 'OUTWARD' || scanDirection === 'OUTWARD')) {
        // Don't auto-switch — conductor decides; just note it in the UI
      }

      // Refresh recent scan log
      fetchRecentScans();

      // Pause camera scanner after scan to prevent accidental immediate duplicate scans
      setScannerActive(false);
    } catch (err) {
      console.error('Verification failed', err);
      setScanResult({
        result: 'INVALID_PASS',
        message: err.response?.data?.message || 'Verification failed. Network or server error.'
      });
      playTone(false);
      setScannerActive(false);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleVerify(manualInput.trim());
  };

  const isTripAllowed =
    scanResult && (scanResult.result === 'TRIP_ALLOWED' || scanResult.result === 'VALID');
  const isDuplicateScan = scanResult && scanResult.result === 'DUPLICATE_SCAN';
  const isDirectionAlreadyScanned = scanResult && scanResult.result === 'DIRECTION_ALREADY_SCANNED';
  const isAlreadyUsed = scanResult && scanResult.result === 'ALREADY_USED_TODAY';
  const isExpired = scanResult && scanResult.result === 'EXPIRED';
  const isRouteMismatch = scanResult && scanResult.result === 'ROUTE_MISMATCH';
  const isPaymentIssue = scanResult && scanResult.result === 'PAYMENT_APPROVAL_ISSUE';
  const isWarning = isDuplicateScan || isDirectionAlreadyScanned;

  const isUnpaid =
    isPaymentIssue &&
    (scanResult?.paymentStatus === 'UNPAID' ||
      scanResult?.paymentStatus === 'FAILED' ||
      (scanResult?.message && scanResult.message.toLowerCase().includes('unpaid')));

  const isPending =
    isPaymentIssue &&
    (scanResult?.paymentStatus === 'PENDING' ||
      (scanResult?.message && scanResult.message.toLowerCase().includes('pending')));

  const isInvalid =
    scanResult &&
    !isTripAllowed &&
    !isDuplicateScan &&
    !isDirectionAlreadyScanned &&
    !isAlreadyUsed &&
    !isExpired &&
    !isRouteMismatch &&
    !isPaymentIssue;

  return (
    <div className="max-w-3xl mx-auto space-y-6 px-2 sm:px-0">
      {/* Page Header */}
      <div className="text-center sm:text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red-700">
            Conductor Duty Terminal • Tasgaon Taluka
          </span>
          <h1 className="text-2xl font-bold text-gray-900 mt-0.5">Scan Passenger QR Bus Pass</h1>
          <p className="text-xs text-gray-500">
            Scan via live camera or upload a QR photo from Android Gallery or Laptop files.
          </p>
        </div>

        {/* Device Badges */}
        <div className="hidden sm:flex items-center gap-2 self-start sm:self-auto text-[11px] font-semibold text-gray-600 bg-gray-100 px-3 py-1.5 rounded-xl border border-gray-200">
          <span className="flex items-center gap-1">
            <Laptop className="h-3.5 w-3.5 text-gray-700" /> Webcam
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Smartphone className="h-3.5 w-3.5 text-gray-700" /> Android Rear Cam
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <ImageIcon className="h-3.5 w-3.5 text-gray-700" /> Photo Upload
          </span>
        </div>
      </div>

      {/* Direction Selector: OUTWARD vs RETURN */}
      <div className="bg-white rounded-2xl border-2 border-red-100 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-red-600 block">
              Trip Direction Selection
            </span>
            <h3 className="text-sm font-bold text-gray-900">
              Select Bus Direction for Verification:
            </h3>
            <p className="text-xs text-gray-500">
              Pass allows 1 Outward trip and 1 Return trip per day. Select the direction for this scan.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto flex-shrink-0">
            <button
              type="button"
              onClick={() => setScanDirection('OUTWARD')}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-black transition ${
                scanDirection === 'OUTWARD'
                  ? 'bg-red-700 text-white shadow-md ring-2 ring-red-400'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
              }`}
            >
              <ArrowRight className="h-4 w-4" />
              <span>OUTWARD (Trip 1)</span>
            </button>
            <button
              type="button"
              onClick={() => setScanDirection('RETURN')}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-black transition ${
                scanDirection === 'RETURN'
                  ? 'bg-blue-700 text-white shadow-md ring-2 ring-blue-400'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
              }`}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>RETURN (Trip 2)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode Switcher Tabs: Scan Using Camera vs Upload QR Code Photo */}
      <div className="grid grid-cols-2 p-1.5 bg-gray-100 rounded-2xl border border-gray-200 shadow-inner">
        <button
          type="button"
          onClick={() => handleModeChange('camera')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeMode === 'camera'
              ? 'bg-white text-gray-900 shadow-sm border border-gray-200'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Camera className={`h-4 w-4 ${activeMode === 'camera' ? 'text-red-600' : 'text-gray-500'}`} />
          <span>Scan Using Camera</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('upload')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeMode === 'upload'
              ? 'bg-white text-gray-900 shadow-sm border border-gray-200'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Upload className={`h-4 w-4 ${activeMode === 'upload' ? 'text-red-600' : 'text-gray-500'}`} />
          <span>Upload QR Code Photo</span>
        </button>
      </div>

      {/* Active Mode Card Container */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-6 space-y-4">
        {/* OPTION 1: LIVE CAMERA SCANNER */}
        {activeMode === 'camera' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <Camera className="h-5 w-5 text-red-600" />
                Live Camera Barcode Scanner
              </div>
              <button
                type="button"
                onClick={() => setScannerActive(!scannerActive)}
                className="text-xs text-gray-500 hover:text-red-700 font-semibold transition"
              >
                {scannerActive ? 'Turn Off Camera' : 'Turn On Camera'}
              </button>
            </div>

            <QrScanner
              onScan={handleVerify}
              scannerActive={scannerActive}
              onScannerActiveChange={setScannerActive}
              isVerifying={loading}
              lastScannedCode={scanResult?.passNumber}
            />
          </div>
        )}

        {/* OPTION 2: UPLOAD QR CODE PHOTO */}
        {activeMode === 'upload' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <Upload className="h-5 w-5 text-red-600" />
                Upload QR Code Photo
              </div>
              <span className="text-[11px] font-semibold text-green-700 bg-green-50 px-2.5 py-0.5 rounded-full border border-green-200">
                No Camera Permission Required
              </span>
            </div>

            <QrPhotoUploader
              onScan={handleVerify}
              isVerifying={loading}
              onClear={() => setScanResult(null)}
              lastScannedCode={scanResult?.passNumber}
            />
          </div>
        )}

        {/* Fallback Manual Input for Damaged / Unreadable QRs */}
        <div className="pt-3 border-t border-gray-100">
          <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-2 text-xs">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Or enter Pass ID e.g. TBP-2026-000001 or PASS-TSG-2026-0001"
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none uppercase font-mono"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-lg shadow transition flex items-center justify-center gap-1.5"
            >
              <Search className="h-4 w-4" /> {loading ? 'Checking...' : 'Verify Pass ID'}
            </button>
          </form>
        </div>
      </div>

      {/* Verification Result Banner (Instant Color Coded) */}
      {scanResult && (
        <div
          className={`rounded-2xl p-5 sm:p-6 border shadow-lg transition-all animate-in fade-in zoom-in-95 ${
            isTripAllowed
              ? 'bg-green-50 border-green-400 text-green-950'
              : isWarning
              ? 'bg-amber-50 border-amber-400 text-amber-950'
              : 'bg-red-50 border-red-400 text-red-950'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b pb-4 mb-4 border-current/20 gap-3">
            <div className="flex items-start gap-3">
              {isTripAllowed ? (
                <div className="w-12 h-12 rounded-2xl bg-green-600 text-white flex items-center justify-center shadow flex-shrink-0">
                  <CheckCircle className="h-8 w-8" />
                </div>
              ) : isDuplicateScan ? (
                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow flex-shrink-0">
                  <RefreshCw className="h-7 w-7" />
                </div>
              ) : isDirectionAlreadyScanned ? (
                <div className="w-12 h-12 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow flex-shrink-0">
                  <AlertTriangle className="h-7 w-7" />
                </div>
              ) : isAlreadyUsed ? (
                <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow flex-shrink-0">
                  <Clock className="h-8 w-8" />
                </div>
              ) : isExpired ? (
                <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow flex-shrink-0">
                  <Calendar className="h-8 w-8" />
                </div>
              ) : isRouteMismatch ? (
                <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow flex-shrink-0">
                  <AlertTriangle className="h-8 w-8" />
                </div>
              ) : isUnpaid || isPending || isPaymentIssue ? (
                <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow flex-shrink-0">
                  <AlertOctagon className="h-8 w-8" />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow flex-shrink-0">
                  <XCircle className="h-8 w-8" />
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wide">
                    {isTripAllowed &&
                      (scanResult.tripType === 'OUTWARD' || scanResult.tripNumber === 1
                        ? 'TRIP ALLOWED: OUTWARD COMMUTE (1/2)'
                        : scanResult.tripType === 'RETURN' || scanResult.tripNumber === 2
                        ? 'TRIP ALLOWED: RETURN COMMUTE (2/2)'
                        : 'VALID BUS PASS')}
                    {isDuplicateScan && 'ACCIDENTAL RE-SCAN (NO EXTRA CHARGE)'}
                    {isDirectionAlreadyScanned && `${scanResult.tripType || scanDirection} JOURNEY ALREADY SCANNED TODAY`}
                    {isAlreadyUsed && 'TRIP REJECTED: DAILY LIMIT REACHED (2/2 COMMUTES USED)'}
                    {isExpired && 'TRIP REJECTED: PASS EXPIRED'}
                    {isRouteMismatch && 'TRIP REJECTED: ROUTE MISMATCH'}
                    {isUnpaid && 'TRIP REJECTED: UNPAID PASS'}
                    {isPending && 'TRIP REJECTED: PAYMENT / APPROVAL PENDING'}
                    {!isUnpaid && !isPending && isPaymentIssue && 'TRIP REJECTED: PAYMENT / APPROVAL ISSUE'}
                    {isInvalid && 'INVALID OR UNREGISTERED PASS'}
                  </h2>

                  {/* Explicit Result Status Badges */}
                  <span
                    className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full border ${
                      isTripAllowed
                        ? 'bg-green-200 text-green-950 border-green-300'
                        : isDuplicateScan
                        ? 'bg-amber-200 text-amber-950 border-amber-300'
                        : isDirectionAlreadyScanned
                        ? 'bg-amber-200 text-amber-950 border-amber-300'
                        : isExpired
                        ? 'bg-red-200 text-red-950 border-red-300'
                        : isUnpaid
                        ? 'bg-amber-200 text-amber-950 border-amber-300'
                        : isPending
                        ? 'bg-yellow-200 text-yellow-950 border-yellow-300'
                        : 'bg-red-200 text-red-950 border-red-300'
                    }`}
                  >
                    {isTripAllowed
                      ? 'VALID'
                      : isDuplicateScan
                      ? 'DUPLICATE SCAN'
                      : isDirectionAlreadyScanned
                      ? 'ALREADY SCANNED'
                      : isExpired
                      ? 'EXPIRED'
                      : isUnpaid
                      ? 'UNPAID'
                      : isPending
                      ? 'PENDING'
                      : scanResult.result || 'INVALID'}
                  </span>
                </div>
                <p className="text-xs font-semibold opacity-90 mt-0.5">{scanResult.message}</p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 self-stretch sm:self-auto justify-end flex-shrink-0 pt-2 sm:pt-0">
              <button
                type="button"
                onClick={() => {
                  setScanResult(null);
                  if (activeMode === 'camera') {
                    setScannerActive(true);
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 bg-yellow-400 hover:bg-yellow-300 active:scale-95 text-gray-950 font-bold px-3.5 py-2 rounded-xl text-xs shadow-sm transition border border-yellow-500/30"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                <span>Scan Again</span>
              </button>
              <button
                type="button"
                onClick={() => setScanResult(null)}
                className="inline-flex items-center justify-center gap-1.5 bg-white/80 hover:bg-white active:scale-95 text-gray-800 font-bold px-3.5 py-2 rounded-xl text-xs shadow-sm transition border border-gray-300 hover:border-gray-400"
              >
                <X className="h-3.5 w-3.5 shrink-0 text-red-600" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Passenger & Route Card Details if pass data returned */}
          {scanResult.passNumber && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {/* Passenger Identity Card */}
                <div className="space-y-2 bg-white/80 backdrop-blur p-4 rounded-xl border border-current/20 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sm block text-red-800">
                      {scanResult.passNumber}
                    </span>
                    {scanResult.remainingDaysText && (
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          isExpired
                            ? 'bg-red-100 text-red-800 border border-red-300'
                            : 'bg-green-100 text-green-800 border border-green-300'
                        }`}
                      >
                        {scanResult.remainingDaysText}
                      </span>
                    )}
                  </div>
                  <p className="font-extrabold text-gray-900 text-base">{scanResult.passengerName}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded text-[10px]">
                      {scanResult.passCategory ? scanResult.passCategory.replace(/_/g, ' ') : 'PASS'}
                    </span>
                    <span className="bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded text-[10px]">
                      {scanResult.passType ? scanResult.passType.replace(/_/g, ' ') : 'PASS'}
                    </span>
                    <span className="bg-gray-100 text-gray-800 font-bold px-2 py-0.5 rounded text-[10px]">
                      Status: {scanResult.passStatus || 'ACTIVE'}
                    </span>
                    {scanResult.paymentStatus && (
                      <span
                        className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                          scanResult.paymentStatus === 'SUCCESS'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        Payment: {scanResult.paymentStatus}
                      </span>
                    )}
                  </div>
                </div>

                {/* Route & Timings Card */}
                <div className="space-y-2 bg-white/80 backdrop-blur p-4 rounded-xl border border-current/20 shadow-sm">
                  <span className="font-bold text-gray-800 block text-sm">
                    {scanResult.routeName} {scanResult.routeCode ? `(${scanResult.routeCode})` : ''}
                  </span>
                  <p className="text-gray-600 flex items-center gap-1 font-semibold">
                    <span>{scanResult.sourceStop}</span>
                    <ArrowRight className="h-3 w-3 text-red-600" />
                    <span>{scanResult.destinationStop}</span>
                  </p>
                  <div className="text-[11px] text-gray-600 pt-1 border-t border-gray-200 flex flex-col gap-1">
                    <span>
                      Validity: <strong>{scanResult.startDate}</strong> to{' '}
                      <strong className="text-red-700">{scanResult.expiryDate}</strong>
                    </span>

                    {/* Outward & Return Commute Status */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          scanResult.outwardTripTime || scanResult.outwardCommuteTime
                            ? 'bg-green-100 text-green-900 border border-green-300'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        ➡️ Outward: {(scanResult.outwardTripTime || scanResult.outwardCommuteTime)
                          ? `Used at ${scanResult.outwardTripTime || scanResult.outwardCommuteTime}`
                          : 'Available'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          scanResult.returnTripTime || scanResult.returnCommuteTime
                            ? 'bg-green-100 text-green-900 border border-green-300'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        ↩️ Return: {(scanResult.returnTripTime || scanResult.returnCommuteTime)
                          ? `Used at ${scanResult.returnTripTime || scanResult.returnCommuteTime}`
                          : 'Available'}
                      </span>
                    </div>

                    {isAlreadyUsed && scanResult.previousTripTime && (
                      <span className="text-red-700 font-bold">
                        ⚠️ Trips today: {scanResult.previousTripTime}
                      </span>
                    )}
                    {isTripAllowed && scanResult.tripTime && (
                      <span className="text-green-700 font-bold">
                        ✓ Travel recorded at: {scanResult.tripTime} IST ({scanResult.tripType || 'TODAY'})
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Recent Scans Log Table */}
      {recentScans.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <History className="h-4 w-4 text-gray-500" />
            Recent Scans on this Shift
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b">
                <tr>
                  <th className="py-2 px-3">Pass ID</th>
                  <th className="py-2 px-3">Direction</th>
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3">Time</th>
                  <th className="py-2 px-3">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentScans.map((scan) => {
                  const formatScanTime = (val) => {
                    if (!val) return '-';
                    try {
                      const str = String(val).trim();
                      const d = new Date(str.includes('+') || str.endsWith('Z') ? str : `${str}+05:30`);
                      if (isNaN(d.getTime())) return str;
                      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                    } catch {
                      return String(val);
                    }
                  };
                  return (
                    <tr key={scan.id} className="hover:bg-gray-50">
                      <td className="py-2 px-3 font-mono font-bold text-gray-800">
                        {scan.pass?.passNumber || `Pass #${scan.pass?.id || '-'}`}
                      </td>
                      <td className="py-2 px-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          scan.tripType === 'RETURN' || scan.tripNumber === 2
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}>
                          {scan.tripType === 'RETURN' || scan.tripNumber === 2 ? (
                            <><ArrowLeft className="h-3 w-3" /> RETURN</>
                          ) : (
                            <><ArrowRight className="h-3 w-3" /> OUTWARD</>
                          )}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-gray-600">{scan.travelDate}</td>
                      <td className="py-2 px-3 text-gray-600">
                        {formatScanTime(scan.tripTime)}
                      </td>
                      <td className="py-2 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            scan.scanStatus === 'TRIP_ALLOWED' || scan.scanStatus === 'VALID'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {scan.scanStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScanQrPage;
