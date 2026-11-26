import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import TasgaonLiveMap from '../../components/maps/TasgaonLiveMap';
import {
  CreditCard,
  FileCheck,
  Users,
  Bus,
  MapPin,
  TrendingUp,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Compass,
  Radio
} from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard/stats')
      .then(res => setStats(res.data))
      .catch(err => console.error('Stats error', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-red-800 via-red-700 to-red-900 text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs text-yellow-300 font-bold uppercase tracking-wider">
            Administrative Operations Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">Tasgaon Depot Command Center</h1>
          <p className="text-red-100 text-xs sm:text-sm mt-1">
            Real-time Taluka transit monitoring, pass verification analytics, and fleet allocations
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to="/admin/applications"
            className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-lg shadow transition flex items-center gap-1.5"
          >
            <FileCheck className="h-4 w-4" /> Review Applications
          </Link>
          <Link
            to="/live-map"
            className="bg-white/10 hover:bg-white/20 text-white border border-white/30 text-xs sm:text-sm font-medium px-4 py-2.5 rounded-lg transition flex items-center gap-1.5"
          >
            <MapPin className="h-4 w-4 text-yellow-300" /> Live Fleet Map
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-red-100 text-red-700">
            <CreditCard className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase font-semibold">Total Revenue</p>
            <p className="text-2xl font-black text-gray-900">
              ₹{stats ? Number(stats.totalRevenue).toLocaleString('en-IN') : '0'}
            </p>
            <span className="text-[10px] text-green-600 font-bold">Concession Pass Fees</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-green-100 text-green-700">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase font-semibold">Active Digital Passes</p>
            <p className="text-2xl font-black text-green-700">{stats?.activePasses || 0}</p>
            <span className="text-[10px] text-gray-400">Total Issued: {stats?.totalPassesIssued || 0}</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-amber-100 text-amber-700">
            <FileCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase font-semibold">Pending Approvals</p>
            <p className="text-2xl font-black text-amber-600">{stats?.pendingApplications || 0}</p>
            <Link to="/admin/applications" className="text-[10px] text-red-700 font-bold hover:underline block">
              Review Queue →
            </Link>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-blue-100 text-blue-700">
            <Bus className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase font-semibold">Active Fleet on Road</p>
            <p className="text-2xl font-black text-blue-700">{stats?.activeBusesOnRoute || 0}</p>
            <span className="text-[10px] text-gray-400">Total Buses: {stats?.totalBuses || 0}</span>
          </div>
        </div>
      </div>

      {/* Live Fleet GPS Command Map */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Radio className="h-5 w-5 text-red-600 animate-pulse" />
              <h2 className="text-base font-extrabold text-gray-900">
                Depot Fleet Real-Time Live Tracking
              </h2>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Live GPS telemetry received from on-duty conductors across Tasgaon Taluka road network
            </p>
          </div>

          <Link
            to="/live-map"
            className="text-xs font-bold text-red-700 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 self-start sm:self-auto"
          >
            <span>Open Fullscreen Map</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <TasgaonLiveMap height="480px" />
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-red-100 text-red-700 flex items-center justify-center mb-3">
              <FileCheck className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-base text-gray-900">Pass Verification Workflow</h3>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Verify student IDs, bonafide certificates, and Aadhar uploads. Approve or reject with recorded remarks.
            </p>
          </div>
          <Link
            to="/admin/applications"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-red-700 hover:text-red-900"
          >
            Manage Applications <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-yellow-100 text-yellow-800 flex items-center justify-center mb-3">
              <Compass className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-base text-gray-900">Routes & Halts Management</h3>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Maintain Tasgaon Taluka village stops, route sequences, and standard fare stages.
            </p>
          </div>
          <Link
            to="/admin/routes"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-red-700 hover:text-red-900"
          >
            View Routes & Stops <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
              <Bus className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-base text-gray-900">Conductor Duty Allocation</h3>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Assign conductors to specific buses and daily routes for QR scanning and GPS broadcasting.
            </p>
          </div>
          <Link
            to="/admin/duty"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-red-700 hover:text-red-900"
          >
            Manage Shift Duties <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
