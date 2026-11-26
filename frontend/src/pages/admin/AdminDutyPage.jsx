import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { 
  UserCheck, 
  CheckCircle, 
  Clock, 
  Users, 
  KeyRound, 
  Edit3, 
  ShieldAlert, 
  Power, 
  History, 
  X, 
  AlertCircle,
  Bus,
  Search
} from 'lucide-react';

const AdminDutyPage = () => {
  const [activeTab, setActiveTab] = useState('accounts'); // 'accounts' | 'allocate' | 'roster'

  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [conductors, setConductors] = useState([]);
  const [dutyList, setDutyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageError, setMessageError] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'
  const [rosterSearchQuery, setRosterSearchQuery] = useState('');
  const [rosterDateFilter, setRosterDateFilter] = useState('');

  // Allocation Form State
  const [conductorId, setConductorId] = useState('');
  const [busId, setBusId] = useState('');
  const [routeId, setRouteId] = useState('');
  const [shift, setShift] = useState('MORNING');
  const [assignedDate, setAssignedDate] = useState(new Date().toISOString().split('T')[0]);

  // Modal States
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [accountForm, setAccountForm] = useState({
    fullName: '',
    employeeId: '',
    username: '',
    phoneNumber: '',
    email: '',
    busId: '',
    routeId: '',
    shift: 'MORNING',
    dutyDate: new Date().toISOString().split('T')[0],
    isActive: true
  });
  const [accountFormError, setAccountFormError] = useState('');
  const [accountFormSubmitting, setAccountFormSubmitting] = useState(false);

  // Password Reset Modal
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetTargetConductor, setResetTargetConductor] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  // Duty History Modal
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyTargetConductor, setHistoryTargetConductor] = useState(null);
  const [conductorHistory, setConductorHistory] = useState([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [bRes, rRes, cRes, aRes] = await Promise.all([
        api.get('/transit/buses'),
        api.get('/transit/routes'),
        api.get('/admin/conductors'),
        api.get('/admin/conductors/assignments')
      ]);
      const busData = bRes.data || [];
      const routeData = rRes.data || [];
      const condData = cRes.data || [];
      setBuses(busData);
      setRoutes(routeData);
      setConductors(condData);
      setDutyList(aRes.data || []);

      if (busData.length > 0 && !busId) setBusId(busData[0].id);
      if (routeData.length > 0 && !routeId) setRouteId(routeData[0].id);

      // Only default conductorId to an ACTIVE conductor
      const activeConds = condData.filter(c => c.isActive !== false);
      if (activeConds.length > 0) {
        if (!conductorId || !activeConds.some(c => c.id === Number(conductorId))) {
          setConductorId(activeConds[0].id);
        }
      } else {
        setConductorId('');
      }
    } catch (err) {
      console.error('Failed to load roster data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAssign = async (e) => {
    e.preventDefault();
    setMessage('');
    setMessageError(false);

    if (!conductorId) {
      setMessage('Please select an active conductor.');
      setMessageError(true);
      return;
    }
    if (!busId) {
      setMessage('Please select an available bus.');
      setMessageError(true);
      return;
    }
    if (!routeId) {
      setMessage('Please select an active route.');
      setMessageError(true);
      return;
    }

    setAssigning(true);
    try {
      const res = await api.post('/admin/conductors/assign', {
        conductor: { id: Number(conductorId) },
        bus: { id: Number(busId) },
        route: { id: Number(routeId) },
        shift,
        assignedDate,
        status: 'ACTIVE'
      });
      const assignedConductorName = res.data?.conductor?.fullName || 'Conductor';
      const assignedBusNum = res.data?.bus?.busNumber || 'Bus';
      setMessage(`Conductor duty successfully allocated to ${assignedConductorName} on ${assignedBusNum} (${shift})!`);
      setMessageError(false);
      await loadData();
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to assign conductor duty';
      setMessage(errMsg);
      setMessageError(true);
    } finally {
      setAssigning(false);
    }
  };

  const openEditModal = (conductor) => {
    setEditingId(conductor.id);
    setAccountForm({
      fullName: conductor.fullName || '',
      employeeId: conductor.employeeId || '',
      username: conductor.username || '',
      phoneNumber: conductor.phoneNumber || '',
      email: conductor.email || '',
      busId: conductor.currentBusId || (buses.length > 0 ? buses[0].id : ''),
      routeId: conductor.currentRouteId || (routes.length > 0 ? routes[0].id : ''),
      shift: conductor.currentShift || 'MORNING',
      dutyDate: conductor.currentDutyDate || new Date().toISOString().split('T')[0],
      isActive: conductor.isActive !== false
    });
    setAccountFormError('');
    setShowAccountModal(true);
  };

  const handleAccountSubmit = async (e) => {
    e.preventDefault();
    setAccountFormError('');
    setAccountFormSubmitting(true);

    try {
      const payload = {
        fullName: accountForm.fullName,
        employeeId: accountForm.employeeId,
        username: accountForm.username,
        phoneNumber: accountForm.phoneNumber,
        email: accountForm.email,
        busId: accountForm.busId ? Number(accountForm.busId) : null,
        routeId: accountForm.routeId ? Number(accountForm.routeId) : null,
        dutyDate: accountForm.dutyDate || null,
        shift: accountForm.shift || null,
        isActive: accountForm.isActive
      };

      await api.put(`/admin/conductors/${editingId}`, payload);

      setShowAccountModal(false);
      loadData();
    } catch (err) {
      setAccountFormError(err.response?.data?.message || err.message || 'Operation failed');
    } finally {
      setAccountFormSubmitting(false);
    }
  };

  const handleToggleStatus = async (conductor) => {
    try {
      const newStatus = !conductor.isActive;
      await api.patch(`/admin/conductors/${conductor.id}/status?active=${newStatus}`);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const openResetPasswordModal = (conductor) => {
    setResetTargetConductor(conductor);
    setNewPassword('');
    setResetError('');
    setResetSuccess('');
    setShowResetModal(true);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess('');
    if (!newPassword || newPassword.length < 6) {
      setResetError('New password must be at least 6 characters');
      return;
    }
    try {
      await api.post(`/admin/conductors/${resetTargetConductor.id}/reset-password`, {
        newPassword
      });
      setResetSuccess('Password reset successfully!');
      setTimeout(() => setShowResetModal(false), 1200);
    } catch (err) {
      setResetError(err.response?.data?.message || 'Failed to reset password');
    }
  };

  const openHistoryModal = async (conductor) => {
    setHistoryTargetConductor(conductor);
    setShowHistoryModal(true);
    setConductorHistory([]);
    try {
      const res = await api.get(`/admin/conductors/${conductor.id}/duties`);
      setConductorHistory(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const totalCount = conductors.length;
  const activeCount = conductors.filter(c => c.isActive !== false).length;
  const inactiveCount = conductors.filter(c => c.isActive === false).length;

  const filteredConductors = conductors.filter(c => {
    // 1. Status filter
    if (statusFilter === 'ACTIVE' && c.isActive === false) return false;
    if (statusFilter === 'INACTIVE' && c.isActive !== false) return false;

    // 2. Search query filter
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.fullName?.toLowerCase().includes(q) ||
      c.employeeId?.toLowerCase().includes(q) ||
      c.username?.toLowerCase().includes(q) ||
      c.phoneNumber?.includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.currentBusNumber?.toLowerCase().includes(q) ||
      c.currentRouteName?.toLowerCase().includes(q)
    );
  });

  const filteredRoster = dutyList.filter(d => {
    if (rosterDateFilter && d.assignedDate !== rosterDateFilter) {
      return false;
    }
    if (!rosterSearchQuery.trim()) return true;
    const q = rosterSearchQuery.toLowerCase();
    return (
      d.conductor?.fullName?.toLowerCase().includes(q) ||
      d.conductor?.employeeId?.toLowerCase().includes(q) ||
      d.conductor?.username?.toLowerCase().includes(q) ||
      d.bus?.busNumber?.toLowerCase().includes(q) ||
      d.route?.routeName?.toLowerCase().includes(q) ||
      d.route?.routeCode?.toLowerCase().includes(q) ||
      d.shift?.toLowerCase().includes(q) ||
      d.status?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red-700">Depot Operations</span>
          <h1 className="text-2xl font-bold text-gray-900 mt-0.5">Conductor Roster & Account Management</h1>
          <p className="text-xs text-gray-500">
            Manage conductor accounts, allocate daily bus/route duties, and view verification history
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-6 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('accounts')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'accounts'
              ? 'border-red-700 text-red-700'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Users className="h-4 w-4" /> Conductor Accounts ({conductors.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('allocate')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'allocate'
              ? 'border-red-700 text-red-700'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <UserCheck className="h-4 w-4" /> Allocate Shift & Bus
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('roster')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'roster'
              ? 'border-red-700 text-red-700'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Clock className="h-4 w-4" /> Duty Roster Log ({dutyList.length})
        </button>
      </div>

      {loading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-xs text-gray-500 flex items-center justify-center gap-2 shadow-sm">
          <Clock className="h-4 w-4 animate-spin text-red-600" />
          <span>Synchronizing depot conductors and duty roster with MySQL database...</span>
        </div>
      )}

      {/* TAB 1: Conductor Accounts Table */}
      {activeTab === 'accounts' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gray-50/50">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-gray-500 mr-1">Status:</span>
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  statusFilter === 'ALL'
                    ? 'bg-gray-900 text-white shadow-sm'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
                }`}
              >
                All <span className="opacity-80 text-[10px]">({totalCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('ACTIVE')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  statusFilter === 'ACTIVE'
                    ? 'bg-green-700 text-white shadow-sm'
                    : 'bg-green-50 text-green-800 border border-green-200 hover:bg-green-100'
                }`}
              >
                Active <span className="opacity-80 text-[10px]">({activeCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('INACTIVE')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  statusFilter === 'INACTIVE'
                    ? 'bg-red-700 text-white shadow-sm'
                    : 'bg-red-50 text-red-800 border border-red-200 hover:bg-red-100'
                }`}
              >
                Inactive <span className="opacity-80 text-[10px]">({inactiveCount})</span>
              </button>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="h-4 w-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search Employee ID, Name..."
                className="w-full pl-9 pr-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                <tr>
                  <th className="p-3">Employee ID</th>
                  <th className="p-3">Name & Username</th>
                  <th className="p-3">Contact</th>
                  <th className="p-3">Current Assignment</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredConductors.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-6 text-center text-gray-400">
                      No conductors found. Conductors can register their own accounts from the Sign In page.
                    </td>
                  </tr>
                ) : (
                  filteredConductors.map(c => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="p-3 font-mono font-bold text-red-700">
                        {c.employeeId ? (
                          <span className="bg-yellow-100 text-yellow-900 px-2 py-0.5 rounded font-black text-[11px]">
                            {c.employeeId}
                          </span>
                        ) : (
                          <span className="text-gray-400">N/A</span>
                        )}
                      </td>
                      <td className="p-3">
                        <p className="font-bold text-gray-900">{c.fullName}</p>
                        <p className="text-[11px] text-gray-500 font-mono">@{c.username || 'unassigned'}</p>
                      </td>
                      <td className="p-3">
                        <p className="text-gray-700">{c.phoneNumber}</p>
                        <p className="text-[11px] text-gray-400">{c.email}</p>
                      </td>
                      <td className="p-3">
                        {c.currentBusNumber ? (
                          <div>
                            <span className="font-mono font-bold text-red-700 text-xs">{c.currentBusNumber}</span>
                            <p className="text-[11px] text-gray-600 truncate max-w-[180px]">{c.currentRouteName}</p>
                            <span className="text-[10px] text-gray-400 block">{c.currentShift} SHIFT</span>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">No duty active</span>
                        )}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          c.isActive !== false ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {c.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            title="Edit Conductor"
                            className="p-1.5 text-gray-600 hover:text-red-700 hover:bg-gray-100 rounded-lg transition"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openResetPasswordModal(c)}
                            title="Reset Password"
                            className="p-1.5 text-gray-600 hover:text-yellow-700 hover:bg-yellow-50 rounded-lg transition"
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openHistoryModal(c)}
                            title="Duty History"
                            className="p-1.5 text-gray-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(c)}
                            title={c.isActive !== false ? 'Deactivate Account' : 'Activate Account'}
                            className={`p-1.5 rounded-lg transition ${
                              c.isActive !== false
                                ? 'text-red-600 hover:bg-red-50'
                                : 'text-green-600 hover:bg-green-50'
                            }`}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Allocate Daily Shift Form */}
      {activeTab === 'allocate' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4 max-w-3xl">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2 border-b pb-3">
            <UserCheck className="h-5 w-5 text-red-600" /> Allocate Shift to Conductor
          </h2>

          <form onSubmit={handleAssign} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Select Conductor (Active Only)
                </label>
                <select
                  value={conductorId}
                  onChange={(e) => setConductorId(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                  required
                >
                  {conductors.filter(c => c.isActive !== false).length === 0 ? (
                    <option value="">No Active Conductors Available</option>
                  ) : (
                    conductors
                      .filter(c => c.isActive !== false)
                      .map(c => (
                        <option key={c.id} value={c.id}>
                          {c.employeeId ? `[${c.employeeId}] ` : ''}{c.fullName} ({c.phoneNumber})
                        </option>
                      ))
                  )}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Duty Date
                </label>
                <input
                  type="date"
                  required
                  value={assignedDate}
                  onChange={(e) => setAssignedDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Assigned Bus
                </label>
                <select
                  value={busId}
                  onChange={(e) => setBusId(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                >
                  {buses.map(b => (
                    <option key={b.id} value={b.id}>{b.busNumber} ({b.busType})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Assigned Route
                </label>
                <select
                  value={routeId}
                  onChange={(e) => setRouteId(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                >
                  {routes.map(r => (
                    <option key={r.id} value={r.id}>{r.routeCode}: {r.routeName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Shift Time
                </label>
                <select
                  value={shift}
                  onChange={(e) => setShift(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                >
                  <option value="MORNING">Morning Shift (06:00 - 14:00)</option>
                  <option value="EVENING">Evening Shift (14:00 - 22:00)</option>
                  <option value="FULL_DAY">Full Day Duty</option>
                </select>
              </div>
            </div>

            {message && (
              <div className={`p-3 rounded-lg text-xs font-semibold flex items-center gap-2 ${
                !messageError
                  ? 'bg-green-50 text-green-800 border border-green-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}>
                {!messageError ? (
                  <CheckCircle className="h-4 w-4 shrink-0 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                )}
                <span>{message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={assigning || conductors.filter(c => c.isActive !== false).length === 0}
              className="w-full bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-bold py-3 rounded-lg shadow transition flex items-center justify-center gap-2"
            >
              {assigning ? (
                <>
                  <Clock className="h-4 w-4 animate-spin" /> Allocating Duty...
                </>
              ) : (
                'Assign Duty to Conductor'
              )}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: Conductor Duty Roster */}
      {activeTab === 'roster' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Clock className="h-5 w-5 text-red-600" /> Active Conductor Duty Roster ({filteredRoster.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-4 w-4 text-gray-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={rosterSearchQuery}
                  onChange={e => setRosterSearchQuery(e.target.value)}
                  placeholder="Search Conductor, Bus, Route..."
                  className="pl-8 pr-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-red-600 focus:outline-none w-48 sm:w-60"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={rosterDateFilter}
                  onChange={e => setRosterDateFilter(e.target.value)}
                  title="Filter duty by date"
                  className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
                {rosterDateFilter && (
                  <button
                    type="button"
                    onClick={() => setRosterDateFilter('')}
                    className="text-xs text-red-600 hover:text-red-800 font-semibold px-1"
                  >
                    Clear
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={loadData}
                title="Refresh Roster from Database"
                className="p-1.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition"
              >
                <Clock className="h-4 w-4" />
              </button>
            </div>
          </div>

          {filteredRoster.length === 0 ? (
            <p className="text-xs text-gray-400 py-6 text-center">
              {dutyList.length === 0
                ? 'No duty assignments recorded in database yet.'
                : 'No duty assignments match the search query or date filter.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                  <tr>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5">Conductor</th>
                    <th className="p-2.5">Bus Number</th>
                    <th className="p-2.5">Route</th>
                    <th className="p-2.5">Shift</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredRoster.map(d => (
                    <tr key={d.id} className="hover:bg-gray-50">
                      <td className="p-2.5 font-medium text-gray-900">{d.assignedDate}</td>
                      <td className="p-2.5 text-gray-800 font-bold">
                        {d.conductor?.employeeId ? (
                          <span className="bg-yellow-100 text-yellow-900 px-1.5 py-0.5 rounded text-[10px] font-mono mr-1.5 font-bold">
                            {d.conductor.employeeId}
                          </span>
                        ) : null}
                        {d.conductor?.fullName || 'Conductor'}
                      </td>
                      <td className="p-2.5 font-mono font-bold text-red-700">{d.bus?.busNumber}</td>
                      <td className="p-2.5 text-gray-600">
                        <span className="font-semibold text-gray-800">{d.route?.routeCode}</span>: {d.route?.routeName}
                      </td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-800">
                          {d.shift}
                        </span>
                      </td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          d.status === 'ACTIVE'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {d.status || 'ACTIVE'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: Edit Conductor */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-red-600" />
                Edit Conductor Account
              </h3>
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {accountFormError && (
              <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{accountFormError}</span>
              </div>
            )}

            <form onSubmit={handleAccountSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={accountForm.fullName}
                  onChange={e => setAccountForm({ ...accountForm, fullName: e.target.value })}
                  placeholder="e.g. Suresh Patil"
                  className="w-full border border-gray-300 rounded-lg p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Employee ID * (Unique)
                  </label>
                  <input
                    type="text"
                    required
                    value={accountForm.employeeId}
                    onChange={e => setAccountForm({ ...accountForm, employeeId: e.target.value })}
                    placeholder="e.g. COND004"
                    className="w-full border border-gray-300 rounded-lg p-2 text-xs font-mono uppercase focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Username * (Unique)
                  </label>
                  <input
                    type="text"
                    required
                    value={accountForm.username}
                    onChange={e => setAccountForm({ ...accountForm, username: e.target.value })}
                    placeholder="e.g. cond004"
                    className="w-full border border-gray-300 rounded-lg p-2 text-xs font-mono lowercase focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={accountForm.phoneNumber}
                    onChange={e => setAccountForm({ ...accountForm, phoneNumber: e.target.value })}
                    placeholder="e.g. 9876543204"
                    className="w-full border border-gray-300 rounded-lg p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={accountForm.email}
                    onChange={e => setAccountForm({ ...accountForm, email: e.target.value })}
                    placeholder="cond004@tasgaonbus.com"
                    className="w-full border border-gray-300 rounded-lg p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-2">
                  Duty Assignment (Optional)
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Assigned Bus</label>
                    <select
                      value={accountForm.busId}
                      onChange={e => setAccountForm({ ...accountForm, busId: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg p-2 text-xs"
                    >
                      <option value="">-- No Bus --</option>
                      {buses.map(b => (
                        <option key={b.id} value={b.id}>{b.busNumber}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Assigned Route</label>
                    <select
                      value={accountForm.routeId}
                      onChange={e => setAccountForm({ ...accountForm, routeId: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg p-2 text-xs"
                    >
                      <option value="">-- No Route --</option>
                      {routes.map(r => (
                        <option key={r.id} value={r.id}>{r.routeCode}: {r.routeName}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Shift</label>
                    <select
                      value={accountForm.shift}
                      onChange={e => setAccountForm({ ...accountForm, shift: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg p-2 text-xs"
                    >
                      <option value="MORNING">Morning Shift</option>
                      <option value="EVENING">Evening Shift</option>
                      <option value="FULL_DAY">Full Day Duty</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Account Status</label>
                    <select
                      value={accountForm.isActive ? 'true' : 'false'}
                      onChange={e => setAccountForm({ ...accountForm, isActive: e.target.value === 'true' })}
                      className="w-full border border-gray-300 rounded-lg p-2 text-xs"
                    >
                      <option value="true">ACTIVE</option>
                      <option value="false">INACTIVE</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAccountModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={accountFormSubmitting}
                  className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg font-bold shadow transition"
                >
                  {accountFormSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Reset Password */}
      {showResetModal && resetTargetConductor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-yellow-600" /> Reset Password
              </h3>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Reset password for conductor <span className="font-bold text-gray-900">{resetTargetConductor.fullName}</span> ({resetTargetConductor.employeeId})
            </p>

            {resetError && (
              <div className="p-2.5 bg-red-50 text-red-700 rounded-lg text-xs">
                {resetError}
              </div>
            )}

            {resetSuccess && (
              <div className="p-2.5 bg-green-50 text-green-800 rounded-lg text-xs font-semibold">
                {resetSuccess}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full border border-gray-300 rounded-lg p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-yellow-500 hover:bg-yellow-600 text-gray-950 font-bold rounded-lg shadow"
                >
                  Save New Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Duty History */}
      {showHistoryModal && historyTargetConductor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                  <History className="h-4 w-4 text-blue-600" /> Duty History: {historyTargetConductor.fullName}
                </h3>
                <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                  ID: {historyTargetConductor.employeeId} • @{historyTargetConductor.username}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {conductorHistory.length === 0 ? (
              <p className="text-xs text-gray-400 py-6 text-center">No previous duty assignments found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                    <tr>
                      <th className="p-2">Date</th>
                      <th className="p-2">Bus</th>
                      <th className="p-2">Route</th>
                      <th className="p-2">Shift</th>
                      <th className="p-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {conductorHistory.map(h => (
                      <tr key={h.id}>
                        <td className="p-2 font-medium">{h.assignedDate}</td>
                        <td className="p-2 font-mono font-bold text-red-700">{h.bus?.busNumber}</td>
                        <td className="p-2 text-gray-600">{h.route?.routeCode}</td>
                        <td className="p-2">{h.shift}</td>
                        <td className="p-2">
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-green-100 text-green-800">
                            {h.status || 'ACTIVE'}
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
      )}
    </div>
  );
};

export default AdminDutyPage;
