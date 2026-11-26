import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import TasgaonLiveMap from '../../components/maps/TasgaonLiveMap';
import {
  Bus,
  Search,
  QrCode,
  MapPin,
  CheckCircle,
  ArrowRight,
  ShieldAlert,
  GraduationCap,
  Users,
  Clock,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Compass,
  CreditCard
} from 'lucide-react';

const HomePage = () => {
  const navigate = useNavigate();
  const [stops, setStops] = useState([]);
  const [sourceStopId, setSourceStopId] = useState('');
  const [destStopId, setDestStopId] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [expandedRouteId, setExpandedRouteId] = useState(null);

  useEffect(() => {
    // Fetch all stops across Tasgaon Taluka on component mount
    api.get('/transit/stops')
      .then(res => {
        if (res.data && res.data.length > 0) {
          setStops(res.data);
        }
      })
      .catch(() => {
        api.get('/stops').then(r => setStops(r.data || [])).catch(() => setStops([]));
      });
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchError('');

    if (!sourceStopId || !destStopId) {
      setSearchError('Please select both starting and destination stops.');
      return;
    }

    if (sourceStopId === destStopId) {
      setSearchError('Starting stop and destination stop cannot be identical.');
      return;
    }

    try {
      setSearching(true);
      const res = await api.get('/transit/routes/search', {
        params: {
          origin_stop_id: sourceStopId,
          destination_stop_id: destStopId
        }
      });
      setSearchResults(res.data || []);
      if (res.data && res.data.length > 0) {
        setExpandedRouteId(res.data[0].routeId);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to search routes. Please try again.';
      setSearchError(msg);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const isSameStop = sourceStopId && destStopId && sourceStopId === destStopId;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 overflow-x-hidden">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-red-800 via-red-700 to-red-900 text-white py-10 sm:py-16 px-4 sm:px-6 lg:px-8 shadow-inner">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-4 sm:space-y-6">
            <div className="inline-flex items-center gap-2 bg-red-900/70 border border-red-500/50 text-yellow-300 px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold tracking-wide uppercase">
              <Bus className="h-3.5 w-3.5" /> Dedicated to Tasgaon Taluka Commuters
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              Smart Bus Pass Management & Real-Time Tracking
            </h1>
            <p className="text-red-100 text-sm sm:text-base lg:text-lg max-w-2xl leading-relaxed">
              Experience seamless public transit across Tasgaon Taluka. Apply for student and commuter bus passes online, verify via encrypted QR codes, and track MSRTC buses live on interactive maps.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/register"
                className="w-full sm:w-auto bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-extrabold px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition flex items-center justify-center gap-2 text-sm sm:text-base"
              >
                Apply for Bus Pass <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/live-map"
                className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-xl border border-white/30 backdrop-blur transition flex items-center justify-center gap-2 text-sm sm:text-base"
              >
                <MapPin className="h-4 w-4 text-yellow-300" /> View Live Buses
              </Link>
            </div>
          </div>

          {/* Quick Route Search Card */}
          <div className="lg:col-span-5 bg-white text-gray-900 p-5 sm:p-7 rounded-2xl shadow-2xl border border-gray-100">
            <h3 className="text-lg sm:text-xl font-black text-gray-900 mb-1 flex items-center gap-2">
              <Search className="h-5 w-5 text-red-600" /> Find Bus Routes
            </h3>
            <p className="text-xs text-gray-500 mb-4 sm:mb-6">
              Search direct bus services between any two halts in Tasgaon Taluka
            </p>

            {searchError && (
              <div className="mb-4 bg-red-50 border-l-4 border-red-600 p-3 rounded-md flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                <p className="text-xs text-red-700 font-medium">{searchError}</p>
              </div>
            )}

            <form onSubmit={handleSearch} className="space-y-3.5 sm:space-y-4">
              <div>
                <label className="block text-[11px] sm:text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Starting Stop (Source)
                </label>
                <select
                  value={sourceStopId}
                  onChange={(e) => {
                    setSourceStopId(e.target.value);
                    setSearchError('');
                  }}
                  required
                  className="w-full border border-gray-300 rounded-xl p-2.5 sm:p-3 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none bg-white transition"
                >
                  <option value="">-- Choose Starting Stop --</option>
                  {stops.map(stop => (
                    <option
                      key={stop.id}
                      value={stop.id}
                      disabled={destStopId && Number(destStopId) === stop.id}
                    >
                      {stop.stopName} {stop.village?.villageName ? `(${stop.village.villageName})` : ''}
                      {destStopId && Number(destStopId) === stop.id ? ' - (Destination)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] sm:text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Destination Stop
                </label>
                <select
                  value={destStopId}
                  onChange={(e) => {
                    setDestStopId(e.target.value);
                    setSearchError('');
                  }}
                  required
                  className="w-full border border-gray-300 rounded-xl p-2.5 sm:p-3 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none bg-white transition"
                >
                  <option value="">-- Choose Destination Stop --</option>
                  {stops.map(stop => (
                    <option
                      key={stop.id}
                      value={stop.id}
                      disabled={sourceStopId && Number(sourceStopId) === stop.id}
                    >
                      {stop.stopName} {stop.village?.villageName ? `(${stop.village.villageName})` : ''}
                      {sourceStopId && Number(sourceStopId) === stop.id ? ' - (Origin)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {isSameStop && (
                <p className="text-xs text-red-600 font-semibold">
                  Origin and destination stop cannot be the same.
                </p>
              )}

              <button
                type="submit"
                disabled={searching || !sourceStopId || !destStopId || isSameStop}
                className="w-full bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-bold py-3 rounded-xl shadow transition flex items-center justify-center gap-2 text-xs sm:text-sm"
              >
                {searching ? (
                  <>Searching Routes...</>
                ) : (
                  <>
                    <Search className="h-4 w-4" /> Search Available Routes
                  </>
                )}
              </button>
            </form>

            {/* Results Section */}
            {searchResults !== null && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                {searchResults.length === 0 ? (
                  <div className="text-xs text-amber-800 bg-amber-50 p-3 rounded-xl border border-amber-200 flex items-start gap-2">
                    <Compass className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">No direct routes found between these stops.</p>
                      <p className="text-[11px] text-amber-700 mt-0.5">
                        Please check connecting services at <strong>Tasgaon ST Bus Stand (Depot)</strong> or verify reverse direction route.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    <div className="flex justify-between items-center text-xs font-bold text-gray-700">
                      <span>Found {searchResults.length} Direct Route(s):</span>
                    </div>

                    {searchResults.map((rt) => {
                      const idVal = rt.routeId || rt.id;
                      const isExpanded = expandedRouteId === idVal;

                      return (
                        <div
                          key={idVal}
                          className="p-3 bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200 rounded-xl text-xs transition"
                        >
                          <div
                            onClick={() => setExpandedRouteId(isExpanded ? null : idVal)}
                            className="cursor-pointer select-none"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-black text-red-700 font-mono tracking-wide">
                                {rt.routeNumber || rt.routeCode}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
                                  <Clock className="h-3 w-3" /> {rt.estimatedDurationMinutes || rt.approxDurationMinutes || 30}m
                                </span>
                                {isExpanded ? <ChevronUp className="h-3.5 w-3.5 text-gray-400" /> : <ChevronDown className="h-3.5 w-3.5 text-gray-400" />}
                              </div>
                            </div>

                            <p className="font-semibold text-gray-800 mt-1 line-clamp-1">
                              {rt.routeName}
                            </p>

                            <div className="flex items-center justify-between mt-1 text-[11px] text-gray-500">
                              <span>Distance: <strong className="text-gray-700">{rt.segmentDistanceKm || rt.totalDistanceKm} km</strong></span>
                              {rt.estimatedFare && (
                                <span className="font-bold text-green-700">Fare: ₹{rt.estimatedFare}</span>
                              )}
                            </div>
                          </div>

                          {/* Expanded Halts Breakdown */}
                          {isExpanded && rt.intermediateStops && rt.intermediateStops.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-gray-200 space-y-1">
                              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                                Halts along this corridor:
                              </p>
                              <div className="space-y-1 max-h-32 overflow-y-auto">
                                {rt.intermediateStops.map((st) => (
                                  <div
                                    key={st.stopId || st.stopSequence}
                                    className={`flex items-center justify-between px-2 py-1 rounded text-[11px] ${
                                      st.isOrigin
                                        ? 'bg-blue-50 text-blue-900 font-bold border border-blue-200'
                                        : st.isDestination
                                        ? 'bg-green-50 text-green-900 font-bold border border-green-200'
                                        : 'text-gray-600'
                                    }`}
                                  >
                                    <span className="flex items-center gap-1.5 truncate">
                                      <span className="w-4 h-4 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-[9px] shrink-0">
                                        {st.stopSequence}
                                      </span>
                                      <span className="truncate">{st.stopName}</span>
                                    </span>
                                    <span className="text-[10px] text-gray-400 shrink-0 ml-1">
                                      {st.distanceFromSourceKm} km
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="py-10 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Modernizing Public Transit for Tasgaon</h2>
          <p className="text-gray-600 text-xs sm:text-sm mt-2">
            Engineered to replace manual paperwork with paperless digital passes, transparent fare subsidies, and live transit safety.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8">
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition">
            <div className="bg-red-100 text-red-700 w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center mb-4">
              <GraduationCap className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-base sm:text-lg text-gray-900 mb-2">Student & Commuter Concessions</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Upload bonafide certificates and student IDs to get verified bus pass discounts of up to 75% for daily travel between colleges and villages.
            </p>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition">
            <div className="bg-yellow-100 text-yellow-800 w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center mb-4">
              <QrCode className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-base sm:text-lg text-gray-900 mb-2">Encrypted QR Verification</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Conductors scan digital passes via smartphone camera for instant verification. Prevents counterfeit passes and expired journeys without delay.
            </p>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition">
            <div className="bg-blue-100 text-blue-700 w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center mb-4">
              <MapPin className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-base sm:text-lg text-gray-900 mb-2">Live GPS Telemetry</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Real-time WebSocket bus telemetry across Tasgaon corridors so passengers know exact arrival times at rural bus shelters.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Taluka Live Map Preview Section */}
      <section className="bg-white py-10 sm:py-14 border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3">
            <div>
              <span className="text-xs font-bold text-red-700 uppercase tracking-wider">Taluka Bus Radar</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1">Live Transit Map</h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                Real-time active buses across Tasgaon, Savlaj, Bastawade, and Manerajuri corridors.
              </p>
            </div>
            <Link
              to="/live-map"
              className="text-xs sm:text-sm font-bold text-red-700 hover:text-red-800 flex items-center gap-1 shrink-0"
            >
              Open Full Screen Radar <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="h-[360px] sm:h-[450px] rounded-2xl overflow-hidden border border-gray-200 shadow-md">
            <TasgaonLiveMap height="100%" interactive={true} />
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
