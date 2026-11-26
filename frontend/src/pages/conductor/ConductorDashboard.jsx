import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  Bus,
  QrCode,
  Radio,
  History,
  CheckCircle,
  AlertTriangle,
  Clock,
  Camera,
  Upload,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Play,
  Pause,
  Square,
  Navigation,
  MapPin,
  AlertCircle,
  Signal,
  Check
} from 'lucide-react';

const ConductorDashboard = () => {
  const { user } = useAuth();
  const [duty, setDuty] = useState(null);
  const [verifications, setVerifications] = useState([]);
  const [stats, setStats] = useState({
    totalScansToday: 0,
    validPassesVerified: 0,
    invalidPasses: 0,
    outwardScans: 0,
    returnScans: 0
  });
  const [loading, setLoading] = useState(true);

  // ─────────────────────────────────────────────────────────────────────────
  // Real-time GPS Tracking State
  // ─────────────────────────────────────────────────────────────────────────
  const [trackingActive, setTrackingActive] = useState(false);
  const [trackingPaused, setTrackingPaused] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const [gpsPermissionDenied, setGpsPermissionDenied] = useState(false);
  const [currentCoords, setCurrentCoords] = useState(null); // { lat, lng, speed, heading, accuracy, timestamp }
  const [packetsSent, setPacketsSent] = useState(0);
  const [lastPacketTime, setLastPacketTime] = useState(null);
  const [dutyEnding, setDutyEnding] = useState(false);

  const watchIdRef = useRef(null);
  const lastSentRef = useRef({ lat: null, lng: null, time: 0 });

  // Calculate distance between two points in meters (Haversine formula)
  const calculateDistanceMeters = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return 999999;
    const R = 6371000; // Earth radius in meters
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const fetchDashboardData = async () => {
    try {
      const [dutyRes, verifRes, statsRes] = await Promise.allSettled([
        api.get('/conductor/duty'),
        api.get('/conductor/verifications'),
        api.get('/conductor/stats')
      ]);

      if (dutyRes.status === 'fulfilled' && dutyRes.value.data?.id) {
        setDuty(dutyRes.value.data);
      }

      if (verifRes.status === 'fulfilled' && Array.isArray(verifRes.value.data)) {
        setVerifications(verifRes.value.data);
      }

      if (statsRes.status === 'fulfilled' && statsRes.value.data) {
        setStats(statsRes.value.data);
      }
    } catch (err) {
      console.error('Failed to load conductor dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // Browser Geolocation watchPosition Effect
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    // If tracking is stopped or paused, release watchPosition
    if (!trackingActive || trackingPaused || !duty?.bus?.id) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported by your browser.');
      setTrackingActive(false);
      return;
    }

    setGpsError(null);
    setGpsPermissionDenied(false);

    // Continuous real GPS tracking options
    const geoOptions = {
      enableHighAccuracy: true,
      maximumAge: 4000,
      timeout: 10000
    };

    const handleSuccess = async (pos) => {
      const { latitude, longitude, speed, heading, accuracy } = pos.coords;
      const now = Date.now();
      const speedKmph = speed != null && speed > 0 ? (speed * 3.6) : 0;
      const headingDeg = heading != null ? heading : 0;

      setCurrentCoords({
        lat: latitude,
        lng: longitude,
        speed: speedKmph.toFixed(1),
        heading: Math.round(headingDeg),
        accuracy: Math.round(accuracy),
        timestamp: new Date().toLocaleTimeString()
      });

      // Throttle: Send packet to Spring Boot every 5–10 seconds or when moved > 8 meters
      const last = lastSentRef.current;
      const timeElapsedSec = (now - last.time) / 1000;
      const distanceMovedMeters = calculateDistanceMeters(last.lat, last.lng, latitude, longitude);

      if (timeElapsedSec >= 6 || distanceMovedMeters >= 8 || last.time === 0) {
        try {
          await api.post('/tracking/location', {
            busId: duty.bus.id,
            latitude,
            longitude,
            speedKmph: Number(speedKmph.toFixed(2)),
            heading: Number(headingDeg.toFixed(2)),
            accuracy: Number(accuracy.toFixed(2))
          });

          lastSentRef.current = { lat: latitude, lng: longitude, time: now };
          setPacketsSent((prev) => prev + 1);
          setLastPacketTime(new Date().toLocaleTimeString());
          setGpsError(null);
        } catch (postErr) {
          console.error('Failed to post GPS telemetry', postErr);
          // If 403 / unauthorized duty, show clear message
          if (postErr.response?.status === 403) {
            setGpsError(postErr.response?.data?.message || 'Unauthorized: Active duty required for GPS transmission.');
          }
        }
      }
    };

    const handleError = (err) => {
      if (err.code === err.PERMISSION_DENIED) {
        setGpsPermissionDenied(true);
        setGpsError('GPS permission was denied on this device. Please grant Location permission in browser settings.');
        setTrackingActive(false);
      } else if (err.code === err.POSITION_UNAVAILABLE) {
        setGpsError('GPS signal unavailable. Please ensure Device Location (GPS) is turned ON.');
      } else if (err.code === err.TIMEOUT) {
        setGpsError('Acquiring satellite GPS fix... Please ensure you are not indoors.');
      } else {
        setGpsError(`GPS Error: ${err.message}`);
      }
    };

    watchIdRef.current = navigator.geolocation.watchPosition(handleSuccess, handleError, geoOptions);

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [trackingActive, trackingPaused, duty]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // Conductor Duty & GPS Controls
  // ─────────────────────────────────────────────────────────────────────────
  const handleStartTracking = async () => {
    setGpsError(null);
    setGpsPermissionDenied(false);

    try {
      // Notify backend to mark duty as ACTIVE
      await api.post('/conductor/duty/start');
      setTrackingActive(true);
      setTrackingPaused(false);
    } catch (err) {
      console.error('Failed to start duty', err);
      // Still attempt local tracking if duty already active
      setTrackingActive(true);
      setTrackingPaused(false);
    }
  };

  const handlePauseTracking = () => {
    setTrackingPaused(true);
  };

  const handleResumeTracking = () => {
    setTrackingPaused(false);
  };

  const handleEndDuty = async () => {
    if (!window.confirm('Are you sure you want to end your duty shift? This will stop live GPS transmission for your bus.')) {
      return;
    }

    try {
      setDutyEnding(true);
      // Stop local GPS watchPosition immediately
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setTrackingActive(false);
      setTrackingPaused(false);

      // Notify backend to set duty COMPLETED and bus status to AT_DEPOT
      await api.post('/conductor/duty/end');
      fetchDashboardData();
    } catch (err) {
      console.error('Failed to end duty', err);
    } finally {
      setDutyEnding(false);
    }
  };

  const formatTimestamp = (raw) => {
    if (!raw) return '-';
    try {
      const s = String(raw).trim();
      const d = new Date(s.includes('+') || s.endsWith('Z') ? s : `${s}+05:30`);
      if (isNaN(d.getTime())) return s;
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return String(raw);
    }
  };

  const totalScans = stats.totalScansToday || verifications.length;
  const validScans = stats.validPassesVerified ||
    verifications.filter(v => v.scanStatus === 'TRIP_ALLOWED' || v.scanStatus === 'VALID').length;
  const invalidScans = stats.invalidPasses != null ? stats.invalidPasses : Math.max(0, totalScans - validScans);

  return (
    <div className="space-y-6">
      {/* Header with Conductor Info and Quick Actions */}
      <div className="bg-gradient-to-r from-red-800 to-red-950 text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs text-yellow-300 font-bold uppercase tracking-wider">
            Tasgaon Depot Conductor Terminal
          </span>
          <div className="flex flex-wrap items-center gap-2.5 mt-1">
            <h1 className="text-2xl font-bold">{user?.fullName || 'Conductor'}</h1>
            {user?.employeeId && (
              <span className="bg-yellow-400 text-gray-950 font-mono font-black text-xs px-2.5 py-0.5 rounded-full shadow-xs">
                EMP ID: {user.employeeId}
              </span>
            )}
            {user?.username && (
              <span className="bg-white/20 text-white font-mono text-xs px-2 py-0.5 rounded-full">
                @{user.username}
              </span>
            )}
          </div>
          <p className="text-red-200 text-xs mt-1.5">
            Depot Duty Roster: Tasgaon Taluka Services • Phone: {user?.phoneNumber || 'N/A'} • Email: {user?.email}
          </p>
        </div>

        {/* Quick Action Navigation Buttons */}
        <div className="flex flex-wrap gap-2">
          <Link
            to="/conductor/scan?mode=camera"
            className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold text-xs sm:text-sm px-3.5 py-2.5 rounded-lg shadow transition flex items-center gap-1.5 active:scale-95"
          >
            <Camera className="h-4 w-4" /> Scan Camera
          </Link>
          <Link
            to="/conductor/scan?mode=upload"
            className="bg-white/10 hover:bg-white/20 text-white border border-white/30 text-xs sm:text-sm font-medium px-3.5 py-2.5 rounded-lg transition flex items-center gap-1.5"
          >
            <Upload className="h-4 w-4 text-yellow-300" /> Upload QR
          </Link>
          <Link
            to="/conductor/gps"
            className="bg-white/10 hover:bg-white/20 text-white border border-white/30 text-xs sm:text-sm font-medium px-3.5 py-2.5 rounded-lg transition flex items-center gap-1.5"
          >
            <Radio className="h-4 w-4 text-green-400 animate-pulse" /> Full GPS Cockpit
          </Link>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* REAL-TIME CONDUCTOR LIVE BUS TRACKING & DUTY CONTROLS               */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {duty ? (
        <div className="bg-white rounded-2xl p-6 border-2 border-red-100 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${
                  trackingActive && !trackingPaused
                    ? 'bg-green-500 animate-pulse ring-4 ring-green-100'
                    : trackingPaused
                    ? 'bg-amber-400 ring-4 ring-amber-100'
                    : 'bg-gray-300'
                }`}></span>
                <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                  <Radio className="h-5 w-5 text-red-600" />
                  Live Bus GPS Telemetry & Shift Controls
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Broadcast actual real-world GPS coordinates from your Android device to passengers & depot admin.
              </p>
            </div>

            {/* Tracking Status Pill */}
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold px-3 py-1 rounded-full border ${
                trackingActive && !trackingPaused
                  ? 'bg-green-50 text-green-800 border-green-300'
                  : trackingPaused
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-gray-50 text-gray-700 border-gray-300'
              }`}>
                {trackingActive && !trackingPaused
                  ? '🟢 TRANSMITTING LIVE GPS'
                  : trackingPaused
                  ? '⏸️ GPS PAUSED'
                  : '⚪ TRACKING IDLE'}
              </span>
            </div>
          </div>

          {/* Assigned Bus, Route, and Duty Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200">
              <span className="text-gray-400 block text-[10px] uppercase font-bold">Assigned Bus</span>
              <p className="text-lg font-black text-red-700 font-mono mt-0.5">{duty.bus?.busNumber}</p>
              <span className="text-xs text-gray-600 font-medium">{duty.bus?.busType} ({duty.bus?.totalSeats} Seats)</span>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200">
              <span className="text-gray-400 block text-[10px] uppercase font-bold">Assigned Route</span>
              <p className="text-sm font-bold text-gray-900 mt-0.5">{duty.route?.routeName}</p>
              <span className="text-xs text-red-700 font-mono font-bold">
                {duty.route?.routeCode} ({duty.route?.totalDistanceKm} km)
              </span>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200">
              <span className="text-gray-400 block text-[10px] uppercase font-bold">Shift & Telemetry Sent</span>
              <p className="text-sm font-bold text-gray-900 mt-0.5">{duty.shift} SHIFT</p>
              <span className="text-xs text-gray-600 font-mono font-bold">
                Packets: <strong className="text-gray-900">{packetsSent}</strong> • Last: {lastPacketTime || 'Never'}
              </span>
            </div>
          </div>

          {/* Live GPS Telemetry Readout */}
          {trackingActive && currentCoords && (
            <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-xl p-4 shadow-sm">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-semibold">Current Latitude</span>
                  <p className="font-mono font-black text-yellow-400 text-sm">{currentCoords.lat.toFixed(6)}° N</p>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-semibold">Current Longitude</span>
                  <p className="font-mono font-black text-yellow-400 text-sm">{currentCoords.lng.toFixed(6)}° E</p>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-semibold">Vehicle Speed</span>
                  <p className="font-mono font-black text-green-400 text-sm">{currentCoords.speed} km/h</p>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-semibold">GPS Accuracy</span>
                  <p className={`font-mono font-bold text-xs ${
                    currentCoords.accuracy <= 15 ? 'text-green-400' : currentCoords.accuracy <= 50 ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                    ±{currentCoords.accuracy} m ({currentCoords.accuracy <= 15 ? 'High Fix' : 'Fair'})
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* GPS Error & Permission Messages */}
          {gpsError && (
            <div className="bg-red-50 border-l-4 border-red-600 p-3.5 rounded-xl text-xs text-red-800 flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">GPS Telemetry Warning</p>
                <p className="text-red-700 mt-0.5">{gpsError}</p>
                {gpsPermissionDenied && (
                  <p className="text-gray-700 mt-1.5 text-[11px] bg-white p-2 rounded border border-red-200">
                    💡 <strong>Android Chrome fix:</strong> Tap the lock/tune icon near the URL address bar ➔ Site Settings ➔ Location ➔ Select "Allow" ➔ Return and click Start Live Tracking.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Duty & Tracking Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!trackingActive ? (
              <button
                type="button"
                onClick={handleStartTracking}
                className="bg-green-600 hover:bg-green-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-xl shadow transition flex items-center gap-2"
              >
                <Play className="h-4 w-4 fill-white" />
                <span>Start Duty / Start Live Tracking</span>
              </button>
            ) : (
              <>
                {trackingPaused ? (
                  <button
                    type="button"
                    onClick={handleResumeTracking}
                    className="bg-green-600 hover:bg-green-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow transition flex items-center gap-1.5"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    <span>Resume Live Tracking</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePauseTracking}
                    className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-gray-950 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow transition flex items-center gap-1.5"
                  >
                    <Pause className="h-4 w-4" />
                    <span>Pause Tracking</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleEndDuty}
                  disabled={dutyEnding}
                  className="bg-red-700 hover:bg-red-800 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow transition flex items-center gap-1.5 ml-auto"
                >
                  <Square className="h-4 w-4 fill-white" />
                  <span>{dutyEnding ? 'Ending Duty...' : 'End Shift / Duty'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800 flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-amber-600 shrink-0" />
          <div>
            <p className="font-bold text-sm">No duty assigned for today yet.</p>
            <p className="text-amber-700 mt-0.5">
              Please contact the Tasgaon Depot Administrator to assign a bus and route before starting live tracking.
            </p>
          </div>
        </div>
      )}

      {/* Verification Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Scans */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-blue-100 text-blue-800 flex-shrink-0">
            <QrCode className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase font-semibold">Total Scans Today</p>
            <p className="text-2xl font-extrabold text-gray-900">{totalScans}</p>
          </div>
        </div>

        {/* Valid Passes Verified with Direction Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-green-100 text-green-800 flex-shrink-0">
            <CheckCircle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase font-semibold">Valid Passes Verified</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-green-700">{validScans}</span>
              {(stats.outwardScans > 0 || stats.returnScans > 0) && (
                <span className="text-[11px] font-semibold text-gray-500">
                  (➡️ {stats.outwardScans} Outward • ↩️ {stats.returnScans} Return)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Expired / Invalid Passes */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-red-100 text-red-800 flex-shrink-0">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase font-semibold">Expired / Invalid</p>
            <p className="text-2xl font-extrabold text-red-700">{invalidScans}</p>
          </div>
        </div>
      </div>

      {/* Compact Recent Pass Validations Preview */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between border-b pb-3 mb-4">
          <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
            <History className="h-4 w-4 text-gray-500" /> Recent Pass Validations
          </h3>
          <Link
            to="/conductor/history"
            className="text-xs text-red-700 font-semibold hover:underline flex items-center gap-1"
          >
            <span>View All Scans</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-gray-400">Loading scan logs...</div>
        ) : verifications.length === 0 ? (
          <p className="text-xs text-gray-400 py-6 text-center">No passes scanned yet in this shift.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                <tr>
                  <th className="p-2.5">Pass Number</th>
                  <th className="p-2.5">Direction</th>
                  <th className="p-2.5">Result</th>
                  <th className="p-2.5">Passenger</th>
                  <th className="p-2.5">Route</th>
                  <th className="p-2.5">Time (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {verifications.slice(0, 5).map((v) => {
                  const isAllowed = v.scanStatus === 'TRIP_ALLOWED' || v.scanStatus === 'VALID';
                  const isWarning = v.scanStatus === 'DUPLICATE_SCAN' || v.scanStatus === 'DIRECTION_ALREADY_SCANNED';
                  const passNum = v.pass?.passNumber || (v.pass?.id ? `Pass #${v.pass.id}` : '-');
                  const passengerName = v.pass?.passenger?.fullName || '-';
                  const routeCode = v.pass?.route?.routeCode || v.route?.routeCode || '-';

                  return (
                    <tr key={v.id} className="hover:bg-gray-50">
                      <td className="p-2.5 font-mono font-bold text-red-700">{passNum}</td>
                      <td className="p-2.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          v.tripType === 'RETURN' || v.tripNumber === 2
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}>
                          {v.tripType === 'RETURN' || v.tripNumber === 2 ? (
                            <><ArrowLeft className="h-3 w-3" /> RETURN</>
                          ) : (
                            <><ArrowRight className="h-3 w-3" /> OUTWARD</>
                          )}
                        </span>
                      </td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          isAllowed
                            ? 'bg-green-100 text-green-800'
                            : isWarning
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {v.scanStatus || 'UNKNOWN'}
                        </span>
                      </td>
                      <td className="p-2.5 font-medium text-gray-800">{passengerName}</td>
                      <td className="p-2.5 text-gray-500 font-mono">{routeCode}</td>
                      <td className="p-2.5 text-gray-500 font-mono">
                        {formatTimestamp(v.tripTime)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConductorDashboard;
