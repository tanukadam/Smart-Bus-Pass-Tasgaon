import React, { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../../services/api';
import {
  Compass, MapPin, Plus, CheckCircle2, Clock, AlertCircle,
  Trash2, Edit3, ExternalLink, ChevronDown, ChevronUp, Eye,
  RefreshCw, Search, ArrowRight, Route as RouteIcon, Building,
  Layers, ShieldAlert, Sparkles, MoveUp, MoveDown, Check, X
} from 'lucide-react';
import MapLocationPicker from '../../components/MapLocationPicker';

// ── Status Badges ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  VERIFIED:             { label: 'Verified',             color: 'bg-emerald-100 text-emerald-800 border-emerald-200',  icon: CheckCircle2 },
  PENDING_VERIFICATION: { label: 'Pending Verification', color: 'bg-amber-100 text-amber-800 border-amber-200',      icon: Clock },
  REJECTED:             { label: 'Rejected',             color: 'bg-rose-100 text-rose-700 border-rose-200',           icon: AlertCircle },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING_VERIFICATION;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.color}`}>
      <Icon className="h-3 w-3" /> {cfg.label}
    </span>
  );
};

// Coordinate validator
const validateCoords = (lat, lng) => {
  const la = parseFloat(lat);
  const lo = parseFloat(lng);
  if (isNaN(la) || isNaN(lo)) return 'Latitude and Longitude must be valid decimal numbers.';
  if (la < -90 || la > 90)   return 'Latitude must be between -90 and 90.';
  if (lo < -180 || lo > 180) return 'Longitude must be between -180 and 180.';
  if (la === 0 && lo === 0)  return 'Coordinates (0, 0) are invalid. Please select a spot in Tasgaon Taluka.';
  return null;
};

const mapsUrl = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

// ── Main Component ───────────────────────────────────────────────────────────
const AdminRoutesPage = () => {
  // Navigation tabs: 'overview', 'stops', 'routes', 'add-stop', 'villages'
  const [activeTab, setActiveTab] = useState('overview');

  // Server Data
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [villages, setVillages] = useState([]);
  const [stats, setStats] = useState({
    activeRoutesCount: 0,
    totalStopsCount: 0,
    verifiedStopsCount: 0,
    pendingStopsCount: 0,
    rejectedStopsCount: 0,
    totalVillagesCount: 0
  });
  const [loading, setLoading] = useState(true);

  // Notifications
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4500);
  };

  // ── Filters & Search ────────────────────────────────────────────────────────
  const [stopSearch, setStopSearch] = useState('');
  const [stopFilterStatus, setStopFilterStatus] = useState('ALL');
  const [stopFilterVillage, setStopFilterVillage] = useState('ALL');
  const [routeSearch, setRouteSearch] = useState('');
  const [expandedRouteId, setExpandedRouteId] = useState(null);
  const [routeStopsMap, setRouteStopsMap] = useState({});

  // ── Modals State ────────────────────────────────────────────────────────────
  // 1. Add / Edit Stop Modal & Form
  const [newStopName, setNewStopName] = useState('');
  const [newStopVillageId, setNewStopVillageId] = useState('');
  const [newStopLat, setNewStopLat] = useState('17.0345');
  const [newStopLng, setNewStopLng] = useState('74.6012');
  const [newStopLandmark, setNewStopLandmark] = useState('');
  const [newStopIsMajorHub, setNewStopIsMajorHub] = useState(false);
  const [submittingStop, setSubmittingStop] = useState(false);

  // Edit Bus Stop Modal
  const [editingStop, setEditingStop] = useState(null);
  const [editStopName, setEditStopName] = useState('');
  const [editStopVillageId, setEditStopVillageId] = useState('');
  const [editStopLat, setEditStopLat] = useState('');
  const [editStopLng, setEditStopLng] = useState('');
  const [editStopLandmark, setEditStopLandmark] = useState('');
  const [editStopIsMajorHub, setEditStopIsMajorHub] = useState(false);
  const [savingEditStop, setSavingEditStop] = useState(false);

  // 2. Review / Verification Modal
  const [reviewingStop, setReviewingStop] = useState(null);
  const [reviewDecision, setReviewDecision] = useState('VERIFIED');
  const [reviewNote, setReviewNote] = useState('');
  const [reviewCorrectLat, setReviewCorrectLat] = useState('');
  const [reviewCorrectLng, setReviewCorrectLng] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // 3. Stop Routes Popover Modal
  const [viewingRoutesForStop, setViewingRoutesForStop] = useState(null);
  const [stopConnectedRoutes, setStopConnectedRoutes] = useState([]);
  const [loadingStopRoutes, setLoadingStopRoutes] = useState(false);

  // 4. Route Create / Edit Modal
  const [routeModalOpen, setRouteModalOpen] = useState(false);
  const [editingRouteId, setEditingRouteId] = useState(null);
  const [routeFormCode, setRouteFormCode] = useState('');
  const [routeFormName, setRouteFormName] = useState('');
  const [routeFormSourceId, setRouteFormSourceId] = useState('');
  const [routeFormDestId, setRouteFormDestId] = useState('');
  const [routeFormDistance, setRouteFormDistance] = useState('');
  const [routeFormDuration, setRouteFormDuration] = useState('');
  const [routeFormIsActive, setRouteFormIsActive] = useState(true);
  const [routeSequenceStops, setRouteSequenceStops] = useState([]); // [{ stopId, stopName, sequence, distanceFromSourceKm, standardFare }]
  const [selectedIntermediateStopId, setSelectedIntermediateStopId] = useState('');
  const [calculatingDist, setCalculatingDist] = useState(false);
  const [savingRoute, setSavingRoute] = useState(false);

  // 5. Village Directory States
  const [villageModalOpen, setVillageModalOpen] = useState(false);
  const [villageName, setVillageName] = useState('');
  const [villagePincode, setVillagePincode] = useState('');
  const [villageLat, setVillageLat] = useState('17.0345');
  const [villageLng, setVillageLng] = useState('74.6012');
  const [savingVillage, setSavingVillage] = useState(false);

  // Village search & edit states
  const [villageSearch, setVillageSearch] = useState('');
  const [editingVillage, setEditingVillage] = useState(null);
  const [editVillageName, setEditVillageName] = useState('');
  const [editVillagePincode, setEditVillagePincode] = useState('');
  const [editVillageLat, setEditVillageLat] = useState('17.0345');
  const [editVillageLng, setEditVillageLng] = useState('74.6012');
  const [savingEditVillage, setSavingEditVillage] = useState(false);

  // ── Data Loading ────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [routesRes, stopsRes, villagesRes, statsRes] = await Promise.all([
        api.get('/transit/routes'),
        api.get('/transit/stops'),
        api.get('/transit/villages'),
        api.get('/admin/transit/topology-stats')
      ]);

      setRoutes(routesRes.data || []);
      setStops(stopsRes.data || []);
      setVillages(villagesRes.data || []);
      if (statsRes.data) {
        setStats(statsRes.data);
      }
    } catch (err) {
      console.error('Failed to load transit data:', err);
      showToast('Error loading transit data from server.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Expand Route details
  const handleToggleRouteExpand = async (routeId) => {
    if (expandedRouteId === routeId) {
      setExpandedRouteId(null);
      return;
    }
    setExpandedRouteId(routeId);
    if (!routeStopsMap[routeId]) {
      try {
        const res = await api.get(`/transit/routes/${routeId}/stops`);
        setRouteStopsMap(prev => ({ ...prev, [routeId]: res.data || [] }));
      } catch (err) {
        console.error('Failed to load route stops:', err);
      }
    }
  };

  // ── Bus Stop Operations ─────────────────────────────────────────────────────
  const handleCreateStop = async (e) => {
    e.preventDefault();
    const coordErr = validateCoords(newStopLat, newStopLng);
    if (coordErr) {
      showToast(coordErr, 'error');
      return;
    }

    setSubmittingStop(true);
    try {
      await api.post('/admin/stops', {
        stopName: newStopName.trim(),
        villageId: Number(newStopVillageId),
        latitude: parseFloat(parseFloat(newStopLat).toFixed(7)),
        longitude: parseFloat(parseFloat(newStopLng).toFixed(7)),
        landmark: newStopLandmark.trim() || null,
        isMajorHub: newStopIsMajorHub,
      });

      showToast(`Bus stop "${newStopName.trim()}" created (PENDING_VERIFICATION).`);
      setNewStopName('');
      setNewStopVillageId('');
      setNewStopLandmark('');
      setNewStopIsMajorHub(false);
      setActiveTab('stops');
      loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to create bus stop.';
      showToast(msg, 'error');
    } finally {
      setSubmittingStop(false);
    }
  };

  const handleOpenEditStop = (stop) => {
    setEditingStop(stop);
    setEditStopName(stop.stopName || '');
    setEditStopVillageId(stop.village?.id ? String(stop.village.id) : '');
    setEditStopLat(String(stop.latitude || ''));
    setEditStopLng(String(stop.longitude || ''));
    setEditStopLandmark(stop.landmark || '');
    setEditStopIsMajorHub(Boolean(stop.isMajorHub));
  };

  const handleSaveEditStop = async (e) => {
    e.preventDefault();
    const coordErr = validateCoords(editStopLat, editStopLng);
    if (coordErr) {
      showToast(coordErr, 'error');
      return;
    }

    setSavingEditStop(true);
    try {
      await api.put(`/admin/stops/${editingStop.id}`, {
        stopName: editStopName.trim(),
        villageId: Number(editStopVillageId),
        latitude: parseFloat(parseFloat(editStopLat).toFixed(7)),
        longitude: parseFloat(parseFloat(editStopLng).toFixed(7)),
        landmark: editStopLandmark.trim() || null,
        isMajorHub: editStopIsMajorHub,
      });

      showToast(`Bus stop "${editStopName.trim()}" updated successfully.`);
      setEditingStop(null);
      loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to update bus stop.';
      showToast(msg, 'error');
    } finally {
      setSavingEditStop(false);
    }
  };

  const handleOpenReview = (stop) => {
    setReviewingStop(stop);
    setReviewDecision('VERIFIED');
    setReviewNote(stop.verificationNote || '');
    setReviewCorrectLat(String(stop.latitude));
    setReviewCorrectLng(String(stop.longitude));
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.patch(`/admin/stops/${reviewingStop.id}/verify`, {
        status: reviewDecision,
        note: reviewNote.trim() || null,
        correctedLatitude: reviewCorrectLat ? parseFloat(reviewCorrectLat) : null,
        correctedLongitude: reviewCorrectLng ? parseFloat(reviewCorrectLng) : null,
      });

      showToast(`Bus stop "${reviewingStop.stopName}" marked as ${reviewDecision}.`);
      setReviewingStop(null);
      loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to submit review.';
      showToast(msg, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteStop = async (stop) => {
    if (!window.confirm(`Are you sure you want to delete bus stop "${stop.stopName}"?`)) {
      return;
    }
    try {
      await api.delete(`/admin/stops/${stop.id}`);
      showToast(`Bus stop "${stop.stopName}" deleted.`);
      loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Cannot delete bus stop.';
      showToast(msg, 'error');
    }
  };

  const handleViewRoutesForStop = async (stop) => {
    setViewingRoutesForStop(stop);
    setLoadingStopRoutes(true);
    try {
      const res = await api.get(`/admin/stops/${stop.id}/routes`);
      setStopConnectedRoutes(res.data || []);
    } catch (err) {
      console.error(err);
      setStopConnectedRoutes([]);
    } finally {
      setLoadingStopRoutes(false);
    }
  };

  // ── Route Operations ────────────────────────────────────────────────────────
  const verifiedStops = useMemo(() => {
    return stops.filter(s => s.verificationStatus === 'VERIFIED');
  }, [stops]);

  const handleOpenCreateRoute = () => {
    setEditingRouteId(null);
    setRouteFormCode('');
    setRouteFormName('');
    setRouteFormSourceId('');
    setRouteFormDestId('');
    setRouteFormDistance('');
    setRouteFormDuration('');
    setRouteFormIsActive(true);
    setRouteSequenceStops([]);
    setSelectedIntermediateStopId('');
    setRouteModalOpen(true);
  };

  const handleOpenEditRoute = async (route) => {
    setEditingRouteId(route.id);
    setRouteFormCode(route.routeCode || '');
    setRouteFormName(route.routeName || '');
    setRouteFormSourceId(route.sourceStop?.id ? String(route.sourceStop.id) : '');
    setRouteFormDestId(route.destinationStop?.id ? String(route.destinationStop.id) : '');
    setRouteFormDistance(route.totalDistanceKm ? String(route.totalDistanceKm) : '');
    setRouteFormDuration(route.approxDurationMinutes ? String(route.approxDurationMinutes) : '');
    setRouteFormIsActive(route.isActive !== false);

    // Fetch intermediate stops
    try {
      const res = await api.get(`/transit/routes/${route.id}/stops`);
      const existing = (res.data || []).map(rs => ({
        stopId: rs.stop?.id,
        stopName: rs.stop?.stopName,
        sequence: rs.stopSequence,
        distanceFromSourceKm: rs.distanceFromSourceKm,
        standardFare: rs.standardFare
      }));
      setRouteSequenceStops(existing);
    } catch {
      setRouteSequenceStops([]);
    }
    setRouteModalOpen(true);
  };

  // Intermediate Stops Sequence Management
  const handleAddIntermediateStop = () => {
    if (!selectedIntermediateStopId) return;
    const st = stops.find(s => s.id === Number(selectedIntermediateStopId));
    if (!st) return;

    if (routeSequenceStops.some(item => item.stopId === st.id)) {
      showToast('This halt is already added to the route sequence.', 'error');
      return;
    }

    const nextSeq = routeSequenceStops.length + 1;
    const updated = [
      ...routeSequenceStops,
      {
        stopId: st.id,
        stopName: st.stopName,
        sequence: nextSeq,
        distanceFromSourceKm: 0,
        standardFare: 10
      }
    ];
    setRouteSequenceStops(updated);
    setSelectedIntermediateStopId('');
  };

  const handleRemoveIntermediateStop = (idx) => {
    const updated = routeSequenceStops.filter((_, i) => i !== idx).map((item, i) => ({
      ...item,
      sequence: i + 1
    }));
    setRouteSequenceStops(updated);
  };

  const handleMoveStop = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= routeSequenceStops.length) return;

    const copy = [...routeSequenceStops];
    const temp = copy[idx];
    copy[idx] = copy[targetIdx];
    copy[targetIdx] = temp;

    const renumbered = copy.map((item, i) => ({
      ...item,
      sequence: i + 1
    }));
    setRouteSequenceStops(renumbered);
  };

  // Geographic Distance Calculation using Backend Haversine API
  const handleCalculateGeographicDistance = async () => {
    if (!routeFormSourceId || !routeFormDestId) {
      showToast('Please select both Origin and Destination halts first.', 'error');
      return;
    }

    // Build complete stop ID list: Source -> Intermediates -> Destination
    const allStopIds = [
      Number(routeFormSourceId),
      ...routeSequenceStops.map(s => s.stopId).filter(id => id !== Number(routeFormSourceId) && id !== Number(routeFormDestId)),
      Number(routeFormDestId)
    ];

    setCalculatingDist(true);
    try {
      const res = await api.post('/admin/routes/calculate-distance', {
        stopIds: allStopIds
      });

      const { totalDistanceKm, approxDurationMinutes, segments } = res.data;
      setRouteFormDistance(String(totalDistanceKm));
      setRouteFormDuration(String(approxDurationMinutes));

      // Update intermediate stops with calculated distances
      if (segments && segments.length > 0) {
        const updatedSequence = segments.map(seg => ({
          stopId: seg.stopId,
          stopName: seg.stopName,
          sequence: seg.sequence,
          distanceFromSourceKm: seg.cumulativeKm,
          standardFare: seg.standardFare
        }));
        setRouteSequenceStops(updatedSequence);
      }

      showToast(`Calculated: ${totalDistanceKm} km (~${approxDurationMinutes} mins) using coordinates.`);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Distance calculation failed.';
      showToast(msg, 'error');
    } finally {
      setCalculatingDist(false);
    }
  };

  const handleSaveRoute = async (e) => {
    e.preventDefault();
    if (!routeFormSourceId || !routeFormDestId) {
      showToast('Please specify Origin and Destination stops.', 'error');
      return;
    }
    if (routeFormSourceId === routeFormDestId) {
      showToast('Origin and Destination cannot be the same stop.', 'error');
      return;
    }

    setSavingRoute(true);
    try {
      const payload = {
        routeCode: routeFormCode.trim().toUpperCase(),
        routeName: routeFormName.trim(),
        sourceStopId: Number(routeFormSourceId),
        destinationStopId: Number(routeFormDestId),
        totalDistanceKm: parseFloat(routeFormDistance),
        approxDurationMinutes: parseInt(routeFormDuration, 10),
        isActive: routeFormIsActive,
        stops: routeSequenceStops.map((item, idx) => ({
          stopId: item.stopId,
          sequence: idx + 1,
          distanceFromSourceKm: parseFloat(item.distanceFromSourceKm || 0),
          standardFare: parseFloat(item.standardFare || 10)
        }))
      };

      if (editingRouteId) {
        await api.put(`/admin/routes/${editingRouteId}`, payload);
        showToast(`Route ${payload.routeCode} updated successfully.`);
      } else {
        await api.post('/admin/routes', payload);
        showToast(`Route ${payload.routeCode} created successfully.`);
      }

      setRouteModalOpen(false);
      loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to save route.';
      showToast(msg, 'error');
    } finally {
      setSavingRoute(false);
    }
  };

  const handleDeleteRoute = async (route) => {
    if (!window.confirm(`Are you sure you want to delete route "${route.routeCode} - ${route.routeName}"? This will also remove associated scheduled stops.`)) {
      return;
    }
    try {
      await api.delete(`/admin/routes/${route.id}`);
      showToast(`Route ${route.routeCode} deleted.`);
      loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Cannot delete route.';
      showToast(msg, 'error');
    }
  };

  // ── Village Directory ───────────────────────────────────────────────────────
  const handleCreateVillage = async (e) => {
    e.preventDefault();
    setSavingVillage(true);
    try {
      await api.post('/admin/villages', {
        villageName: villageName.trim(),
        taluka: 'Tasgaon',
        district: 'Sangli',
        pincode: villagePincode.trim(),
        latitude: parseFloat(villageLat),
        longitude: parseFloat(villageLng)
      });

      showToast(`Village "${villageName.trim()}" added to directory.`);
      setVillageModalOpen(false);
      setVillageName('');
      setVillagePincode('');
      loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Village already exists.';
      showToast(msg, 'error');
    } finally {
      setSavingVillage(false);
    }
  };

  const handleOpenEditVillage = (v) => {
    setEditingVillage(v);
    setEditVillageName(v.villageName || '');
    setEditVillagePincode(v.pincode || '');
    setEditVillageLat(String(v.latitude || '17.0345'));
    setEditVillageLng(String(v.longitude || '74.6012'));
  };

  const handleUpdateVillage = async (e) => {
    e.preventDefault();
    if (!editingVillage) return;
    setSavingEditVillage(true);
    try {
      await api.put(`/admin/villages/${editingVillage.id}`, {
        villageName: editVillageName.trim(),
        taluka: 'Tasgaon',
        district: 'Sangli',
        pincode: editVillagePincode.trim(),
        latitude: parseFloat(editVillageLat),
        longitude: parseFloat(editVillageLng)
      });

      showToast(`Village "${editVillageName.trim()}" updated successfully.`);
      setEditingVillage(null);
      loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to update village.';
      showToast(msg, 'error');
    } finally {
      setSavingEditVillage(false);
    }
  };

  const handleDeleteVillage = async (v) => {
    if (!window.confirm(`Are you sure you want to delete village "${v.villageName}"?`)) return;
    try {
      await api.delete(`/admin/villages/${v.id}`);
      showToast(`Village "${v.villageName}" deleted.`);
      loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to delete village.';
      showToast(msg, 'error');
    }
  };

  // ── Filtered Data ───────────────────────────────────────────────────────────
  const filteredStops = useMemo(() => {
    return stops.filter(s => {
      const matchSearch = (s.stopName || '').toLowerCase().includes(stopSearch.toLowerCase()) ||
                          (s.village?.villageName || '').toLowerCase().includes(stopSearch.toLowerCase()) ||
                          (s.landmark || '').toLowerCase().includes(stopSearch.toLowerCase());
      const matchStatus = stopFilterStatus === 'ALL' || s.verificationStatus === stopFilterStatus;
      const matchVillage = stopFilterVillage === 'ALL' || (s.village?.id && String(s.village.id) === stopFilterVillage);
      return matchSearch && matchStatus && matchVillage;
    });
  }, [stops, stopSearch, stopFilterStatus, stopFilterVillage]);

  const filteredRoutes = useMemo(() => {
    return routes.filter(r => {
      const query = routeSearch.toLowerCase();
      return (r.routeCode || '').toLowerCase().includes(query) ||
             (r.routeName || '').toLowerCase().includes(query) ||
             (r.sourceStop?.stopName || '').toLowerCase().includes(query) ||
             (r.destinationStop?.stopName || '').toLowerCase().includes(query);
    });
  }, [routes, routeSearch]);

  const filteredVillages = useMemo(() => {
    const q = (villageSearch || '').toLowerCase().trim();
    if (!q) return villages;
    return villages.filter(v =>
      (v.villageName || '').toLowerCase().includes(q) ||
      (v.pincode || '').includes(q) ||
      (v.taluka || '').toLowerCase().includes(q)
    );
  }, [villages, villageSearch]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-28 text-gray-500 space-y-3">
        <RefreshCw className="h-8 w-8 text-red-600 animate-spin" />
        <p className="text-sm font-semibold">Loading Tasgaon Transit Topology…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 transition-all ${
          toast.type === 'error'
            ? 'bg-rose-50 text-rose-800 border-rose-300'
            : 'bg-emerald-50 text-emerald-800 border-emerald-300'
        }`}>
          {toast.type === 'error' ? <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ── Top Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-red-100 text-red-800 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded tracking-wide">
              MSRTC Tasgaon Depot
            </span>
            <span className="text-gray-400 text-xs">•</span>
            <span className="text-xs text-gray-500 font-medium">Sangli District, Maharashtra</span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight mt-1 flex items-center gap-2">
            <Compass className="h-6 w-6 text-red-700" /> Transit Topology Management
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Real-time management of Tasgaon Taluka bus halts, routes, and OpenStreetMap coordinates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleOpenCreateRoute()}
            className="bg-gray-900 hover:bg-black text-white text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" /> Add Route
          </button>
          <button
            onClick={() => setActiveTab('add-stop')}
            className="bg-red-700 hover:bg-red-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" /> Add Bus Stop
          </button>
        </div>
      </div>

      {/* ── Metric Summary Cards ────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Active Routes</span>
            <RouteIcon className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-gray-900 mt-1">{stats.activeRoutesCount || routes.length}</p>
          <span className="text-[10px] text-gray-400">Scheduled lines</span>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Total Stops</span>
            <MapPin className="h-4 w-4 text-gray-700" />
          </div>
          <p className="text-2xl font-black text-gray-900 mt-1">{stats.totalStopsCount || stops.length}</p>
          <span className="text-[10px] text-gray-400">Halts &amp; stands</span>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-emerald-200 shadow-xs bg-gradient-to-br from-emerald-50/40 to-white">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Verified</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-900 mt-1">{stats.verifiedStopsCount}</p>
          <span className="text-[10px] text-emerald-700 font-medium">GPS Confirmed</span>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-amber-200 shadow-xs bg-gradient-to-br from-amber-50/40 to-white">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Pending</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-amber-900 mt-1">{stats.pendingStopsCount}</p>
          <span className="text-[10px] text-amber-700 font-medium">Needs Review</span>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-rose-200 shadow-xs bg-gradient-to-br from-rose-50/40 to-white">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider">Rejected</span>
            <AlertCircle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="text-2xl font-black text-rose-900 mt-1">{stats.rejectedStopsCount}</p>
          <span className="text-[10px] text-rose-700 font-medium">Disapproved</span>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Villages</span>
            <Building className="h-4 w-4 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-gray-900 mt-1">{stats.totalVillagesCount || villages.length}</p>
          <span className="text-[10px] text-gray-400">Tasgaon Taluka</span>
        </div>
      </div>

      {/* ── Navigation Tabs ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 border-b border-gray-200 overflow-x-auto text-xs font-semibold">
        {[
          { id: 'overview', label: 'Overview & Map Explorer', icon: Layers },
          { id: 'stops', label: `Bus Stops (${stops.length})`, icon: MapPin, badge: stats.pendingStopsCount > 0 ? stats.pendingStopsCount : null },
          { id: 'routes', label: `Bus Routes (${routes.length})`, icon: RouteIcon },
          { id: 'add-stop', label: 'Add New Bus Stop', icon: Plus },
          { id: 'villages', label: `Villages Directory (${stats.totalVillagesCount || villages.length})`, icon: Building },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-t-xl transition flex items-center gap-2 border-b-2 whitespace-nowrap ${
                isActive
                  ? 'border-red-700 text-red-700 font-bold bg-red-50/50'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: Overview & Map Explorer ──────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                  <Compass className="h-4 w-4 text-red-600" /> Tasgaon Taluka Topology Explorer
                </h3>
                <p className="text-xs text-gray-500">
                  Interactive OpenStreetMap showing verified halts and central depot connectivity
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-lg border border-emerald-200 font-medium text-[11px]">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" /> {stats.verifiedStopsCount} Confirmed Halts
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-800 rounded-lg border border-blue-200 font-medium text-[11px]">
                  <RouteIcon className="h-3 w-3 text-blue-600" /> {routes.length} Active Routes
                </span>
              </div>
            </div>

            <MapLocationPicker
              lat={17.0345}
              lng={74.6012}
              onLocationChange={() => {}}
              villages={villages}
              stopName="Tasgaon Central Bus Depot"
            />
          </div>

          {/* Quick Route Summary Cards */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
              Standard Taluka Transit Corridors
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {routes.map(r => (
                <div key={r.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-extrabold text-red-700 text-xs bg-red-50 px-2 py-0.5 rounded border border-red-100">
                      {r.routeCode}
                    </span>
                    <span className="text-[11px] font-semibold text-gray-500">
                      {r.totalDistanceKm} km • {r.approxDurationMinutes} mins
                    </span>
                  </div>
                  <h4 className="font-bold text-gray-900 text-sm">{r.routeName}</h4>
                  <div className="flex items-center gap-1.5 text-xs text-gray-600 pt-1 border-t border-gray-100">
                    <span className="truncate">From: <strong>{r.sourceStop?.stopName}</strong></span>
                    <span>→</span>
                    <span className="truncate">To: <strong>{r.destinationStop?.stopName}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: Bus Stops Management ─────────────────────────────────────── */}
      {activeTab === 'stops' && (
        <div className="space-y-4">
          {/* Filter & Search Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <input
                type="text"
                value={stopSearch}
                onChange={(e) => setStopSearch(e.target.value)}
                placeholder="Search bus stops, villages, landmarks..."
                className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
              />
              <Search className="h-3.5 w-3.5 text-gray-400 absolute left-2.5 top-2.5" />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {/* Status filter */}
              <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl text-xs">
                {['ALL', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED'].map(st => (
                  <button
                    key={st}
                    onClick={() => setStopFilterStatus(st)}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition text-[11px] ${
                      stopFilterStatus === st
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {st === 'ALL' ? 'All' : st === 'PENDING_VERIFICATION' ? 'Pending' : st === 'VERIFIED' ? 'Verified' : 'Rejected'}
                  </button>
                ))}
              </div>

              {/* Village Filter */}
              <select
                value={stopFilterVillage}
                onChange={(e) => setStopFilterVillage(e.target.value)}
                className="border border-gray-300 rounded-xl px-2.5 py-1 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none bg-white"
              >
                <option value="ALL">All Villages</option>
                {villages.map(v => (
                  <option key={v.id} value={String(v.id)}>{v.villageName}</option>
                ))}
              </select>

              <button
                onClick={() => setActiveTab('add-stop')}
                className="bg-red-700 hover:bg-red-800 text-white font-bold text-xs px-3 py-1.5 rounded-xl transition flex items-center gap-1 shadow-sm ml-auto"
              >
                <Plus className="h-3.5 w-3.5" /> Add Stop
              </button>
            </div>
          </div>

          {/* Bus Stops Table */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Bus Stop &amp; Village</th>
                    <th className="py-3 px-3">Coordinates (Lat, Lng)</th>
                    <th className="py-3 px-3">Landmark</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Hub</th>
                    <th className="py-3 px-3">Routes</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStops.map(s => {
                    const status = s.verificationStatus || 'PENDING_VERIFICATION';
                    return (
                      <tr key={s.id} className="hover:bg-gray-50/80 transition">
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900 flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-red-600 flex-shrink-0" />
                            <span>{s.stopName}</span>
                          </div>
                          <div className="text-[11px] text-gray-500 flex items-center gap-1 ml-5">
                            <Building className="h-3 w-3 text-gray-400" />
                            <span>{s.village?.villageName || 'Tasgaon'}</span>
                          </div>
                        </td>

                        <td className="py-3 px-3 font-mono text-[11px] text-gray-700 whitespace-nowrap">
                          {s.latitude && s.longitude ? (
                            <div className="flex items-center gap-1.5">
                              <span>{parseFloat(s.latitude).toFixed(5)}, {parseFloat(s.longitude).toFixed(5)}</span>
                              <a
                                href={mapsUrl(s.latitude, s.longitude)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Free Google Maps preview link"
                                className="text-blue-600 hover:text-blue-800"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">Not set</span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-gray-600 max-w-xs truncate">
                          {s.landmark || <span className="text-gray-400 italic">—</span>}
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <StatusBadge status={status} />
                          {s.verifiedBy && (
                            <div className="text-[9px] text-gray-400 mt-0.5">By: {s.verifiedBy}</div>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          {s.isMajorHub ? (
                            <span className="bg-blue-100 text-blue-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-blue-200">
                              HUB
                            </span>
                          ) : (
                            <span className="text-gray-400 text-[10px]">Halt</span>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          <button
                            onClick={() => handleViewRoutesForStop(s)}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-[10px] px-2 py-1 rounded transition"
                          >
                            View Routes
                          </button>
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Review Button */}
                            {status === 'PENDING_VERIFICATION' && (
                              <button
                                onClick={() => handleOpenReview(s)}
                                className="bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold px-2.5 py-1 rounded-lg transition text-[11px] flex items-center gap-1 shadow-xs"
                              >
                                <Eye className="h-3 w-3" /> Review
                              </button>
                            )}

                            {/* Edit Button */}
                            <button
                              onClick={() => handleOpenEditStop(s)}
                              title="Edit bus stop details and coordinates"
                              className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-600 hover:text-gray-900 transition"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => handleDeleteStop(s)}
                              title="Delete stop (checks route dependencies)"
                              className="p-1.5 hover:bg-rose-50 rounded-lg text-gray-400 hover:text-rose-600 transition"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredStops.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-gray-400 italic">
                        No bus stops found matching your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 3: Bus Routes Management ────────────────────────────────────── */}
      {activeTab === 'routes' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <input
                type="text"
                value={routeSearch}
                onChange={(e) => setRouteSearch(e.target.value)}
                placeholder="Search route code, name, origins..."
                className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
              />
              <Search className="h-3.5 w-3.5 text-gray-400 absolute left-2.5 top-2.5" />
            </div>

            <button
              onClick={() => handleOpenCreateRoute()}
              className="bg-red-700 hover:bg-red-800 text-white font-bold text-xs px-4 py-2 rounded-xl transition flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" /> Create New Route
            </button>
          </div>

          <div className="space-y-3">
            {filteredRoutes.map(r => {
              const isExpanded = expandedRouteId === r.id;
              const intermediateStops = routeStopsMap[r.id] || [];

              return (
                <div key={r.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-red-700 text-sm bg-red-50 border border-red-200 px-2 py-0.5 rounded-md">
                          {r.routeCode}
                        </span>
                        <span className="font-bold text-gray-900 text-sm">{r.routeName}</span>
                        {r.isActive ? (
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Active</span>
                        ) : (
                          <span className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-0.5 rounded-full">Inactive</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-600">
                        <span>From: <strong>{r.sourceStop?.stopName}</strong></span>
                        <ArrowRight className="h-3 w-3 text-gray-400" />
                        <span>To: <strong>{r.destinationStop?.stopName}</strong></span>
                        <span className="text-gray-300">•</span>
                        <span>Distance: <strong>{r.totalDistanceKm} km</strong></span>
                        <span className="text-gray-300">•</span>
                        <span>Duration: <strong>{r.approxDurationMinutes} mins</strong></span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleRouteExpand(r.id)}
                        className="text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-xl transition flex items-center gap-1"
                      >
                        <span>{isExpanded ? 'Hide Halts' : 'View Stop Sequence'}</span>
                        {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      </button>

                      <button
                        onClick={() => handleOpenEditRoute(r)}
                        className="p-1.5 hover:bg-gray-100 text-gray-600 hover:text-gray-900 rounded-lg transition"
                        title="Edit route and halt sequence"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => handleDeleteRoute(r)}
                        className="p-1.5 hover:bg-rose-50 text-gray-400 hover:text-rose-600 rounded-lg transition"
                        title="Delete route"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Sequence View */}
                  {isExpanded && (
                    <div className="bg-gray-50 border-t border-gray-100 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-600 flex items-center gap-1.5">
                          <RouteIcon className="h-3.5 w-3.5 text-red-600" />
                          Consecutive Stop Sequence &amp; Stage Fares
                        </span>
                        <span className="text-[11px] text-gray-400">Total {intermediateStops.length} stops in chain</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                        {intermediateStops.map((rs, idx) => (
                          <div key={rs.id || idx} className="bg-white p-3 rounded-xl border border-gray-200 text-xs space-y-1 shadow-2xs">
                            <div className="flex items-center justify-between">
                              <span className="w-5 h-5 bg-red-700 text-white font-bold rounded-full flex items-center justify-center text-[10px]">
                                {rs.stopSequence}
                              </span>
                              <span className="font-mono text-[10px] text-gray-500 font-semibold">
                                {rs.distanceFromSourceKm} km
                              </span>
                            </div>
                            <p className="font-bold text-gray-800 text-[11px] truncate">{rs.stop?.stopName}</p>
                            <div className="flex justify-between items-center text-[10px] text-gray-500 pt-1 border-t border-gray-100">
                              <span>{rs.stop?.village?.villageName}</span>
                              <span className="font-bold text-gray-700">₹{rs.standardFare}</span>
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
        </div>
      )}

      {/* ── TAB 4: Add New Bus Stop (Form + Interactive Map) ────────────────── */}
      {activeTab === 'add-stop' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-5 max-w-4xl mx-auto">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-700">OpenStreetMap Free Tool</span>
            <h2 className="text-lg font-bold text-gray-900 mt-0.5 flex items-center gap-2">
              <Plus className="h-5 w-5 text-red-600" /> Add New Bus Stop to Tasgaon Network
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Select the exact real-world bus stop location on the map. Coordinates default to <strong>PENDING_VERIFICATION</strong>.
            </p>
          </div>

          <form onSubmit={handleCreateStop} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider text-[11px] mb-1">
                  Stop Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={100}
                  value={newStopName}
                  onChange={(e) => setNewStopName(e.target.value)}
                  placeholder="e.g. Savlaj High School Corner"
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider text-[11px] mb-1">
                  Village <span className="text-red-600">*</span>
                </label>
                <select
                  required
                  value={newStopVillageId}
                  onChange={(e) => {
                    const vId = e.target.value;
                    setNewStopVillageId(vId);
                    const foundVillage = villages.find(v => v.id === Number(vId));
                    if (foundVillage && foundVillage.latitude && foundVillage.longitude) {
                      setNewStopLat(String(foundVillage.latitude));
                      setNewStopLng(String(foundVillage.longitude));
                    }
                  }}
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none bg-white"
                >
                  <option value="">-- Choose Tasgaon Village --</option>
                  {villages.map(v => (
                    <option key={v.id} value={v.id}>{v.villageName}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Interactive Leaflet + OpenStreetMap Map Location Picker */}
            <div className="space-y-1.5 pt-1">
              <label className="block font-bold text-gray-700 uppercase tracking-wider text-[11px]">
                Interactive Map Location (Click or Drag Marker) <span className="text-red-600">*</span>
              </label>
              <MapLocationPicker
                lat={newStopLat}
                lng={newStopLng}
                onLocationChange={(la, lo) => {
                  setNewStopLat(String(la));
                  setNewStopLng(String(lo));
                }}
                villages={villages}
                stopName={newStopName}
              />
            </div>

            {/* Manual Coordinate Inputs (Two-Way Sync) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider text-[11px] mb-1">
                  Latitude <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  step="0.0000001"
                  min="-90"
                  max="90"
                  required
                  value={newStopLat}
                  onChange={(e) => setNewStopLat(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs font-mono focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider text-[11px] mb-1">
                  Longitude <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  step="0.0000001"
                  min="-180"
                  max="180"
                  required
                  value={newStopLng}
                  onChange={(e) => setNewStopLng(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs font-mono focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider text-[11px] mb-1">
                  Landmark (Optional)
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={newStopLandmark}
                  onChange={(e) => setNewStopLandmark(e.target.value)}
                  placeholder="Near Hanuman temple, primary health center..."
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>

              <div className="pt-4">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={newStopIsMajorHub}
                    onChange={(e) => setNewStopIsMajorHub(e.target.checked)}
                    className="w-4 h-4 text-red-600 rounded border-gray-300 focus:ring-red-500"
                  />
                  <span className="font-bold text-gray-800 text-xs">Mark as Major Bus Hub / Junction</span>
                </label>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submittingStop}
                className="w-full bg-red-700 hover:bg-red-800 text-white font-bold py-3 rounded-xl transition shadow-sm text-xs disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {submittingStop ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Save New Bus Stop (Status: PENDING_VERIFICATION)
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── TAB 5: Villages Directory ───────────────────────────────────────── */}
      {activeTab === 'villages' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Building className="h-4 w-4 text-purple-700" /> Tasgaon Taluka Villages Directory
              </h3>
              <p className="text-xs text-gray-500">
                Official recognized revenue villages ({stats.totalVillagesCount || villages.length} unique villages) and transit catchment centers
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search village or pincode…"
                  value={villageSearch}
                  onChange={(e) => setVillageSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 border rounded-xl text-xs focus:ring-2 focus:ring-purple-600 focus:outline-none w-48 sm:w-60"
                />
              </div>
              <button
                onClick={() => setVillageModalOpen(true)}
                className="bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-sm whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" /> Add Village
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredVillages.map(v => {
              const verified = (v.gpsVerified !== undefined)
                ? v.gpsVerified
                : (v.latitude !== 0 && v.longitude !== 0 && (Math.abs(Number(v.latitude) - 17.0) > 0.001 || Math.abs(Number(v.longitude) - 74.6) > 0.001));

              return (
                <div key={v.id} className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between space-y-2 hover:border-purple-200 transition">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900 text-sm">{v.villageName}</span>
                      <span className="font-mono text-[10px] text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded font-semibold">{v.pincode}</span>
                    </div>
                    <div className="text-[11px] text-gray-500">
                      Taluka: {v.taluka || 'Tasgaon'}, {v.district || 'Sangli'}
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                      <span className="text-[10px] font-mono text-gray-400">
                        {v.latitude}, {v.longitude}
                      </span>
                      {verified ? (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          <CheckCircle2 className="h-2.5 w-2.5" /> Verified GPS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200" title="Placeholder centroid coordinates (17.0, 74.6) or (0,0)">
                          <Clock className="h-2.5 w-2.5" /> Placeholder
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => handleOpenEditVillage(v)}
                      className="text-gray-500 hover:text-purple-700 p-1 hover:bg-purple-50 rounded-lg transition"
                      title="Edit village"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteVillage(v)}
                      className="text-gray-500 hover:text-rose-700 p-1 hover:bg-rose-50 rounded-lg transition"
                      title="Delete village"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {filteredVillages.length === 0 && (
            <div className="text-center py-12 text-gray-400 text-xs">
              No villages found matching &quot;{villageSearch}&quot;.
            </div>
          )}
        </div>
      )}

      {/* ── MODAL 1: Edit Bus Stop Modal ────────────────────────────────────── */}
      {editingStop && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <Edit3 className="h-4 w-4 text-red-600" /> Edit Bus Stop Details
              </h3>
              <button onClick={() => setEditingStop(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditStop} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Stop Name</label>
                  <input
                    type="text"
                    required
                    value={editStopName}
                    onChange={(e) => setEditStopName(e.target.value)}
                    className="w-full border rounded-xl p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Village</label>
                  <select
                    required
                    value={editStopVillageId}
                    onChange={(e) => setEditStopVillageId(e.target.value)}
                    className="w-full border rounded-xl p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none bg-white"
                  >
                    {villages.map(v => (
                      <option key={v.id} value={v.id}>{v.villageName}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Mini Map */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Pick Location on Map</label>
                <MapLocationPicker
                  lat={editStopLat}
                  lng={editStopLng}
                  onLocationChange={(la, lo) => {
                    setEditStopLat(String(la));
                    setEditStopLng(String(lo));
                  }}
                  villages={villages}
                  stopName={editStopName}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0000001"
                    required
                    value={editStopLat}
                    onChange={(e) => setEditStopLat(e.target.value)}
                    className="w-full border rounded-xl p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0000001"
                    required
                    value={editStopLng}
                    onChange={(e) => setEditStopLng(e.target.value)}
                    className="w-full border rounded-xl p-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Landmark</label>
                <input
                  type="text"
                  value={editStopLandmark}
                  onChange={(e) => setEditStopLandmark(e.target.value)}
                  className="w-full border rounded-xl p-2 text-xs"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editStopIsMajorHub}
                  onChange={(e) => setEditStopIsMajorHub(e.target.checked)}
                  className="w-4 h-4 text-red-600 rounded"
                />
                <span className="font-semibold text-gray-700">Mark as Major Bus Hub</span>
              </label>

              <div className="flex gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingStop(null)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEditStop}
                  className="flex-1 bg-red-700 hover:bg-red-800 text-white font-bold py-2 rounded-xl disabled:opacity-60"
                >
                  {savingEditStop ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 2: Review / Verification Modal ────────────────────────────── */}
      {reviewingStop && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-600" /> Inspect &amp; Verify Bus Stop
              </h3>
              <button onClick={() => setReviewingStop(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-gray-50 p-3 rounded-xl border text-xs space-y-1">
              <p><strong>Halt:</strong> {reviewingStop.stopName}</p>
              <p><strong>Village:</strong> {reviewingStop.village?.villageName}</p>
              <p><strong>Landmark:</strong> {reviewingStop.landmark || 'None provided'}</p>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Confirm or Adjust Coordinates on Map</label>
                <MapLocationPicker
                  lat={reviewCorrectLat}
                  lng={reviewCorrectLng}
                  onLocationChange={(la, lo) => {
                    setReviewCorrectLat(String(la));
                    setReviewCorrectLng(String(lo));
                  }}
                  villages={villages}
                  stopName={reviewingStop.stopName}
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Decision</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      value="VERIFIED"
                      checked={reviewDecision === 'VERIFIED'}
                      onChange={() => setReviewDecision('VERIFIED')}
                      className="text-emerald-600"
                    />
                    <span className="font-bold text-emerald-800">✅ Approve as VERIFIED</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      value="REJECTED"
                      checked={reviewDecision === 'REJECTED'}
                      onChange={() => setReviewDecision('REJECTED')}
                      className="text-rose-600"
                    />
                    <span className="font-bold text-rose-800">❌ REJECT Stop</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  {reviewDecision === 'REJECTED' ? 'Rejection Reason (Required)' : 'Verification Note (Optional)'}
                </label>
                <textarea
                  required={reviewDecision === 'REJECTED'}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder={reviewDecision === 'REJECTED' ? 'e.g. Coordinates placed in private agricultural land, off by 200m' : 'e.g. Physically checked and confirmed on-site'}
                  rows={2}
                  className="w-full border rounded-xl p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setReviewingStop(null)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="flex-1 bg-red-700 hover:bg-red-800 text-white font-bold py-2 rounded-xl disabled:opacity-60"
                >
                  {submittingReview ? 'Submitting…' : 'Submit Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 3: Routes Passing Through Stop Popover ────────────────────── */}
      {viewingRoutesForStop && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <RouteIcon className="h-4 w-4 text-red-600" /> Routes Passing Through
              </h3>
              <button onClick={() => setViewingRoutesForStop(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Active routes that serve <strong>{viewingRoutesForStop.stopName}</strong>:
            </p>

            {loadingStopRoutes ? (
              <div className="py-8 text-center text-xs text-gray-400">Loading routes…</div>
            ) : stopConnectedRoutes.length > 0 ? (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {stopConnectedRoutes.map(r => (
                  <div key={r.id} className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-red-700">{r.routeCode}</span>
                      <span className="text-[10px] text-gray-500">{r.totalDistanceKm} km</span>
                    </div>
                    <p className="font-semibold text-gray-800">{r.routeName}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic py-4 text-center">
                No active routes currently pass through this halt. It can be safely deleted or scheduled.
              </p>
            )}

            <button
              onClick={() => setViewingRoutesForStop(null)}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-2 rounded-xl text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ── MODAL 4: Route Create / Edit Modal ──────────────────────────────── */}
      {routeModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <RouteIcon className="h-4 w-4 text-red-600" />
                {editingRouteId ? 'Edit Bus Route & Halt Sequence' : 'Create New Bus Route'}
              </h3>
              <button onClick={() => setRouteModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRoute} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Route Code</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={routeFormCode}
                    onChange={(e) => setRouteFormCode(e.target.value)}
                    placeholder="e.g. SVL-TSG-01"
                    className="w-full border rounded-xl p-2.5 text-xs font-mono uppercase focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Route Name</label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={routeFormName}
                    onChange={(e) => setRouteFormName(e.target.value)}
                    placeholder="e.g. Savlaj to Tasgaon Central Depot via Bastawade"
                    className="w-full border rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Starting Point (Origin)</label>
                  <select
                    required
                    value={routeFormSourceId}
                    onChange={(e) => setRouteFormSourceId(e.target.value)}
                    className="w-full border rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-red-600 focus:outline-none"
                  >
                    <option value="">-- Choose Origin Stop --</option>
                    {stops.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.stopName} ({s.village?.villageName}) {s.verificationStatus !== 'VERIFIED' ? `[${s.verificationStatus}]` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Destination</label>
                  <select
                    required
                    value={routeFormDestId}
                    onChange={(e) => setRouteFormDestId(e.target.value)}
                    className="w-full border rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-red-600 focus:outline-none"
                  >
                    <option value="">-- Choose Destination Stop --</option>
                    {stops.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.stopName} ({s.village?.villageName}) {s.verificationStatus !== 'VERIFIED' ? `[${s.verificationStatus}]` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Intermediate Stop Sequence Builder */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="font-bold text-gray-800 text-xs flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-red-600" /> Intermediate Halt Sequence
                  </span>
                  <button
                    type="button"
                    onClick={handleCalculateGeographicDistance}
                    disabled={calculatingDist || !routeFormSourceId || !routeFormDestId}
                    className="bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-bold text-[11px] px-3 py-1.5 rounded-lg transition flex items-center gap-1"
                  >
                    <Sparkles className="h-3 w-3" />
                    {calculatingDist ? 'Calculating…' : 'Auto-Compute Route Distance & Time'}
                  </button>
                </div>

                {/* Add Halt dropdown */}
                <div className="flex gap-2">
                  <select
                    value={selectedIntermediateStopId}
                    onChange={(e) => setSelectedIntermediateStopId(e.target.value)}
                    className="flex-1 border rounded-xl px-3 py-2 text-xs bg-white"
                  >
                    <option value="">-- Add an intermediate halt to sequence --</option>
                    {stops
                      .filter(s => String(s.id) !== routeFormSourceId && String(s.id) !== routeFormDestId)
                      .map(s => (
                        <option key={s.id} value={s.id}>{s.stopName} ({s.village?.villageName})</option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddIntermediateStop}
                    className="bg-gray-800 hover:bg-black text-white font-bold px-3 py-2 rounded-xl text-xs"
                  >
                    Add
                  </button>
                </div>

                {/* List of stops in chain */}
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {routeSequenceStops.map((item, idx) => (
                    <div key={item.stopId} className="bg-white p-2 rounded-lg border border-gray-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 bg-gray-800 text-white font-bold rounded-full text-[10px] flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-gray-800">{item.stopName}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] text-gray-500 mr-2">
                          {item.distanceFromSourceKm} km
                        </span>
                        <button
                          type="button"
                          onClick={() => handleMoveStop(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 hover:bg-gray-100 rounded disabled:opacity-30"
                          title="Move halt up"
                        >
                          <MoveUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveStop(idx, 1)}
                          disabled={idx === routeSequenceStops.length - 1}
                          className="p-1 hover:bg-gray-100 rounded disabled:opacity-30"
                          title="Move halt down"
                        >
                          <MoveDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveIntermediateStop(idx)}
                          className="p-1 hover:bg-rose-50 text-rose-600 rounded ml-1"
                          title="Remove halt"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {routeSequenceStops.length === 0 && (
                    <p className="text-[11px] text-gray-400 italic text-center py-2">
                      Direct non-stop route. Add intermediate halts above if needed.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Total Distance (km)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    required
                    value={routeFormDistance}
                    onChange={(e) => setRouteFormDistance(e.target.value)}
                    placeholder="e.g. 18.5"
                    className="w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Approx Duration (minutes)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={routeFormDuration}
                    onChange={(e) => setRouteFormDuration(e.target.value)}
                    placeholder="e.g. 45"
                    className="w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setRouteModalOpen(false)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRoute}
                  className="flex-1 bg-red-700 hover:bg-red-800 text-white font-bold py-2 rounded-xl disabled:opacity-60"
                >
                  {savingRoute ? 'Saving…' : 'Save Route & Stop Sequence'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 5: Village Add Modal ──────────────────────────────────────── */}
      {villageModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <Building className="h-4 w-4 text-purple-600" /> Add Tasgaon Taluka Village
              </h3>
              <button onClick={() => setVillageModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateVillage} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Village Name</label>
                <input
                  type="text"
                  required
                  value={villageName}
                  onChange={(e) => setVillageName(e.target.value)}
                  placeholder="e.g. Nimani"
                  className="w-full border rounded-xl p-2 text-xs focus:ring-2 focus:ring-purple-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Pincode</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={villagePincode}
                  onChange={(e) => setVillagePincode(e.target.value)}
                  placeholder="e.g. 416505"
                  className="w-full border rounded-xl p-2 text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0000001"
                    required
                    value={villageLat}
                    onChange={(e) => setVillageLat(e.target.value)}
                    className="w-full border rounded-xl p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0000001"
                    required
                    value={villageLng}
                    onChange={(e) => setVillageLng(e.target.value)}
                    className="w-full border rounded-xl p-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setVillageModalOpen(false)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingVillage}
                  className="flex-1 bg-purple-700 hover:bg-purple-800 text-white font-bold py-2 rounded-xl disabled:opacity-60"
                >
                  {savingVillage ? 'Saving…' : 'Add Village'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 6: Village Edit Modal ─────────────────────────────────────── */}
      {editingVillage && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <Edit3 className="h-4 w-4 text-purple-600" /> Edit Village Details
              </h3>
              <button onClick={() => setEditingVillage(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateVillage} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Village Name</label>
                <input
                  type="text"
                  required
                  value={editVillageName}
                  onChange={(e) => setEditVillageName(e.target.value)}
                  className="w-full border rounded-xl p-2 text-xs focus:ring-2 focus:ring-purple-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Pincode</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={editVillagePincode}
                  onChange={(e) => setEditVillagePincode(e.target.value)}
                  className="w-full border rounded-xl p-2 text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0000001"
                    required
                    value={editVillageLat}
                    onChange={(e) => setEditVillageLat(e.target.value)}
                    className="w-full border rounded-xl p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0000001"
                    required
                    value={editVillageLng}
                    onChange={(e) => setEditVillageLng(e.target.value)}
                    className="w-full border rounded-xl p-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingVillage(null)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEditVillage}
                  className="flex-1 bg-purple-700 hover:bg-purple-800 text-white font-bold py-2 rounded-xl disabled:opacity-60"
                >
                  {savingEditVillage ? 'Updating…' : 'Update Village'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRoutesPage;
