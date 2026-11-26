import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import {
  Bus, Plus, CheckCircle2, AlertCircle, Route as RouteIcon,
  Edit3, Trash2, X, RefreshCw, Compass, ShieldAlert, Check
} from 'lucide-react';

const AdminBusesPage = () => {
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Toast
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4500);
  };

  // Register New Bus Form State
  const [busNumber, setBusNumber] = useState('');
  const [busType, setBusType] = useState('ORDINARY');
  const [totalSeats, setTotalSeats] = useState(52);
  const [currentRouteId, setCurrentRouteId] = useState('');
  const [creatingBus, setCreatingBus] = useState(false);
  const [createError, setCreateError] = useState('');

  // Assign/Change Route Modal State
  const [assignRouteModalBus, setAssignRouteModalBus] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [savingRouteAssignment, setSavingRouteAssignment] = useState(false);

  // Edit Vehicle Modal State
  const [editingBus, setEditingBus] = useState(null);
  const [editBusNumber, setEditBusNumber] = useState('');
  const [editBusType, setEditBusType] = useState('ORDINARY');
  const [editTotalSeats, setEditTotalSeats] = useState(52);
  const [editRouteId, setEditRouteId] = useState('');
  const [editStatus, setEditStatus] = useState('AT_DEPOT');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Delete / Deactivate Safety Dialog State
  const [deleteConfirmBus, setDeleteConfirmBus] = useState(null);
  const [deleteSafetyConflict, setDeleteSafetyConflict] = useState(null);
  const [deletingBus, setDeletingBus] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [bRes, rRes] = await Promise.all([
        api.get('/fleet/vehicles'),
        api.get('/transit/routes')
      ]);
      setBuses(bRes.data || []);
      setRoutes(rRes.data || []);
    } catch (err) {
      console.error('Failed to load fleet data', err);
      showToast('Failed to load fleet data from server.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Register New Bus ────────────────────────────────────────────────────────
  const handleCreateBus = async (e) => {
    e.preventDefault();
    setCreatingBus(true);
    setCreateError('');

    const reg = busNumber.trim().toUpperCase();
    if (!reg) {
      setCreateError('Bus registration number is required.');
      setCreatingBus(false);
      return;
    }

    try {
      await api.post('/fleet/vehicles', {
        busNumber: reg,
        busType,
        totalSeats: Number(totalSeats),
        routeId: currentRouteId ? Number(currentRouteId) : null,
        status: 'AT_DEPOT'
      });

      showToast(`Vehicle ${reg} registered successfully at Tasgaon Depot.`);
      setBusNumber('');
      setBusType('ORDINARY');
      setTotalSeats(52);
      setCurrentRouteId('');
      await loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to register bus.';
      setCreateError(msg);
      showToast(msg, 'error');
    } finally {
      setCreatingBus(false);
    }
  };

  // ── Route Assignment (Assign / Change / Remove) ──────────────────────────────
  const handleOpenAssignRoute = (bus) => {
    setAssignRouteModalBus(bus);
    setSelectedRouteId(bus.routeId ? String(bus.routeId) : (bus.currentRoute?.id ? String(bus.currentRoute.id) : ''));
  };

  const handleSaveRouteAssignment = async (e) => {
    e.preventDefault();
    if (!assignRouteModalBus) return;
    setSavingRouteAssignment(true);

    try {
      const routeId = selectedRouteId ? Number(selectedRouteId) : null;
      await api.patch(`/fleet/vehicles/${assignRouteModalBus.id}/route`, {
        routeId: routeId
      });

      const routeObj = routes.find(r => r.id === routeId);
      const msg = routeId
        ? `Route "${routeObj?.routeCode || routeId}" assigned to ${assignRouteModalBus.busNumber}.`
        : `Route removed from ${assignRouteModalBus.busNumber}. Vehicle is now unassigned.`;

      showToast(msg);
      setAssignRouteModalBus(null);
      await loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to update route assignment.';
      showToast(msg, 'error');
    } finally {
      setSavingRouteAssignment(false);
    }
  };

  // ── Edit Vehicle ────────────────────────────────────────────────────────────
  const handleOpenEdit = (bus) => {
    setEditingBus(bus);
    setEditBusNumber(bus.busNumber || '');
    setEditBusType(bus.busType || 'ORDINARY');
    setEditTotalSeats(bus.totalSeats || 52);
    setEditRouteId(bus.routeId ? String(bus.routeId) : (bus.currentRoute?.id ? String(bus.currentRoute.id) : ''));
    setEditStatus(bus.status || 'AT_DEPOT');
    setEditError('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingBus) return;
    setSavingEdit(true);
    setEditError('');

    const reg = editBusNumber.trim().toUpperCase();
    if (!reg) {
      setEditError('Registration number is required.');
      setSavingEdit(false);
      return;
    }

    try {
      await api.put(`/fleet/vehicles/${editingBus.id}`, {
        busNumber: reg,
        busType: editBusType,
        totalSeats: Number(editTotalSeats),
        routeId: editRouteId ? Number(editRouteId) : null,
        status: editStatus
      });

      showToast(`Vehicle ${reg} details updated successfully.`);
      setEditingBus(null);
      await loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to update vehicle.';
      setEditError(msg);
      showToast(msg, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  // ── Delete / Deactivate Vehicle ─────────────────────────────────────────────
  const handleOpenDelete = (bus) => {
    setDeleteConfirmBus(bus);
    setDeleteSafetyConflict(null);
  };

  const handleExecuteDelete = async () => {
    if (!deleteConfirmBus) return;
    setDeletingBus(true);
    setDeleteSafetyConflict(null);

    try {
      await api.delete(`/fleet/vehicles/${deleteConfirmBus.id}`);
      showToast(`Vehicle ${deleteConfirmBus.busNumber} deleted successfully.`);
      setDeleteConfirmBus(null);
      await loadData();
    } catch (err) {
      const status = err.response?.status;
      const msg = err.response?.data?.message || err.message || 'Failed to delete vehicle.';
      if (status === 409 || status === 400) {
        // Unsafe deletion: has linked records or in-transit
        setDeleteSafetyConflict({
          bus: deleteConfirmBus,
          reason: msg
        });
      } else {
        showToast(msg, 'error');
        setDeleteConfirmBus(null);
      }
    } finally {
      setDeletingBus(false);
    }
  };

  const handleDeactivateInstead = async () => {
    if (!deleteSafetyConflict?.bus) return;
    setDeletingBus(true);
    const bus = deleteSafetyConflict.bus;

    try {
      await api.patch(`/fleet/vehicles/${bus.id}/deactivate`);
      showToast(`Vehicle ${bus.busNumber} marked as INACTIVE. Historical records preserved.`);
      setDeleteConfirmBus(null);
      setDeleteSafetyConflict(null);
      await loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to deactivate bus.';
      showToast(msg, 'error');
    } finally {
      setDeletingBus(false);
    }
  };

  // Status badge styling
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'IN_TRANSIT':
        return (
          <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded font-extrabold text-[10px] inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
            IN_TRANSIT
          </span>
        );
      case 'AT_DEPOT':
        return (
          <span className="bg-blue-100 text-blue-800 border border-blue-300 px-2 py-0.5 rounded font-bold text-[10px]">
            AT_DEPOT
          </span>
        );
      case 'MAINTENANCE':
        return (
          <span className="bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded font-bold text-[10px]">
            MAINTENANCE
          </span>
        );
      case 'INACTIVE':
      case 'OFF_DUTY':
        return (
          <span className="bg-rose-100 text-rose-800 border border-rose-300 px-2 py-0.5 rounded font-bold text-[10px]">
            INACTIVE
          </span>
        );
      default:
        return (
          <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-bold text-[10px]">
            {status}
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-28 text-gray-500 space-y-3">
        <RefreshCw className="h-8 w-8 text-red-600 animate-spin" />
        <p className="text-sm font-semibold">Loading Tasgaon Fleet Inventory…</p>
      </div>
    );
  }

  // Count summaries
  const atDepotCount = buses.filter(b => b.status === 'AT_DEPOT').length;
  const inTransitCount = buses.filter(b => b.status === 'IN_TRANSIT').length;
  const maintenanceCount = buses.filter(b => b.status === 'MAINTENANCE').length;
  const inactiveCount = buses.filter(b => b.status === 'INACTIVE' || b.status === 'OFF_DUTY').length;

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

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-red-100 text-red-800 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded tracking-wide">
              MSRTC Tasgaon Depot
            </span>
            <span className="text-gray-400 text-xs">•</span>
            <span className="text-xs text-gray-500 font-medium">Sangli Division</span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight mt-1 flex items-center gap-2">
            <Bus className="h-6 w-6 text-red-700" /> Depot Fleet Vehicles &amp; Route Assignment
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage official depot buses, allocate operational routes, and control vehicle lifecycle statuses.
          </p>
        </div>
        <button
          onClick={loadData}
          className="self-start md:self-auto flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 bg-white border border-gray-200 px-3 py-2 rounded-xl shadow-xs hover:bg-gray-50 transition"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Fleet
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Total Fleet</span>
          <p className="text-2xl font-black text-gray-900 mt-1">{buses.length}</p>
          <span className="text-[10px] text-gray-400">Depot vehicles</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-blue-200 shadow-xs bg-gradient-to-br from-blue-50/40 to-white">
          <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">At Depot</span>
          <p className="text-2xl font-black text-blue-900 mt-1">{atDepotCount}</p>
          <span className="text-[10px] text-blue-600 font-medium">Standby / Ready</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-emerald-200 shadow-xs bg-gradient-to-br from-emerald-50/40 to-white">
          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">In Transit</span>
          <p className="text-2xl font-black text-emerald-900 mt-1">{inTransitCount}</p>
          <span className="text-[10px] text-emerald-600 font-medium">On active route</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-amber-200 shadow-xs bg-gradient-to-br from-amber-50/40 to-white">
          <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Maintenance</span>
          <p className="text-2xl font-black text-amber-900 mt-1">{maintenanceCount}</p>
          <span className="text-[10px] text-amber-600 font-medium">Workshop repairs</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-rose-200 shadow-xs bg-gradient-to-br from-rose-50/40 to-white">
          <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">Inactive</span>
          <p className="text-2xl font-black text-rose-900 mt-1">{inactiveCount}</p>
          <span className="text-[10px] text-rose-600 font-medium">Decommissioned</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Fleet Vehicles Table */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Bus className="h-4 w-4 text-red-600" /> Fleet Vehicles ({buses.length})
              </h2>
              <span className="text-[11px] text-gray-400">Official Tasgaon Depot Roster</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th className="p-3">Bus Registration</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Seats</th>
                    <th className="p-3">Assigned Route</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {buses.map(b => {
                    const assignedRouteName = b.routeName || b.currentRoute?.routeName;

                    return (
                      <tr key={b.id} className="hover:bg-gray-50/80 transition">
                        <td className="p-3">
                          <span className="font-mono font-extrabold text-gray-900 bg-gray-100 px-2 py-0.5 rounded text-xs">
                            {b.busNumber}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="bg-gray-100 px-2 py-0.5 rounded text-[10px] font-semibold text-gray-700">
                            {b.busType}
                          </span>
                        </td>
                        <td className="p-3 font-semibold text-gray-600">
                          {b.totalSeats} seats
                        </td>
                        <td className="p-3">
                          {assignedRouteName ? (
                            <div className="flex items-center gap-1.5 text-blue-900 font-semibold bg-blue-50/80 border border-blue-200 px-2.5 py-1 rounded-xl max-w-xs">
                              <RouteIcon className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
                              <span className="truncate" title={assignedRouteName}>
                                {assignedRouteName}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic font-medium">Unassigned</span>
                          )}
                        </td>
                        <td className="p-3">
                          {renderStatusBadge(b.status)}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenAssignRoute(b)}
                              className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-[11px] transition flex items-center gap-1"
                              title="Assign or change route"
                            >
                              <Compass className="h-3 w-3" />
                              <span>{assignedRouteName ? 'Change Route' : 'Assign Route'}</span>
                            </button>
                            <button
                              onClick={() => handleOpenEdit(b)}
                              className="p-1.5 text-gray-500 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition"
                              title="Edit bus details"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenDelete(b)}
                              className="p-1.5 text-gray-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                              title="Delete vehicle"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {buses.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-gray-400 text-xs">
                        No fleet vehicles found in depot database.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Register New Bus Form */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <div className="border-b pb-3">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Plus className="h-4 w-4 text-red-600" /> Register New Bus
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Adds an official vehicle to Tasgaon fleet inventory
            </p>
          </div>

          {createError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
              <span>{createError}</span>
            </div>
          )}

          <form onSubmit={handleCreateBus} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider text-[10px] mb-1">
                Bus Registration Number *
              </label>
              <input
                type="text"
                required
                value={busNumber}
                onChange={(e) => setBusNumber(e.target.value)}
                placeholder="e.g. MH-10-AZ-1003"
                className="w-full border border-gray-300 rounded-xl p-2.5 text-xs font-mono uppercase focus:ring-2 focus:ring-red-600 focus:outline-none"
              />
              <span className="text-[10px] text-gray-400 mt-0.5 block">Unique official vehicle number</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider text-[10px] mb-1">
                  Bus Type *
                </label>
                <select
                  value={busType}
                  onChange={(e) => setBusType(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none bg-white font-medium"
                >
                  <option value="ORDINARY">ORDINARY (Standard)</option>
                  <option value="EXPRESS">EXPRESS (Fast Service)</option>
                  <option value="ELECTRIC">ELECTRIC (E-Bus)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider text-[10px] mb-1">
                  Seat Capacity *
                </label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  required
                  value={totalSeats}
                  onChange={(e) => setTotalSeats(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs font-mono focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider text-[10px] mb-1">
                Initial Operational Route
              </label>
              <select
                value={currentRouteId}
                onChange={(e) => setCurrentRouteId(e.target.value)}
                className="w-full border border-gray-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none bg-white"
              >
                <option value="">-- Unassigned (Stationary at Depot) --</option>
                {routes.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.routeCode}: {r.routeName}
                  </option>
                ))}
              </select>
              <span className="text-[10px] text-gray-400 mt-0.5 block">
                Can be assigned or changed anytime.
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-900 text-[11px] space-y-0.5">
              <span className="font-bold block">Status Assignment Policy:</span>
              <span>New vehicles normally start in <strong>AT_DEPOT</strong> status awaiting driver &amp; conductor shift scheduling.</span>
            </div>

            <button
              type="submit"
              disabled={creatingBus}
              className="w-full bg-red-700 hover:bg-red-800 text-white font-bold py-2.5 rounded-xl shadow transition disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              {creatingBus ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Registering Vehicle…</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Register Bus to Fleet</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* ── MODAL 1: Assign / Change Route Modal ───────────────────────────── */}
      {assignRouteModalBus && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                  <Compass className="h-4 w-4 text-blue-600" /> Route Allocation: {assignRouteModalBus.busNumber}
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Assign or modify the active route for this vehicle
                </p>
              </div>
              <button onClick={() => setAssignRouteModalBus(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRouteAssignment} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Select Route</label>
                <select
                  value={selectedRouteId}
                  onChange={(e) => setSelectedRouteId(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium"
                >
                  <option value="">-- Unassigned (Remove Route Assignment) --</option>
                  {routes.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.routeCode}: {r.routeName}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-gray-400 mt-1 block">
                  Selecting Unassigned clears the route allocation.
                </span>
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setAssignRouteModalBus(null)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2.5 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRouteAssignment}
                  className="flex-1 bg-blue-700 hover:bg-blue-800 text-white font-bold py-2.5 rounded-xl transition disabled:opacity-60 flex items-center justify-center gap-1"
                >
                  {savingRouteAssignment ? 'Saving…' : 'Save Route Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 2: Edit Vehicle Modal ────────────────────────────────────── */}
      {editingBus && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <Edit3 className="h-4 w-4 text-purple-600" /> Edit Vehicle: {editingBus.busNumber}
              </h3>
              <button onClick={() => setEditingBus(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider text-[10px] mb-1">
                  Bus Registration Number *
                </label>
                <input
                  type="text"
                  required
                  value={editBusNumber}
                  onChange={(e) => setEditBusNumber(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs font-mono uppercase focus:ring-2 focus:ring-purple-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider text-[10px] mb-1">
                    Bus Type *
                  </label>
                  <select
                    value={editBusType}
                    onChange={(e) => setEditBusType(e.target.value)}
                    className="w-full border border-gray-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-purple-600 focus:outline-none bg-white font-medium"
                  >
                    <option value="ORDINARY">ORDINARY</option>
                    <option value="EXPRESS">EXPRESS</option>
                    <option value="ELECTRIC">ELECTRIC</option>
                    {/* Include legacy if already set */}
                    {editBusType === 'SEMI_LUXURY' && <option value="SEMI_LUXURY">SEMI_LUXURY (Legacy)</option>}
                    {editBusType === 'STUDENT_SPECIAL' && <option value="STUDENT_SPECIAL">STUDENT_SPECIAL (Legacy)</option>}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider text-[10px] mb-1">
                    Seat Capacity *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    required
                    value={editTotalSeats}
                    onChange={(e) => setEditTotalSeats(e.target.value)}
                    className="w-full border border-gray-300 rounded-xl p-2.5 text-xs font-mono focus:ring-2 focus:ring-purple-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider text-[10px] mb-1">
                  Vehicle Status *
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-purple-600 focus:outline-none bg-white font-medium"
                >
                  <option value="AT_DEPOT">AT_DEPOT (Parked at depot)</option>
                  <option value="IN_TRANSIT">IN_TRANSIT (On live trip)</option>
                  <option value="MAINTENANCE">MAINTENANCE (Workshop inspection)</option>
                  <option value="INACTIVE">INACTIVE (Deactivated / Retired)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider text-[10px] mb-1">
                  Assigned Route
                </label>
                <select
                  value={editRouteId}
                  onChange={(e) => setEditRouteId(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-purple-600 focus:outline-none bg-white"
                >
                  <option value="">-- Unassigned --</option>
                  {routes.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.routeCode}: {r.routeName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingBus(null)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2.5 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex-1 bg-purple-700 hover:bg-purple-800 text-white font-bold py-2.5 rounded-xl transition disabled:opacity-60"
                >
                  {savingEdit ? 'Updating…' : 'Update Vehicle Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 3: Delete / Deactivate Safety Dialog ──────────────────────── */}
      {deleteConfirmBus && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                {deleteSafetyConflict ? 'Unsafe Deletion: Linked Operational Records' : 'Confirm Vehicle Deletion'}
              </h3>
              <button
                onClick={() => { setDeleteConfirmBus(null); setDeleteSafetyConflict(null); }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!deleteSafetyConflict ? (
              <div className="space-y-3 text-xs text-gray-600">
                <p>
                  Are you sure you want to delete bus <strong className="font-mono text-gray-900">{deleteConfirmBus.busNumber}</strong>?
                </p>
                <p className="text-[11px] text-gray-500 bg-gray-50 p-2.5 rounded-xl border border-gray-200">
                  This action permanently removes the vehicle from the depot database. The system will verify that no active conductor duties, tickets, or trip history are linked.
                </p>

                <div className="flex gap-2 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmBus(null)}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2.5 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deletingBus}
                    onClick={handleExecuteDelete}
                    className="flex-1 bg-rose-700 hover:bg-rose-800 text-white font-bold py-2.5 rounded-xl transition disabled:opacity-60 flex items-center justify-center gap-1.5"
                  >
                    {deletingBus ? 'Checking…' : 'Delete Vehicle'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5 text-xs">
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 space-y-1">
                  <span className="font-bold flex items-center gap-1 text-[11px]">
                    <AlertCircle className="h-3.5 w-3.5 text-rose-600 flex-shrink-0" /> Cannot Delete Active Fleet Vehicle
                  </span>
                  <p className="text-[11px] leading-relaxed">
                    {deleteSafetyConflict.reason}
                  </p>
                </div>

                <p className="text-gray-600 text-[11px]">
                  Deleting this vehicle would break foreign-key relationships and compromise passenger trip audits. You can safely <strong>deactivate</strong> the vehicle instead so it cannot be assigned to new duties while preserving complete history.
                </p>

                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => { setDeleteConfirmBus(null); setDeleteSafetyConflict(null); }}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2.5 rounded-xl transition"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={deletingBus}
                    onClick={handleDeactivateInstead}
                    className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 rounded-xl transition disabled:opacity-60 flex items-center justify-center gap-1.5"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{deletingBus ? 'Deactivating…' : 'Deactivate Vehicle Instead'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBusesPage;
