import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  Radio,
  Navigation,
  CheckCircle,
  AlertTriangle,
  Play,
  Pause,
  Square,
  MapPin,
  ArrowLeft,
  Signal,
  Clock,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

const GpsEmitterPage = () => {
  const [duty, setDuty] = useState(null);
  const [transmitting, setTransmitting] = useState(false);
  const [paused, setPaused] = useState(false);
  const [currentCoords, setCurrentCoords] = useState(null);
  const [broadcastCount, setBroadcastCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Standby • Ready to broadcast');
  const [gpsError, setGpsError] = useState(null);
  const [gpsPermissionDenied, setGpsPermissionDenied] = useState(false);
  const [telemetryHistory, setTelemetryHistory] = useState([]);
  const [dutyEnding, setDutyEnding] = useState(false);

  const watchIdRef = useRef(null);
  const lastSentRef = useRef({ lat: null, lng: null, time: 0 });

  useEffect(() => {
    fetchDuty();
  }, []);

  const fetchDuty = () => {
    api.get('/conductor/duty')
      .then(res => {
        if (res.data && res.data.id) setDuty(res.data);
      })
      .catch(err => console.error(err));
  };

  // Distance calculator (meters)
  const calculateDistanceMeters = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return 999999;
    const R = 6371000;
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

  // Continuous real device GPS via navigator.geolocation.watchPosition
  useEffect(() => {
    if (!transmitting || paused || !duty?.bus?.id) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!('geolocation' in navigator)) {
      setStatusMessage('Geolocation is not supported by your mobile browser.');
      setGpsError('Geolocation API unavailable.');
      setTransmitting(false);
      return;
    }

    setStatusMessage('Transmitting live device coordinates to Spring Boot WebSocket & REST...');
    setGpsError(null);
    setGpsPermissionDenied(false);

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
      const timeStr = new Date().toLocaleTimeString();

      setCurrentCoords({
        lat: latitude,
        lng: longitude,
        speed: speedKmph.toFixed(1),
        heading: Math.round(headingDeg),
        accuracy: Math.round(accuracy),
        timestamp: timeStr
      });

      // Throttle: Send packet to Spring Boot every 5–8 seconds or if distance moved > 8 meters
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
          setBroadcastCount(c => c + 1);
          setGpsError(null);

          // Append to telemetry table log (keep latest 8)
          setTelemetryHistory(prev => [
            {
              id: now,
              time: timeStr,
              lat: latitude.toFixed(6),
              lng: longitude.toFixed(6),
              speed: `${speedKmph.toFixed(1)} km/h`,
              accuracy: `±${Math.round(accuracy)}m`,
              status: '200 OK'
            },
            ...prev.slice(0, 7)
          ]);
        } catch (err) {
          console.error('Location post failed', err);
          if (err.response?.status === 403) {
            setGpsError(err.response?.data?.message || 'Unauthorized: Active duty shift required for GPS transmission.');
          }
        }
      }
    };

    const handleError = (err) => {
      if (err.code === err.PERMISSION_DENIED) {
        setGpsPermissionDenied(true);
        setGpsError('GPS permission was denied on this mobile device.');
        setStatusMessage('GPS Permission Denied');
        setTransmitting(false);
      } else if (err.code === err.POSITION_UNAVAILABLE) {
        setGpsError('GPS signal unavailable. Please ensure Device Location (GPS) is turned ON.');
        setStatusMessage('GPS Signal Searching...');
      } else if (err.code === err.TIMEOUT) {
        setGpsError('Acquiring satellite GPS lock... Please stand under open sky.');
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
  }, [transmitting, paused, duty]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const handleStart = async () => {
    setGpsError(null);
    setGpsPermissionDenied(false);
    try {
      await api.post('/conductor/duty/start');
      setTransmitting(true);
      setPaused(false);
    } catch (e) {
      setTransmitting(true);
      setPaused(false);
    }
  };

  const handlePause = () => {
    setPaused(true);
    setStatusMessage('Telemetry transmission paused');
  };

  const handleResume = () => {
    setPaused(false);
  };

  const handleEndDuty = async () => {
    if (!window.confirm('End your duty shift? This will immediately terminate live GPS transmission.')) {
      return;
    }

    try {
      setDutyEnding(true);
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setTransmitting(false);
      setPaused(false);

      await api.post('/conductor/duty/end');
      fetchDuty();
    } catch (err) {
      console.error('Failed to end duty', err);
    } finally {
      setDutyEnding(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link to="/conductor/dashboard" className="text-gray-500 hover:text-red-700 transition">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span className="text-xs font-bold uppercase tracking-wider text-red-700">Real-Time Mobile Telemetry Cockpit</span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 mt-1">Transmit Bus GPS Location</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Broadcasts your device's actual GPS coordinates to passenger live maps and depot admin via Spring Boot WebSocket.
          </p>
        </div>

        <Link
          to="/conductor/dashboard"
          className="text-xs font-bold bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 px-3.5 py-2 rounded-xl transition shadow-xs self-start sm:self-auto"
        >
          Return to Dashboard
        </Link>
      </div>

      {duty ? (
        <div className="space-y-6">
          {/* Duty & Telemetry Status Card */}
          <div className="bg-white rounded-2xl border-2 border-red-100 p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <span className="text-[10px] font-mono text-gray-400 block uppercase font-bold">Broadcasting For Bus</span>
                <p className="text-2xl font-black text-red-700 font-mono mt-0.5">{duty.bus?.busNumber}</p>
                <p className="text-xs text-gray-700 font-semibold mt-0.5">{duty.route?.routeCode}: {duty.route?.routeName}</p>
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Telemetry Packets Broadcast</span>
                <span className="text-3xl font-black text-gray-900 font-mono">{broadcastCount}</span>
              </div>
            </div>

            {/* Current Broadcast Status Strip */}
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-3.5 h-3.5 rounded-full ${
                  transmitting && !paused
                    ? 'bg-green-500 animate-pulse ring-4 ring-green-100'
                    : paused
                    ? 'bg-amber-400 ring-4 ring-amber-100'
                    : 'bg-gray-300'
                }`}></div>
                <div>
                  <p className="font-extrabold text-gray-900">{statusMessage}</p>
                  {currentCoords && (
                    <p className="text-gray-600 text-[11px] font-mono mt-0.5">
                      Lat: {currentCoords.lat.toFixed(6)}, Lng: {currentCoords.lng.toFixed(6)} • Speed: {currentCoords.speed} km/h • Accuracy: ±{currentCoords.accuracy}m
                    </p>
                  )}
                </div>
              </div>

              <span className={`text-[11px] font-bold px-3 py-1 rounded-full uppercase self-start sm:self-auto ${
                transmitting && !paused
                  ? 'bg-green-100 text-green-800 border border-green-300'
                  : paused
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : 'bg-gray-100 text-gray-700'
              }`}>
                {transmitting && !paused ? 'LIVE BROADCASTING' : paused ? 'PAUSED' : 'OFFLINE'}
              </span>
            </div>

            {/* Live GPS Telemetry Cockpit Gauges */}
            {transmitting && currentCoords && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gradient-to-r from-gray-900 to-gray-800 text-white p-5 rounded-2xl shadow-md">
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Latitude (GPS)</span>
                  <p className="text-base sm:text-lg font-black font-mono text-yellow-400 mt-0.5">{currentCoords.lat.toFixed(6)}° N</p>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Longitude (GPS)</span>
                  <p className="text-base sm:text-lg font-black font-mono text-yellow-400 mt-0.5">{currentCoords.lng.toFixed(6)}° E</p>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Driving Speed</span>
                  <p className="text-base sm:text-lg font-black font-mono text-green-400 mt-0.5">{currentCoords.speed} km/h</p>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Satellite Fix Accuracy</span>
                  <p className={`text-base sm:text-lg font-black font-mono mt-0.5 ${
                    currentCoords.accuracy <= 15 ? 'text-green-400' : currentCoords.accuracy <= 50 ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                    ±{currentCoords.accuracy} m
                  </p>
                </div>
              </div>
            )}

            {/* GPS Error & Permission Messages */}
            {gpsError && (
              <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-xl text-xs text-red-800 space-y-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
                  <p className="font-bold text-sm">GPS Telemetry Error</p>
                </div>
                <p className="text-red-700">{gpsError}</p>
                {gpsPermissionDenied && (
                  <div className="bg-white p-3 rounded-lg border border-red-200 text-[11px] text-gray-700">
                    <p className="font-bold text-red-800 mb-1">Android Mobile Permission Instructions:</p>
                    <ol className="list-decimal pl-4 space-y-1">
                      <li>Tap the <strong>Site settings / lock</strong> icon in your Android Chrome URL bar.</li>
                      <li>Select <strong>Permissions ➔ Location</strong>.</li>
                      <li>Switch option to <strong>Allow</strong>.</li>
                      <li>Return here and click <strong>Start Device GPS Telemetry</strong>.</li>
                    </ol>
                  </div>
                )}
              </div>
            )}

            {/* Duty & Telemetry Controls */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {!transmitting ? (
                <button
                  type="button"
                  onClick={handleStart}
                  className="bg-green-600 hover:bg-green-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-xl shadow-md transition flex items-center gap-2"
                >
                  <Play className="h-4 w-4 fill-white" />
                  <span>Start Device GPS Telemetry</span>
                </button>
              ) : (
                <>
                  {paused ? (
                    <button
                      type="button"
                      onClick={handleResume}
                      className="bg-green-600 hover:bg-green-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-xl shadow transition flex items-center gap-1.5"
                    >
                      <Play className="h-4 w-4 fill-white" />
                      <span>Resume Telemetry</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePause}
                      className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-gray-950 font-bold text-xs sm:text-sm px-5 py-3 rounded-xl shadow transition flex items-center gap-1.5"
                    >
                      <Pause className="h-4 w-4" />
                      <span>Pause Telemetry</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleEndDuty}
                    disabled={dutyEnding}
                    className="bg-red-700 hover:bg-red-800 active:scale-95 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-xl shadow transition flex items-center gap-1.5 ml-auto"
                  >
                    <Square className="h-4 w-4 fill-white" />
                    <span>{dutyEnding ? 'Ending Shift...' : 'End Shift / Duty'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Telemetry Log Table */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                <Signal className="h-4 w-4 text-red-600" /> Recent Telemetry Packets Log
              </h3>
              <span className="text-[10px] text-gray-400 font-mono">Real Mobile Geolocation Data</span>
            </div>

            {telemetryHistory.length === 0 ? (
              <p className="text-xs text-gray-400 py-6 text-center">
                No telemetry packets recorded yet. Click "Start Device GPS Telemetry" above.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5">Time</th>
                      <th className="p-2.5">Latitude</th>
                      <th className="p-2.5">Longitude</th>
                      <th className="p-2.5">Speed</th>
                      <th className="p-2.5">Accuracy</th>
                      <th className="p-2.5">Backend Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-mono">
                    {telemetryHistory.map(pkt => (
                      <tr key={pkt.id} className="hover:bg-gray-50">
                        <td className="p-2.5 text-gray-700">{pkt.time}</td>
                        <td className="p-2.5 text-yellow-700 font-bold">{pkt.lat}° N</td>
                        <td className="p-2.5 text-yellow-700 font-bold">{pkt.lng}° E</td>
                        <td className="p-2.5 text-green-700 font-bold">{pkt.speed}</td>
                        <td className="p-2.5 text-gray-600">{pkt.accuracy}</td>
                        <td className="p-2.5">
                          <span className="bg-green-100 text-green-800 text-[10px] font-bold px-2 py-0.5 rounded">
                            {pkt.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="p-8 bg-white rounded-2xl border text-center text-xs text-gray-500 space-y-2">
          <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto" />
          <p className="font-bold text-gray-800 text-sm">No duty assigned to your account for today.</p>
          <p>Please contact the Tasgaon Depot Administrator to assign a bus and route before broadcasting GPS.</p>
        </div>
      )}
    </div>
  );
};

export default GpsEmitterPage;
