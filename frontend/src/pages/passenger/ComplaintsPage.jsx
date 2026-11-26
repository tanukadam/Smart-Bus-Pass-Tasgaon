import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { MessageSquare, AlertCircle, CheckCircle, Send } from 'lucide-react';

const ComplaintsPage = () => {
  const [complaints, setComplaints] = useState([]);
  const [category, setCategory] = useState('PASS_ISSUE');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const fetchComplaints = async () => {
    try {
      const res = await api.get('/passenger/complaints');
      setComplaints(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess(false);
    try {
      await api.post('/passenger/complaints', { category, subject, description });
      setSubject('');
      setDescription('');
      setSuccess(true);
      fetchComplaints();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-red-700">Passenger Grievances</span>
        <h1 className="text-2xl font-bold text-gray-900 mt-0.5">Complaints & Suggestions</h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Have an issue with your pass application, conductor behavior, or bus route delays? Submit feedback to Tasgaon Depot.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Submit Form */}
        <div className="md:col-span-6 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2 border-b pb-3">
            <MessageSquare className="h-4 w-4 text-red-600" /> Lodge a New Complaint
          </h2>

          {success && (
            <div className="p-3 bg-green-50 text-green-800 text-xs rounded-lg border border-green-200 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 shrink-0" />
              Complaint submitted successfully. Tasgaon Depot administrator will review it.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
              >
                <option value="PASS_ISSUE">Bus Pass Issue / Delay</option>
                <option value="BUS_SCHEDULE">Bus Schedule / Frequency Issue</option>
                <option value="CONDUCTOR_STAFF">Conductor / Depot Staff Feedback</option>
                <option value="ROUTE_FEEDBACK">Route & Stop Request</option>
                <option value="OTHER">Other Query</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                Subject
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of your complaint"
                className="w-full border border-gray-300 rounded-lg p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                Detailed Description
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what happened, including bus number or route if applicable..."
                className="w-full border border-gray-300 rounded-lg p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-red-700 hover:bg-red-800 text-white font-bold py-2.5 rounded-lg shadow transition flex items-center justify-center gap-2"
            >
              <Send className="h-4 w-4" /> {submitting ? 'Submitting...' : 'Submit to Depot Admin'}
            </button>
          </form>
        </div>

        {/* Complaints History */}
        <div className="md:col-span-6 space-y-4">
          <h2 className="text-sm font-bold text-gray-900 border-b pb-3">My Past Grievances ({complaints.length})</h2>

          {complaints.length === 0 ? (
            <div className="p-8 bg-gray-50 border rounded-2xl text-center text-xs text-gray-400">
              No past complaints filed.
            </div>
          ) : (
            <div className="space-y-3 max-h-[450px] overflow-y-auto">
              {complaints.map(c => (
                <div key={c.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-xs space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-gray-900">{c.subject}</span>
                    <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                      c.status === 'RESOLVED' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                  <p className="text-gray-600 text-[11px]">{c.description}</p>
                  {c.resolutionNote && (
                    <div className="bg-green-50 p-2 rounded border border-green-200 text-green-800 text-[11px]">
                      <strong>Admin Resolution:</strong> {c.resolutionNote}
                    </div>
                  )}
                  <p className="text-[10px] text-gray-400">
                    Lodged: {new Date(c.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ComplaintsPage;
