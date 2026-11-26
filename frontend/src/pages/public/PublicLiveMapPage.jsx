import React, { useState, useEffect } from 'react';
import TasgaonLiveMap from '../../components/maps/TasgaonLiveMap';
import api from '../../services/api';
import { Filter, Bus, Navigation } from 'lucide-react';

const PublicLiveMapPage = () => {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');

  useEffect(() => {
    api.get('/transit/routes')
      .then(res => setRoutes(res.data || []))
      .catch(err => console.error(err));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="bg-white border-b border-gray-200 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Bus className="h-5 w-5 text-red-700" />
              Tasgaon Taluka Live Bus Tracking
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Real-time GPS telemetry from active buses across Tasgaon road network
            </p>
          </div>

          {/* Route Filter Dropdown */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="text-xs border border-gray-300 rounded-lg py-1.5 px-2.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-600"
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

      <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        <TasgaonLiveMap selectedRouteId={selectedRouteId || null} height="75vh" />
      </div>
    </div>
  );
};

export default PublicLiveMapPage;
