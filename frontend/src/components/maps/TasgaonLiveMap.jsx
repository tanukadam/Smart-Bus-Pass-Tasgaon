import React, { useEffect, useState, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import api from '../../services/api';
import {
  Bus,
  RefreshCw,
  Navigation,
  MapPin,
  Compass,
  Radio,
  Wifi,
  WifiOff,
  User,
  Clock,
  LocateFixed,
  Maximize2,
  X
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Dynamic SVG Custom Leaflet DivIcons
// ─────────────────────────────────────────────────────────────────────────────

// Live moving bus marker with pulsing radar ring and heading arrow
const createBusIcon = (bus) => {
  const isLive = bus.isLive || bus.trackingStatus === 'LIVE';
  const isStale = bus.trackingStatus === 'GPS_STALE';
  const heading = bus.heading != null ? Number(bus.heading) : 0;

  const bgGradient = isLive
    ? 'linear-gradient(135deg, #b91c1c 0%, #991b1b 100%)'
    : isStale
    ? 'linear-gradient(135deg, #d97706 0%, #b45309 100%)'
    : 'linear-gradient(135deg, #64748b 0%, #475569 100%)';

  const pulseRing = isLive
    ? `<span style="position:absolute; inset:-6px; border-radius:50%; border:2px solid #22c55e; animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite; opacity:0.75;"></span>`
    : '';

  const badgeText = isLive ? 'LIVE' : isStale ? 'STALE' : 'OFFLINE';
  const badgeBg = isLive ? '#22c55e' : isStale ? '#f59e0b' : '#64748b';

  const html = `
    <div style="position:relative; width:44px; height:44px; display:flex; align-items:center; justify-content:center;">
      ${pulseRing}
      <div style="background:${bgGradient}; color:white; border-radius:50%; width:38px; height:38px; display:flex; align-items:center; justify-content:center; box-shadow:0 3px 8px rgba(0,0,0,0.4); border:2.5px solid white; transform: rotate(${heading}deg); transition: transform 0.5s ease;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4C2.9 6 1.9 6.8 1.6 7.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2.3 1.1.8 2.8.8 2.8h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>
        </svg>
      </div>
      <span style="position:absolute; bottom:-6px; background:${badgeBg}; color:white; font-size:8px; font-weight:900; font-family:monospace; padding:1px 4px; border-radius:999px; border:1px solid white; box-shadow:0 1px 3px rgba(0,0,0,0.2);">
        ${badgeText}
      </span>
    </div>
  `;

  return L.divIcon({
    className: 'custom-bus-pin',
    html,
    iconSize: [44, 44],
    iconAnchor: [22, 22]
  });
};

// Verified Bus Stop Icon
const stopIcon = L.divIcon({
  className: 'custom-stop-pin',
  html: `<div style="background:#1d4ed8; color:white; border-radius:50%; width:20px; height:20px; display:flex; align-items:center; justify-content:center; border:2px solid white; box-shadow:0 2px 5px rgba(0,0,0,0.3);">
          <div style="background:white; border-radius:50%; width:6px; height:6px;"></div>
         </div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10]
});

// Major Hub Stop Icon
const majorHubIcon = L.divIcon({
  className: 'custom-hub-pin',
  html: `<div style="background:#b91c1c; color:white; border-radius:50%; width:24px; height:24px; display:flex; align-items:center; justify-content:center; border:2px solid white; box-shadow:0 2px 6px rgba(185,28,28,0.5);">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
         </div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

// Passenger Location Icon (Blue GPS pulse)
const passengerIcon = L.divIcon({
  className: 'custom-passenger-pin',
  html: `<div style="position:relative; width:30px; height:30px; display:flex; align-items:center; justify-content:center;">
          <span style="position:absolute; inset:0; border-radius:50%; border:2px solid #2563eb; animation:ping 1.2s cubic-bezier(0,0,0.2,1) infinite; opacity:0.75;"></span>
          <div style="background:#2563eb; color:white; border-radius:50%; width:18px; height:18px; border:2.5px solid white; box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>
         </div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15]
});

// Map controller to adjust view dynamically
const MapController = ({ center, zoom, bounds }) => {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    } else if (center) {
      map.setView(center, zoom || 12);
    }
  }, [center, zoom, bounds, map]);
  return null;
};

const TasgaonLiveMap = ({ selectedRouteId = null, height = "600px", onBusSelect = null }) => {
  const [buses, setBuses] = useState([]);
  const [stops, setStops] = useState([]);
  const [routePolyline, setRoutePolyline] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(new Date());

  // Default center: Tasgaon Taluka Bus Stand (Sangli District)
  const defaultCenter = [17.0345, 74.6033];
  const stompClientRef = useRef(null);

  // ─────────────────────────────────────────────────────────────────────────
  // REST API Initial Fetch
  // ─────────────────────────────────────────────────────────────────────────
  const fetchMapData = useCallback(async () => {
    try {
      setLoading(true);
      const busUrl = selectedRouteId
        ? `/tracking/route/${selectedRouteId}`
        : '/tracking/buses';

      const [busRes, stopRes] = await Promise.allSettled([
        api.get(busUrl),
        api.get('/transit/stops')
      ]);

      if (busRes.status === 'fulfilled' && Array.isArray(busRes.value.data)) {
        setBuses(busRes.value.data);
      }

      if (stopRes.status === 'fulfilled' && Array.isArray(stopRes.value.data)) {
        setStops(stopRes.value.data);
      }

      setLastRefreshed(new Date());
    } catch (err) {
      console.error('Failed to fetch map data:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedRouteId]);

  // Fetch route stops for polyline connection
  const fetchRoutePolyline = useCallback(async (routeId) => {
    if (!routeId) {
      setRoutePolyline([]);
      return;
    }
    try {
      const res = await api.get(`/transit/routes/${routeId}/stops`);
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        const sorted = [...res.data].sort((a, b) => (a.stopSequence || 0) - (b.stopSequence || 0));
        const coords = sorted
          .map((item) => {
            const stop = item.stop || item;
            if (stop?.latitude && stop?.longitude) {
              return [Number(stop.latitude), Number(stop.longitude)];
            }
            return null;
          })
          .filter(Boolean);
        setRoutePolyline(coords);
      } else {
        setRoutePolyline([]);
      }
    } catch (err) {
      console.error('Failed to load route polyline', err);
      setRoutePolyline([]);
    }
  }, []);

  useEffect(() => {
    fetchMapData();
    if (selectedRouteId) {
      fetchRoutePolyline(selectedRouteId);
    } else {
      setRoutePolyline([]);
    }
  }, [selectedRouteId, fetchMapData, fetchRoutePolyline]);

  // Periodic REST poll fallback every 8 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMapData();
    }, 8000);
    return () => clearInterval(interval);
  }, [fetchMapData]);

  // ─────────────────────────────────────────────────────────────────────────
  // Spring Boot WebSocket STOMP Connection for Instant GPS Updates
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    let client = null;
    let isMounted = true;

    try {
      client = new Client({
        webSocketFactory: () => new SockJS('/ws-bus-tracker'),
        reconnectDelay: 6000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        debug: () => {},
        onConnect: () => {
          if (!isMounted) return;
          setWsConnected(true);

          client.subscribe('/topic/tasgaon-buses', (message) => {
            if (!isMounted) return;
            try {
              const telemetry = JSON.parse(message.body);
              handleLiveTelemetry(telemetry);
            } catch (err) {
              console.error('Error parsing live GPS packet:', err);
            }
          });
        },
        onDisconnect: () => {
          if (!isMounted) return;
          setWsConnected(false);
        },
        onStompError: (frame) => {
          console.warn('STOMP broker reported error: ' + (frame?.headers?.message || 'unknown'));
          if (!isMounted) return;
          setWsConnected(false);
        },
        onWebSocketClose: () => {
          if (!isMounted) return;
          setWsConnected(false);
        }
      });

      client.activate();
      stompClientRef.current = client;
    } catch (err) {
      console.warn('WebSocket Client initialization warning (REST polling active):', err);
      setWsConnected(false);
    }

    return () => {
      isMounted = false;
      if (stompClientRef.current) {
        try {
          stompClientRef.current.deactivate();
        } catch (e) {}
      }
    };
  }, []);

  // Merge incoming live WebSocket packet into state
  const handleLiveTelemetry = (packet) => {
    if (!packet || !packet.busId) return;

    setBuses((prevBuses) => {
      const idx = prevBuses.findIndex((b) => b.busId === packet.busId);
      if (idx !== -1) {
        const updated = [...prevBuses];
        updated[idx] = { ...updated[idx], ...packet, isLive: true, trackingStatus: 'LIVE' };
        return updated;
      } else {
        // If route filter matches or no route selected, append bus
        if (!selectedRouteId || String(packet.routeId) === String(selectedRouteId)) {
          return [...prevBuses, { ...packet, isLive: true, trackingStatus: 'LIVE' }];
        }
        return prevBuses;
      }
    });

    // If currently selected bus received update, sync selected card
    setSelectedBus((prev) => {
      if (prev && prev.busId === packet.busId) {
        return { ...prev, ...packet, isLive: true, trackingStatus: 'LIVE' };
      }
      return prev;
    });
  };

  // ─────────────────────────────────────────────────────────────────────────
  // User Geolocation (Locate Me)
  // ─────────────────────────────────────────────────────────────────────────
  const handleLocateMe = () => {
    if (!('geolocation' in navigator)) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy)
        });
      },
      (err) => {
        alert('Could not acquire your current location: ' + err.message);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSelectBus = (bus) => {
    setSelectedBus(bus);
    if (onBusSelect) onBusSelect(bus);
    if (bus.routeId) {
      fetchRoutePolyline(bus.routeId);
    }
  };

  const liveBusesCount = buses.filter((b) => b.isLive || b.trackingStatus === 'LIVE').length;
  const staleBusesCount = buses.filter((b) => b.trackingStatus === 'GPS_STALE').length;

  return (
    <div className="relative rounded-2xl overflow-hidden border-2 border-gray-200 shadow-md bg-gray-50 flex flex-col" style={{ height }}>
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* Floating Status & Telemetry Header Bar                             */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="absolute top-3 left-3 right-3 z-[1000] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Left: Transit Telemetry Pill */}
        <div className="bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-lg border border-gray-200 flex items-center gap-2.5 text-xs pointer-events-auto">
          <div className="flex items-center gap-1.5 font-black text-red-700">
            <Radio className="h-4 w-4 animate-pulse text-red-600" />
            <span>Tasgaon Live Transit</span>
          </div>

          <span className="text-gray-300">|</span>

          {/* WebSocket Status Indicator */}
          <div className="flex items-center gap-1" title={wsConnected ? 'WebSocket Live Stream Active' : 'WebSocket Disconnected (Polling Active)'}>
            {wsConnected ? (
              <span className="flex items-center gap-1 text-[11px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-ping"></span>
                Real-Time WS
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                <WifiOff className="h-3 w-3" /> REST Polling
              </span>
            )}
          </div>

          <span className="text-gray-300">|</span>

          {/* Live vs Stale counts */}
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-gray-700">
              Live: <strong className="text-green-700 font-mono font-black">{liveBusesCount}</strong>
            </span>
            {staleBusesCount > 0 && (
              <span className="font-semibold text-gray-500 text-[11px]">
                Stale: <strong className="text-amber-600 font-mono">{staleBusesCount}</strong>
              </span>
            )}
          </div>

          <button
            onClick={fetchMapData}
            disabled={loading}
            className="ml-1 p-1 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-red-700 transition"
            title="Refresh map telemetry"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-red-600' : ''}`} />
          </button>
        </div>

        {/* Right: Quick Map Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={handleLocateMe}
            className="bg-white hover:bg-gray-50 text-gray-800 text-xs font-bold px-3 py-2 rounded-xl shadow-lg border border-gray-200 transition flex items-center gap-1.5"
            title="Locate my position on map"
          >
            <LocateFixed className="h-4 w-4 text-blue-600" />
            <span className="hidden sm:inline">My Location</span>
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* Leaflet OpenStreetMap Container                                    */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <MapContainer
        center={defaultCenter}
        zoom={12}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
      >
        <MapController center={defaultCenter} zoom={12} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors • Tasgaon Transit'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Route Connecting Polyline */}
        {routePolyline.length > 1 && (
          <Polyline
            positions={routePolyline}
            pathOptions={{
              color: '#b91c1c',
              weight: 4,
              opacity: 0.8,
              dashArray: '8, 8'
            }}
          />
        )}

        {/* Verified Bus Stops */}
        {stops.map((stop) => {
          if (!stop.latitude || !stop.longitude) return null;
          const pos = [Number(stop.latitude), Number(stop.longitude)];
          const isMajor = stop.isMajorHub;

          return (
            <Marker
              key={`stop-${stop.id}`}
              position={pos}
              icon={isMajor ? majorHubIcon : stopIcon}
            >
              <Popup>
                <div className="p-1 text-xs">
                  <div className="flex items-center gap-1 font-extrabold text-blue-900 text-sm">
                    <MapPin className="h-3.5 w-3.5 text-blue-700" />
                    <span>{stop.stopName}</span>
                  </div>
                  <p className="text-gray-600 mt-1">Village: <strong>{stop.village?.villageName || 'Tasgaon'}</strong></p>
                  {stop.landmark && <p className="text-gray-500 text-[11px]">Landmark: {stop.landmark}</p>}
                  {isMajor && (
                    <span className="inline-block mt-1 bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      Major Transit Hub
                    </span>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Passenger Location Marker with Accuracy Halo */}
        {userLocation && (
          <>
            <Circle
              center={[userLocation.lat, userLocation.lng]}
              radius={userLocation.accuracy}
              pathOptions={{ color: '#2563eb', fillColor: '#3b82f6', fillOpacity: 0.15 }}
            />
            <Marker
              position={[userLocation.lat, userLocation.lng]}
              icon={passengerIcon}
            >
              <Popup>
                <div className="p-1 text-xs">
                  <p className="font-bold text-blue-700">You Are Here</p>
                  <p className="text-[10px] text-gray-500">Accuracy: ±{userLocation.accuracy}m</p>
                </div>
              </Popup>
            </Marker>
          </>
        )}

        {/* Live Buses Markers */}
        {buses.map((bus) => {
          if (!bus.latitude || !bus.longitude) return null;
          const pos = [Number(bus.latitude), Number(bus.longitude)];
          const isLive = bus.isLive || bus.trackingStatus === 'LIVE';

          return (
            <Marker
              key={`bus-${bus.busId}`}
              position={pos}
              icon={createBusIcon(bus)}
              eventHandlers={{
                click: () => handleSelectBus(bus)
              }}
            >
              <Popup>
                <div className="p-1 text-xs min-w-[200px] space-y-1.5">
                  <div className="flex items-center justify-between border-b pb-1">
                    <span className="font-black text-red-700 font-mono text-sm">{bus.busNumber}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isLive ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {bus.trackingStatus || 'ACTIVE'}
                    </span>
                  </div>

                  <p className="font-bold text-gray-900">{bus.routeName || 'Assigned Route'}</p>
                  <p className="text-[11px] text-gray-500 font-mono">{bus.routeCode || 'SVL-TSG-01'}</p>

                  <div className="grid grid-cols-2 gap-1 text-[11px] bg-gray-50 p-1.5 rounded border border-gray-100 mt-1">
                    <div>
                      <span className="text-gray-400 block text-[9px] uppercase">Speed</span>
                      <strong className="text-gray-800">{bus.speedKmph || 0} km/h</strong>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[9px] uppercase">Accuracy</span>
                      <strong className="text-gray-800">±{bus.accuracy || 5}m</strong>
                    </div>
                  </div>

                  {bus.conductorName && (
                    <p className="text-[11px] text-gray-600">
                      Conductor: <strong>{bus.conductorName}</strong>
                    </p>
                  )}

                  <p className="text-[10px] text-gray-400 border-t pt-1">
                    Updated: {bus.updatedAt ? new Date(bus.updatedAt).toLocaleTimeString() : 'Just now'}
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* Selected Bus Floating Detail Card                                 */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {selectedBus && (
        <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-[1000] max-w-sm bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-2xl border-2 border-red-200 space-y-3 animate-in fade-in slide-in-from-bottom-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-red-700 text-white flex items-center justify-center shadow-xs">
                <Bus className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-mono uppercase font-bold">Bus Registration</p>
                <h4 className="text-base font-black text-gray-900 font-mono">{selectedBus.busNumber}</h4>
              </div>
            </div>

            <button
              onClick={() => setSelectedBus(null)}
              className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition"
              title="Close card"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="text-xs space-y-1">
            <p className="font-extrabold text-gray-800">{selectedBus.routeName || 'Tasgaon Taluka Route'}</p>
            <p className="text-[11px] text-red-700 font-mono font-bold">{selectedBus.routeCode} • {selectedBus.busType}</p>
          </div>

          <div className="grid grid-cols-3 gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-100 text-xs">
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-semibold">Speed</span>
              <p className="font-mono font-black text-green-700">{selectedBus.speedKmph || 0} km/h</p>
            </div>
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-semibold">GPS Accuracy</span>
              <p className="font-mono font-bold text-gray-700">±{selectedBus.accuracy || 5}m</p>
            </div>
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-semibold">Status</span>
              <span className={`inline-block text-[10px] font-black px-1.5 py-0.5 rounded ${
                selectedBus.isLive || selectedBus.trackingStatus === 'LIVE'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {selectedBus.trackingStatus || 'ACTIVE'}
              </span>
            </div>
          </div>

          {selectedBus.conductorName && (
            <div className="text-xs text-gray-600 flex items-center justify-between border-t pt-2">
              <span className="flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-gray-400" />
                Conductor: <strong>{selectedBus.conductorName}</strong>
              </span>
              {selectedBus.conductorPhone && (
                <span className="text-[11px] font-mono text-gray-500">{selectedBus.conductorPhone}</span>
              )}
            </div>
          )}

          <div className="text-[10px] text-gray-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {selectedBus.updatedAt ? `Updated ${new Date(selectedBus.updatedAt).toLocaleTimeString()}` : 'Live'}
            </span>
            <span className="text-green-700 font-bold">Encrypted Telemetry</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TasgaonLiveMap;
