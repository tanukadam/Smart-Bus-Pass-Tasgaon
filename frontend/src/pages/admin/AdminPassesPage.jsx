import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { CreditCard, QrCode, Search, ShieldCheck } from 'lucide-react';

const AdminPassesPage = () => {
  const [passes, setPasses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/passes')
      .then(res => setPasses(res.data || []))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = passes.filter(p =>
    p.passNumber.toLowerCase().includes(search.toLowerCase()) ||
    p.passenger?.fullName.toLowerCase().includes(search.toLowerCase()) ||
    p.route?.routeName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red-700">Audit & Control</span>
          <h1 className="text-2xl font-bold text-gray-900 mt-0.5">Master Digital Pass Registry</h1>
          <p className="text-xs text-gray-500">All issued digital passes with QR hashes and validity lifecycles</p>
        </div>

        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by pass # or passenger..."
            className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-xs w-64 focus:ring-2 focus:ring-red-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading pass registry...</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">No passes found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                <tr>
                  <th className="p-3">Pass Number</th>
                  <th className="p-3">QR Barcode</th>
                  <th className="p-3">Passenger</th>
                  <th className="p-3">Route</th>
                  <th className="p-3">Halts</th>
                  <th className="p-3">Validity</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="p-3 font-mono font-bold text-red-700">{p.passNumber}</td>
                    <td className="p-3">
                      <img src={p.qrImageUrl} alt="QR" className="w-10 h-10 border rounded bg-white p-0.5" />
                    </td>
                    <td className="p-3 font-medium text-gray-900">
                      {p.passenger?.fullName}
                      <span className="block text-[10px] text-gray-400">{p.passenger?.phoneNumber}</span>
                    </td>
                    <td className="p-3 text-gray-700 font-semibold">{p.route?.routeCode}</td>
                    <td className="p-3 text-gray-500 text-[11px]">
                      {p.sourceStop?.stopName} → {p.destinationStop?.stopName}
                    </td>
                    <td className="p-3 text-[11px]">
                      <span>{p.startDate} to </span>
                      <strong className="text-red-700">{p.expiryDate}</strong>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        p.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {p.status}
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
  );
};

export default AdminPassesPage;
