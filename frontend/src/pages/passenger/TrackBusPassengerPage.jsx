import React, { useState, useEffect } from 'react';
import TasgaonLiveMap from '../../components/maps/TasgaonLiveMap';
import api from '../../services/api';
import { Bus, Filter, Radio, Compass, ShieldCheck } from 'lucide-react';

const TrackBusPassengerPage = () => {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [selectedBusInfo, setSelectedBusInfo] = useState(null);

  useEffect(() => {
    api.get('/transit/routes')
      .then(res => {
        const list = res.data || [];
        setRoutes(list);
        // If SVL-TSG-01 exists, make it readily accessible
        const svlRoute = list.find(r => r.routeCode === 'SVL-TSG-01' || r.routeCode?.includes('SVL'));
        if (svlRoute && !selectedRouteId) {
          // Keep as all routes default or let user filter
        }
      })
      .catch(err => console.error('Failed to load transit routes:', err));
  }, []);

  return (
    <div className="space-y-4">
      {/* Header and Route Selector */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-red-600 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-red-700">Passenger Live Telemetry</span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 mt-1">Track My Bus in Tasgaon</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Real-time GPS tracking of active MSRTC buses along verified Tasgaon Taluka village stops.
          </p>
        </div>

        {/* Filter Dropdown */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-300 rounded-xl px-3 py-1.5 text-xs shadow-xs">
            <Filter className="h-4 w-4 text-gray-500" />
            <label htmlFor="route-filter" className="font-bold text-gray-700">Route:</label>
            <select
              id="route-filter"
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-gray-900 focus:outline-none"
            >
              <option value="">All Tasgaon Routes</option>
              {routes.map(r => (
                <option key={r.id} value={r.id}>
                  {r.routeCode}: {r.routeName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Live Map Component */}
      <TasgaonLiveMap
        selectedRouteId={selectedRouteId || null}
        height="72vh"
        onBusSelect={setSelectedBusInfo}
      />
    </div>
  );
};

export default TrackBusPassengerPage;
