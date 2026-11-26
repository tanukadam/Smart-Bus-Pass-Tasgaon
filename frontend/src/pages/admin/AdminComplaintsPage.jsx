import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { AlertCircle, CheckCircle, MessageSquare } from 'lucide-react';

const AdminComplaintsPage = () => {
  const [complaints, setComplaints] = useState([]);
  const [resolvingId, setResolvingId] = useState(null);
  const [resolutionText, setResolutionText] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/complaints');
      setComplaints(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleResolve = async (id) => {
    if (!resolutionText) return;
    try {
      await api.put(`/admin/complaints/${id}/resolve`, {
        resolutionNote: resolutionText,
      });
      setResolvingId(null);
      setResolutionText('');
      fetchComplaints();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-red-700">Depot Grievance Desk</span>
        <h1 className="text-2xl font-bold text-gray-900 mt-0.5">Passenger Grievances & Feedback</h1>
        <p className="text-xs text-gray-500">Review, address, and respond to commuter complaints across Tasgaon Taluka</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading complaints...</div>
        ) : complaints.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">No complaints registered.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {complaints.map((c) => (
              <div key={c.id} className="p-5 space-y-2 text-xs">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-gray-900 text-sm">{c.subject}</span>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      By {c.user?.fullName} ({c.user?.phoneNumber}) • Category: <strong>{c.category}</strong>
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                    c.status === 'RESOLVED' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {c.status}
                  </span>
                </div>

                <p className="text-gray-700 bg-gray-50 p-3 rounded-lg border border-gray-200">
                  {c.description}
                </p>

                {c.resolutionNote ? (
                  <div className="p-2.5 bg-green-50 text-green-800 rounded border border-green-200 text-[11px]">
                    <strong>Depot Resolution:</strong> {c.resolutionNote}
                  </div>
                ) : resolvingId === c.id ? (
                  <div className="pt-2 space-y-2">
                    <textarea
                      rows={2}
                      value={resolutionText}
                      onChange={(e) => setResolutionText(e.target.value)}
                      placeholder="Write official resolution or action taken..."
                      className="w-full border rounded-lg p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setResolvingId(null)}
                        className="px-3 py-1 border rounded text-gray-600 hover:bg-gray-100"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleResolve(c.id)}
                        className="px-4 py-1 bg-green-600 hover:bg-green-700 text-white font-bold rounded"
                      >
                        Submit Resolution
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-right pt-1">
                    <button
                      onClick={() => {
                        setResolvingId(c.id);
                        setResolutionText('');
                      }}
                      className="bg-red-50 text-red-700 hover:bg-red-100 px-3 py-1 rounded font-semibold text-xs transition"
                    >
                      Resolve Grievance
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminComplaintsPage;
