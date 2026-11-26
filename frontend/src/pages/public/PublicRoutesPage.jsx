import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  Compass,
  MapPin,
  Clock,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Search,
  Filter,
  AlertCircle,
  RotateCcw
} from 'lucide-react';

const PublicRoutesPage = () => {
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [expandedRouteId, setExpandedRouteId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Search Filter State
  const [sourceStopId, setSourceStopId] = useState('');
  const [destStopId, setDestStopId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/transit/routes'),
      api.get('/transit/stops')
    ]).then(([routesRes, stopsRes]) => {
      setRoutes(routesRes.data || []);
      setStops(stopsRes.data || []);
    }).catch(err => {
      console.error('Failed to load routes or stops:', err);
    }).finally(() => {
      setLoading(false);
    });
  }, []);

  const toggleExpand = (id) => {
    setExpandedRouteId(expandedRouteId === id ? null : id);
  };

  const handleRouteSearch = async (e) => {
    e.preventDefault();
    setSearchError('');

    if (!sourceStopId || !destStopId) {
      setSearchError('Please select both boarding and destination stops.');
      return;
    }

    if (sourceStopId === destStopId) {
      setSearchError('Boarding and destination stop cannot be the same.');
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
      setSearchError(err.response?.data?.message || 'Could not find matching routes.');
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setSourceStopId('');
    setDestStopId('');
    setSearchTerm('');
    setSearchResults(null);
    setSearchError('');
  };

  // Filter routes by search term if active
  const filteredRoutes = routes.filter((rt) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      rt.routeCode?.toLowerCase().includes(term) ||
      rt.routeName?.toLowerCase().includes(term) ||
      rt.sourceStop?.stopName?.toLowerCase().includes(term) ||
      rt.destinationStop?.stopName?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-10 px-3 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red-700">Tasgaon Taluka Transit Network</span>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">
            Bus Routes, Stops & Schedules
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Explore 14 official MSRTC bus routes and 22 rural transit halts across Tasgaon Taluka.
          </p>
        </div>

        {/* Route Finder Card */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Search className="h-4 w-4 text-red-600" /> Search Corridors Between Two Halts
            </h2>
            {(sourceStopId || destStopId || searchResults !== null) && (
              <button
                type="button"
                onClick={clearSearch}
                className="text-xs font-semibold text-red-700 hover:text-red-800 flex items-center gap-1"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>

          {searchError && (
            <div className="bg-red-50 border-l-4 border-red-600 p-3 rounded-lg text-xs text-red-700 font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
              <span>{searchError}</span>
            </div>
          )}

          <form onSubmit={handleRouteSearch} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                Boarding Halt
              </label>
              <select
                value={sourceStopId}
                onChange={(e) => setSourceStopId(e.target.value)}
                className="w-full border border-gray-300 rounded-xl p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
              >
                <option value="">-- Choose Boarding Stop --</option>
                {stops.map(st => (
                  <option key={st.id} value={st.id} disabled={destStopId && Number(destStopId) === st.id}>
                    {st.stopName}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                Destination Halt
              </label>
              <select
                value={destStopId}
                onChange={(e) => setDestStopId(e.target.value)}
                className="w-full border border-gray-300 rounded-xl p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
              >
                <option value="">-- Choose Destination Stop --</option>
                {stops.map(st => (
                  <option key={st.id} value={st.id} disabled={sourceStopId && Number(sourceStopId) === st.id}>
                    {st.stopName}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={searching || !sourceStopId || !destStopId || sourceStopId === destStopId}
                className="w-full bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-bold py-2.5 px-3 rounded-xl shadow transition text-xs flex items-center justify-center gap-1.5 h-[42px]"
              >
                {searching ? 'Finding...' : 'Find Route'}
              </button>
            </div>
          </form>

          {/* Quick Search Term Input */}
          <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter routes by name or village (e.g. Savlaj, Manerajuri, Ped)..."
              className="w-full text-xs text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 focus:bg-white focus:outline-none focus:ring-1 focus:ring-red-600"
            />
          </div>
        </div>

        {/* Results Banner when Search was Triggered */}
        {searchResults !== null && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Compass className="h-4 w-4 text-red-600" /> Direct Service Results ({searchResults.length})
              </h2>
              <button onClick={clearSearch} className="text-xs text-red-700 font-semibold underline">
                View All {routes.length} Taluka Routes
              </button>
            </div>

            {searchResults.length === 0 ? (
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs text-amber-900 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">No direct route connects these halts in this direction.</p>
                  <p className="text-[11px] text-amber-700 mt-1">
                    Try checking connecting services through <strong>Tasgaon ST Bus Stand (Depot)</strong> or reverse origin and destination to check the opposite direction.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {searchResults.map((rt) => {
                  const idVal = rt.routeId || rt.id;
                  const isExpanded = expandedRouteId === idVal;

                  return (
                    <div key={idVal} className="bg-white border-2 border-red-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-black text-red-700 text-sm bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-md">
                              {rt.routeNumber || rt.routeCode}
                            </span>
                            <span className="text-[11px] bg-gray-100 text-gray-700 font-semibold px-2 py-0.5 rounded">
                              {rt.segmentDistanceKm || rt.totalDistanceKm} km segment
                            </span>
                            <span className="text-[11px] bg-yellow-100 text-yellow-900 font-bold px-2 py-0.5 rounded flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {rt.estimatedDurationMinutes || rt.approxDurationMinutes} mins
                            </span>
                            {rt.estimatedFare && (
                              <span className="text-[11px] bg-green-100 text-green-900 font-bold px-2 py-0.5 rounded">
                                Standard Fare: ₹{rt.estimatedFare}
                              </span>
                            )}
                          </div>
                          <h3 className="font-bold text-gray-900 text-base mt-1.5">{rt.routeName}</h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleExpand(idVal)}
                          className="self-start sm:self-center text-xs font-bold text-red-700 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition flex items-center gap-1 shrink-0"
                        >
                          {isExpanded ? (
                            <>Hide Halts <ChevronUp className="h-4 w-4" /></>
                          ) : (
                            <>View Halts <ChevronDown className="h-4 w-4" /></>
                          )}
                        </button>
                      </div>

                      {/* Stops Breakdown */}
                      {isExpanded && rt.intermediateStops && (
                        <div className="pt-3 border-t border-gray-100 space-y-1.5">
                          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                            Route Halts from Origin:
                          </p>
                          <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                            {rt.intermediateStops.map((st) => (
                              <div
                                key={st.stopId || st.stopSequence}
                                className={`flex items-center justify-between p-2 rounded-lg text-xs ${
                                  st.isOrigin
                                    ? 'bg-blue-50 text-blue-950 font-bold border border-blue-200'
                                    : st.isDestination
                                    ? 'bg-green-50 text-green-950 font-bold border border-green-200'
                                    : 'bg-gray-50 text-gray-700 border border-gray-100'
                                }`}
                              >
                                <span className="flex items-center gap-2 truncate">
                                  <span className="w-5 h-5 rounded-full bg-white border font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                                    {st.stopSequence}
                                  </span>
                                  <span className="truncate">{st.stopName}</span>
                                  {st.isOrigin && <span className="text-[9px] bg-blue-600 text-white px-1.5 py-0.2 rounded uppercase font-black">Boarding</span>}
                                  {st.isDestination && <span className="text-[9px] bg-green-600 text-white px-1.5 py-0.2 rounded uppercase font-black">Destination</span>}
                                </span>
                                <span className="text-gray-500 font-mono text-[11px] shrink-0 ml-2">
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

        {/* All Taluka Routes List */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
              {searchResults === null ? `All Active Taluka Routes (${filteredRoutes.length})` : 'Other Taluka Routes'}
            </h2>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-700"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:gap-4">
              {filteredRoutes.map((rt) => {
                const isExpanded = expandedRouteId === rt.id;
                return (
                  <div
                    key={rt.id}
                    className="bg-white border border-gray-200 rounded-2xl shadow-xs overflow-hidden transition hover:border-red-300"
                  >
                    <div
                      onClick={() => toggleExpand(rt.id)}
                      className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-gray-50/70 select-none transition"
                    >
                      <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 pr-2">
                        <div className="bg-red-100 text-red-800 p-2 sm:p-2.5 rounded-xl shrink-0 mt-0.5 sm:mt-0">
                          <Compass className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                            <span className="font-mono font-black text-red-700 text-xs sm:text-sm">
                              {rt.routeCode}
                            </span>
                            <span className="text-[10px] sm:text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-semibold">
                              {rt.totalDistanceKm} km
                            </span>
                            <span className="text-[10px] sm:text-xs bg-yellow-100 text-yellow-900 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {rt.approxDurationMinutes} mins
                            </span>
                          </div>
                          <h3 className="font-extrabold text-gray-900 text-sm sm:text-base mt-1 truncate">
                            {rt.routeName}
                          </h3>
                          <p className="text-[11px] sm:text-xs text-gray-500 flex items-center gap-1 mt-0.5 truncate">
                            <span className="truncate">{rt.sourceStop?.stopName}</span>
                            <ArrowRight className="h-3 w-3 text-red-500 shrink-0" />
                            <span className="truncate">{rt.destinationStop?.stopName}</span>
                          </p>
                        </div>
                      </div>

                      <div className="text-gray-400 shrink-0">
                        {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                      </div>
                    </div>

                    {isExpanded && rt.intermediateStops && rt.intermediateStops.length > 0 && (
                      <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-2 bg-gray-50/80 border-t border-gray-100 space-y-2">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                          Halts along this route (Ordered by Sequence)
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {rt.intermediateStops.map((st) => (
                            <div
                              key={st.id}
                              className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-gray-200"
                            >
                              <div className="flex items-center gap-2 truncate pr-2">
                                <span className="w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                                  {st.stopSequence}
                                </span>
                                <span className="font-semibold text-gray-800 truncate">
                                  {st.stop?.stopName}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 text-gray-600 shrink-0 font-mono text-[11px]">
                                <span>{st.distanceFromSourceKm} km</span>
                                <span className="font-bold text-green-700">₹{st.standardFare}</span>
                              </div>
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
      </div>
    </div>
  );
};

export default PublicRoutesPage;
