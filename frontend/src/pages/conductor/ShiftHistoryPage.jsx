import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { History, ShieldCheck, AlertTriangle, ArrowRight, ArrowLeft, RefreshCw } from 'lucide-react';

/** Format an ISO-8601 timestamp (LocalDateTime from backend) into readable IST string. */
const formatTimestamp = (ts) => {
  if (!ts) return '—';
  try {
    // TravelRecord.tripTime is LocalDateTime (e.g. "2026-11-01T10:30:45") — no TZ suffix.
    // We treat it as IST (Asia/Kolkata) since the backend always works in IST.
    const dt = new Date(ts + (ts.includes('+') || ts.includes('Z') ? '' : '+05:30'));
    if (isNaN(dt.getTime())) return '—';
    return dt.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '—';
  }
};

const ShiftHistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL'); // ALL | OUTWARD | RETURN | VALID | REJECTED

  useEffect(() => {
    api.get('/conductor/verifications')
      .then(res => setHistory(res.data || []))
      .catch(err => console.error('Failed to load scan history', err))
      .finally(() => setLoading(false));
  }, []);

  const refresh = () => {
    setLoading(true);
    api.get('/conductor/verifications')
      .then(res => setHistory(res.data || []))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  const filtered = history.filter(item => {
    if (filter === 'OUTWARD') return item.tripType === 'OUTWARD';
    if (filter === 'RETURN') return item.tripType === 'RETURN';
    if (filter === 'VALID') return item.scanStatus === 'TRIP_ALLOWED' || item.scanStatus === 'VALID';
    if (filter === 'REJECTED') return item.scanStatus !== 'TRIP_ALLOWED' && item.scanStatus !== 'VALID';
    return true;
  });

  const getResultBadge = (item) => {
    const status = item.scanStatus || '';
    const isValid = status === 'TRIP_ALLOWED' || status === 'VALID';
    const isDuplicate = status === 'DUPLICATE_SCAN';
    const isDirUsed = status === 'DIRECTION_ALREADY_SCANNED';
    return (
      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
        isValid ? 'bg-green-100 text-green-800' :
        isDuplicate ? 'bg-yellow-100 text-yellow-800' :
        isDirUsed ? 'bg-orange-100 text-orange-800' :
        'bg-red-100 text-red-800'
      }`}>
        {isValid ? 'VALID' : status.replace(/_/g, ' ')}
      </span>
    );
  };

  const getDirectionBadge = (tripType) => {
    if (!tripType) return <span className="text-gray-400 text-[10px]">—</span>;
    const isOutward = tripType === 'OUTWARD';
    return (
      <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded font-bold text-[10px] ${
        isOutward ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
      }`}>
        {isOutward ? <ArrowRight className="h-3 w-3" /> : <ArrowLeft className="h-3 w-3" />}
        {tripType}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red-700">
            Audit & Validation Logs
          </span>
          <h1 className="text-2xl font-bold text-gray-900 mt-0.5">My Pass Scan History</h1>
          <p className="text-xs text-gray-500">
            All digital passes scanned during your conductor shifts
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="self-start sm:self-auto flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-white border border-gray-200 px-3 py-2 rounded-xl shadow-xs hover:bg-gray-50 transition disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Scans', value: history.length, color: 'text-gray-900' },
          { label: 'Outward Trips', value: history.filter(h => h.tripType === 'OUTWARD').length, color: 'text-blue-700' },
          { label: 'Return Trips', value: history.filter(h => h.tripType === 'RETURN').length, color: 'text-purple-700' },
          { label: 'Valid Passes', value: history.filter(h => h.scanStatus === 'TRIP_ALLOWED' || h.scanStatus === 'VALID').length, color: 'text-green-700' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 px-4 py-3 shadow-xs">
            <p className="text-[10px] text-gray-500 uppercase font-semibold">{label}</p>
            <p className={`text-xl font-extrabold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['ALL', 'OUTWARD', 'RETURN', 'VALID', 'REJECTED'].map(f => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
              filter === f
                ? 'bg-red-700 text-white border-red-700'
                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-gray-400 text-xs">Loading scan history...</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            No verification scans recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] border-b">
                <tr>
                  <th className="p-3">Date & Time (IST)</th>
                  <th className="p-3">Pass Number</th>
                  <th className="p-3">Passenger</th>
                  <th className="p-3">Route</th>
                  <th className="p-3">Direction</th>
                  <th className="p-3">Result</th>
                  <th className="p-3">Bus</th>
                  <th className="p-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    {/* FIX: use tripTime (TravelRecord field), not scannedAt (PassVerification field) */}
                    <td className="p-3 text-gray-500 whitespace-nowrap">
                      {formatTimestamp(item.tripTime)}
                    </td>
                    <td className="p-3 font-mono font-bold text-red-700">
                      {item.pass?.passNumber || '—'}
                    </td>
                    <td className="p-3 font-semibold text-gray-800">
                      {item.pass?.passenger?.fullName || item.conductor?.fullName || '—'}
                    </td>
                    <td className="p-3 text-gray-500">
                      {item.route?.routeCode || item.pass?.route?.routeCode || '—'}
                    </td>
                    <td className="p-3">{getDirectionBadge(item.tripType)}</td>
                    {/* FIX: use scanStatus (TravelRecord field), not verificationResult (PassVerification field) */}
                    <td className="p-3">{getResultBadge(item)}</td>
                    <td className="p-3 font-mono text-gray-600">{item.bus?.busNumber || '—'}</td>
                    <td className="p-3 text-gray-500 max-w-xs truncate">{item.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShiftHistoryPage;
