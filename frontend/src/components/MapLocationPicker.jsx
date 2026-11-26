/**
 * MapLocationPicker.jsx
 *
 * 100% FREE Interactive Location Picker:
 * - Powered entirely by OpenStreetMap (OSM) and Leaflet / React-Leaflet
 * - Zero Google Maps API keys, zero Google Cloud Console, zero paid APIs
 * - Default center: Tasgaon, Sangli District, Maharashtra [17.0345, 74.6012]
 * - Allows clicking anywhere on the map to set coordinates
 * - Draggable marker with live coordinate synchronization
 * - Rate-limited search supporting Tasgaon villages and OSM Nominatim geocoding
 * - Free external preview link to Google Maps (plain URL, no API key required)
 * - Fully responsive for mobile and desktop screens
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin, Search, ExternalLink, RefreshCw, AlertCircle,
  CheckCircle2, Compass, Navigation
} from 'lucide-react';

// ── Leaflet Default Icon Setup for Bundlers ────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Create a prominent red transit bus-stop icon
const busStopIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Tasgaon Taluka central coordinates
const TASGAON_DEFAULT = {
  lat: 17.0345,
  lng: 74.6012,
  name: 'Tasgaon City Center',
};

// ── Leaflet Inner Controller: Click Listener ───────────────────────────────
const MapClickHandler = ({ onSelect }) => {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

// ── Leaflet Inner Controller: Smooth Auto-Pan ──────────────────────────────
const MapFlyTo = ({ position, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (position && position[0] && position[1]) {
      map.flyTo(position, zoom || Math.max(map.getZoom(), 15), {
        duration: 1.2,
      });
    }
  }, [position, zoom, map]);
  return null;
};

// ── Main Free Location Picker Component ────────────────────────────────────
const MapLocationPicker = ({
  lat,
  lng,
  onLocationChange,
  villages = [],
  stopName = ''
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchSuccess, setSearchSuccess] = useState('');
  const lastRequestTimeRef = useRef(0);

  // Parse valid coordinates
  const hasValidPosition = useMemo(() => {
    if (lat === '' || lng === '' || lat === null || lng === null || lat === undefined || lng === undefined) {
      return false;
    }
    const nLat = parseFloat(lat);
    const nLng = parseFloat(lng);
    return !isNaN(nLat) && !isNaN(nLng) && nLat >= -90 && nLat <= 90 && nLng >= -180 && nLng <= 180;
  }, [lat, lng]);

  const currentCoords = useMemo(() => {
    return hasValidPosition
      ? [parseFloat(parseFloat(lat).toFixed(7)), parseFloat(parseFloat(lng).toFixed(7))]
      : null;
  }, [hasValidPosition, lat, lng]);

  // Coordinate change emitter (7 decimals standard GPS precision)
  const emitLocation = useCallback((newLat, newLng) => {
    const cleanLat = parseFloat(Number(newLat).toFixed(7));
    const cleanLng = parseFloat(Number(newLng).toFixed(7));
    onLocationChange(cleanLat, cleanLng);
  }, [onLocationChange]);

  // Handle marker drag
  const handleMarkerDragEnd = useCallback((e) => {
    const marker = e.target;
    if (marker) {
      const { lat: dLat, lng: dLng } = marker.getLatLng();
      emitLocation(dLat, dLng);
      setSearchSuccess(`Marker moved to ${dLat.toFixed(5)}, ${dLng.toFixed(5)}`);
      setSearchError('');
    }
  }, [emitLocation]);

  // Handle map click
  const handleMapClick = useCallback((cLat, cLng) => {
    emitLocation(cLat, cLng);
    setSearchSuccess(`Location selected at ${cLat.toFixed(5)}, ${cLng.toFixed(5)}`);
    setSearchError('');
  }, [emitLocation]);

  // Search logic: Local villages match + OpenStreetMap Nominatim geocoding
  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    setSearching(true);
    setSearchError('');
    setSearchSuccess('');

    // 1. Instant local match in known Tasgaon villages list (0 network latency, 0 rate limit)
    const localMatch = villages.find(v =>
      v.villageName?.toLowerCase().includes(query.toLowerCase())
    );
    if (localMatch && localMatch.latitude && localMatch.longitude) {
      const matchLat = parseFloat(localMatch.latitude);
      const matchLng = parseFloat(localMatch.longitude);
      emitLocation(matchLat, matchLng);
      setSearchSuccess(`Located village: ${localMatch.villageName} (${matchLat}, ${matchLng})`);
      setSearching(false);
      return;
    }

    // 2. OpenStreetMap Nominatim geocoding with strict rate limit protection
    // Nominatim usage policy requires <= 1 req/sec and descriptive user-agent
    const now = Date.now();
    const timeSinceLast = now - lastRequestTimeRef.current;
    if (timeSinceLast < 1100) {
      await new Promise(r => setTimeout(r, 1100 - timeSinceLast));
    }
    lastRequestTimeRef.current = Date.now();

    try {
      // Prioritize Tasgaon Taluka, Sangli, Maharashtra
      const fullQuery = query.toLowerCase().includes('tasgaon')
        ? query
        : `${query}, Tasgaon, Sangli, Maharashtra, India`;

      const endpoint = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(fullQuery)}&format=json&addressdetails=1&limit=1`;

      const response = await fetch(endpoint, {
        headers: {
          'Accept': 'application/json',
          'Accept-Language': 'en',
        }
      });

      if (!response.ok) {
        throw new Error(`Geocoding server responded with status: ${response.status}`);
      }

      const results = await response.json();

      if (results && results.length > 0) {
        const found = results[0];
        const fLat = parseFloat(found.lat);
        const fLng = parseFloat(found.lon);
        emitLocation(fLat, fLng);
        setSearchSuccess(`Found: ${found.display_name.split(',')[0]} (${fLat.toFixed(5)}, ${fLng.toFixed(5)})`);
      } else {
        setSearchError(`No exact match for "${query}" in Tasgaon. You can click directly on the map or drag the marker.`);
      }
    } catch (err) {
      console.warn('OSM Geocoding warning:', err);
      setSearchError('Search service temporarily busy. Please click on the map to set the exact halt location.');
    } finally {
      setSearching(false);
    }
  };

  // Quick village selection helper
  const handleQuickLocate = (v) => {
    if (v.latitude && v.longitude) {
      emitLocation(parseFloat(v.latitude), parseFloat(v.longitude));
      setSearchSuccess(`Centered on ${v.villageName}`);
      setSearchError('');
    }
  };

  // Reset to Tasgaon Center
  const handleResetToTasgaon = () => {
    emitLocation(TASGAON_DEFAULT.lat, TASGAON_DEFAULT.lng);
    setSearchSuccess('Reset to Tasgaon Taluka Center');
    setSearchError('');
  };

  // Free Google Maps external preview URL (no API key needed)
  const freeGoogleMapsUrl = currentCoords
    ? `https://www.google.com/maps?q=${currentCoords[0]},${currentCoords[1]}`
    : `https://www.google.com/maps?q=${TASGAON_DEFAULT.lat},${TASGAON_DEFAULT.lng}`;

  return (
    <div className="space-y-2.5">
      {/* ── Search Bar & Village Quick-Locate ──────────────────────────── */}
      <div className="space-y-1.5">
        <form onSubmit={handleSearch} className="flex gap-1.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Tasgaon village, bus stand or landmark..."
              className="w-full border border-gray-300 rounded-lg pl-8 pr-2.5 py-1.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
            />
            <Search className="h-3.5 w-3.5 text-gray-400 absolute left-2.5 top-2.5" />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="bg-red-700 hover:bg-red-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg transition disabled:opacity-60 flex items-center gap-1 flex-shrink-0 shadow-sm"
          >
            {searching ? (
              <>
                <RefreshCw className="h-3 w-3 animate-spin" /> Searching…
              </>
            ) : (
              'Locate'
            )}
          </button>
        </form>

        {/* Quick village shortcuts */}
        {villages && villages.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap text-[10px] text-gray-600">
            <span className="font-semibold text-gray-500">Quick Jump:</span>
            {villages.slice(0, 5).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => handleQuickLocate(v)}
                className="bg-gray-100 hover:bg-red-50 hover:text-red-700 text-gray-700 px-2 py-0.5 rounded border border-gray-200 transition"
              >
                {v.villageName}
              </button>
            ))}
            <button
              type="button"
              onClick={handleResetToTasgaon}
              className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-0.5 rounded border border-gray-200 transition inline-flex items-center gap-0.5"
              title="Reset map to central Tasgaon"
            >
              <Compass className="h-2.5 w-2.5" /> Center
            </button>
          </div>
        )}

        {/* Search Feedback Messages */}
        {searchError && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-[11px] p-2 rounded-lg flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" />
            <span>{searchError}</span>
          </div>
        )}
        {searchSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] px-2 py-1 rounded-lg flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
            <span>{searchSuccess}</span>
          </div>
        )}
      </div>

      {/* ── Interactive Leaflet Map Container ─────────────────────────── */}
      <div className="relative rounded-xl overflow-hidden border border-gray-300 shadow-sm bg-gray-100 z-0">
        <div style={{ height: '280px', width: '100%' }}>
          <MapContainer
            center={currentCoords || [TASGAON_DEFAULT.lat, TASGAON_DEFAULT.lng]}
            zoom={currentCoords ? 15 : 12}
            scrollWheelZoom={true}
            style={{ height: '100%', width: '100%' }}
          >
            {/* 100% Free OpenStreetMap Map Tiles */}
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
              maxZoom={19}
            />

            {/* Click on map listener */}
            <MapClickHandler onSelect={handleMapClick} />

            {/* Auto-pan when coordinates update */}
            {currentCoords && (
              <MapFlyTo position={currentCoords} zoom={16} />
            )}

            {/* Draggable Bus Stop Marker */}
            {currentCoords && (
              <Marker
                position={currentCoords}
                icon={busStopIcon}
                draggable={true}
                eventHandlers={{
                  dragend: handleMarkerDragEnd,
                }}
              >
                <Popup>
                  <div className="text-xs p-1">
                    <p className="font-bold text-gray-900">{stopName || 'Selected Bus Stop'}</p>
                    <p className="text-[11px] text-gray-600 font-mono mt-0.5">
                      Lat: {currentCoords[0]}<br />
                      Lng: {currentCoords[1]}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-1 italic">
                      Drag marker or click anywhere to adjust
                    </p>
                  </div>
                </Popup>
              </Marker>
            )}
          </MapContainer>
        </div>

        {/* Floating guidance badge */}
        <div className="absolute bottom-2 left-2 right-2 bg-white/95 backdrop-blur-sm border border-gray-200 rounded-lg px-2.5 py-1 text-[10px] text-gray-700 shadow-sm flex items-center justify-between z-[400]">
          <span className="flex items-center gap-1 font-medium">
            <Navigation className="h-3 w-3 text-red-600" />
            Click map or drag the red marker to set halt coordinates.
          </span>
          <span className="text-gray-400 text-[9px] hidden sm:inline">
            Free OpenStreetMap
          </span>
        </div>
      </div>

      {/* ── Active Selection Bar & External Google Maps Preview Link ──── */}
      <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-red-600 flex-shrink-0" />
          <div>
            <span className="text-[10px] uppercase font-bold text-gray-500 block leading-tight">Selected Coordinates</span>
            <span className="font-mono text-[11px] font-semibold text-gray-900">
              {currentCoords ? `${currentCoords[0]}, ${currentCoords[1]}` : 'Click map or enter manually'}
            </span>
          </div>
        </div>

        {/* Free External Google Maps preview (opens public map tab, NO API key needed) */}
        {currentCoords && (
          <a
            href={freeGoogleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Preview location on Google Maps in a new tab (100% Free)"
            className="inline-flex items-center gap-1 bg-white hover:bg-gray-100 text-blue-700 font-semibold text-[11px] px-2.5 py-1 rounded-md border border-gray-300 transition shadow-xs flex-shrink-0"
          >
            <ExternalLink className="h-3 w-3 text-blue-600" />
            <span>Google Maps Preview</span>
          </a>
        )}
      </div>
    </div>
  );
};

export default MapLocationPicker;
