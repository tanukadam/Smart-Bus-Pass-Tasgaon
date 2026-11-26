import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  FileCheck,
  CheckCircle,
  XCircle,
  Eye,
  AlertCircle,
  X,
  User,
  Compass,
  FileText
} from 'lucide-react';

const AdminApplicationsPage = () => {
  const [applications, setApplications] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchApps = async () => {
    try {
      setLoading(true);
      const url = filterStatus ? `/admin/applications?status=${filterStatus}` : '/admin/applications';
      const res = await api.get(url);
      setApplications(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();
  }, [filterStatus]);

  const handleReview = async (status) => {
    if (!selectedApp) return;
    try {
      setActionLoading(true);
      await api.put(`/admin/applications/${selectedApp.id}/review`, {
        status,
        remarks: remarks || (status === 'APPROVED_AWAITING_PAYMENT' ? 'Documents verified. Approved for payment.' : 'Documents rejected.'),
      });
      setSelectedApp(null);
      setRemarks('');
      fetchApps();
    } catch (err) {
      console.error('Review failed', err);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red-700">Verification Roster</span>
          <h1 className="text-2xl font-bold text-gray-900 mt-0.5">Pass Applications Management</h1>
          <p className="text-xs text-gray-500">
            Verify uploaded student IDs, bonafide certificates, and approve concession fares
          </p>
        </div>

        {/* Filter */}
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="text-xs border border-gray-300 rounded-lg p-2 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-600"
        >
          <option value="">All Statuses</option>
          <option value="PENDING_APPROVAL">Pending Depot Approval</option>
          <option value="PENDING_PAYMENT">Pending Fee Payment</option>
          <option value="PENDING_REVIEW">Pending Review</option>
          <option value="APPROVED_AWAITING_PAYMENT">Approved (Awaiting Payment)</option>
          <option value="APPROVED">Approved</option>
          <option value="ISSUED">Issued (Active)</option>
          <option value="DOCS_REJECTED">Docs Rejected</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading applications...</div>
        ) : applications.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">No applications match current filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                <tr>
                  <th className="p-3">Pass ID / App No</th>
                  <th className="p-3">Applicant Name</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Route / Halts</th>
                  <th className="p-3">Concession Fare</th>
                  <th className="p-3">Payment</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {applications.map((app) => {
                  const isPaid = app.paymentStatus === 'SUCCESS';
                  return (
                    <tr key={app.id} className="hover:bg-gray-50">
                      <td className="p-3">
                        <span className="font-mono font-extrabold text-red-700 block text-xs">
                          {app.passId || app.applicationNumber}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono block">
                          Ref: {app.applicationNumber}
                        </span>
                      </td>
                      <td className="p-3 font-medium text-gray-900">
                        {app.passenger?.fullName}
                        <span className="block text-[10px] text-gray-400">{app.passenger?.phoneNumber}</span>
                      </td>
                      <td className="p-3">
                        <span className="bg-red-50 text-red-700 px-2 py-0.5 rounded font-semibold text-[10px]">
                          {app.passType?.category} ({app.passType?.duration})
                        </span>
                      </td>
                      <td className="p-3 text-gray-600">
                        <p className="font-semibold text-gray-800">{app.route?.routeCode}</p>
                        <span className="text-[10px] text-gray-400">
                          {app.sourceStop?.stopName} → {app.destinationStop?.stopName}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-gray-900">₹{app.calculatedFare}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'
                        }`}>
                          {isPaid ? '✓ PAID' : 'UNPAID'}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          app.status === 'ISSUED' || app.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                          app.status === 'APPROVED_AWAITING_PAYMENT' ? 'bg-blue-100 text-blue-800' :
                          app.status === 'PENDING_APPROVAL' ? 'bg-purple-100 text-purple-800' :
                          app.status === 'DOCS_REJECTED' || app.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => {
                          setSelectedApp(app);
                          setRemarks(app.adminRemarks || '');
                        }}
                        className="bg-gray-100 hover:bg-red-50 hover:text-red-700 text-gray-700 font-semibold px-3 py-1.5 rounded-lg border transition text-xs inline-flex items-center gap-1"
                      >
                        <Eye className="h-3.5 w-3.5" /> Review Docs
                      </button>
                    </td>
                  </tr>
                );
              })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-gray-100 max-h-[90vh] flex flex-col">
            <div className="bg-red-700 text-white p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-300">
                  Verification Review
                </span>
                <h3 className="font-bold text-base">Pass ID: {selectedApp.passId || selectedApp.applicationNumber}</h3>
                <span className="text-[11px] text-red-100 font-mono">Application: {selectedApp.applicationNumber}</span>
              </div>
              <button
                onClick={() => setSelectedApp(null)}
                className="text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Applicant Details */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-gray-400 block text-[10px]">Applicant Name</span>
                  <p className="font-bold text-gray-800 text-sm">{selectedApp.passenger?.fullName}</p>
                  <p className="text-gray-500">{selectedApp.passenger?.email}</p>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px]">Resident Village</span>
                  <p className="font-semibold text-gray-800">{selectedApp.passenger?.village?.villageName || 'Tasgaon'}</p>
                  <p className="text-gray-500">UID: {selectedApp.passenger?.aadharNumber || 'N/A'}</p>
                </div>
                {selectedApp.institutionName && (
                  <div className="col-span-2 pt-2 border-t border-gray-200">
                    <span className="text-gray-400 block text-[10px]">Institution / Roll Number</span>
                    <p className="font-semibold text-gray-800">
                      {selectedApp.institutionName} • {selectedApp.studentIdNumber}
                    </p>
                  </div>
                )}
              </div>

              {/* Uploaded Documents */}
              <div>
                <h4 className="font-bold text-gray-900 mb-2">Uploaded Verification Documents</h4>
                {(!selectedApp.documents || selectedApp.documents.length === 0) ? (
                  <p className="text-gray-400 p-3 bg-gray-50 rounded border text-center">
                    No physical document files attached to this demo submission.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedApp.documents.map((doc) => (
                      <div key={doc.id} className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-gray-800 text-[11px]">{doc.documentType}</span>
                          <span className="text-[10px] bg-gray-200 px-1.5 py-0.5 rounded text-gray-700">{doc.status}</span>
                        </div>
                        <a
                          href={doc.filePath}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-blue-600 hover:underline text-[11px] truncate"
                        >
                          View Document ({doc.originalFileName})
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Review Remarks */}
              <div>
                <label className="block font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Depot Administrator Remarks
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter remarks for student or reason for rejection..."
                  className="w-full border border-gray-300 rounded-lg p-2 text-xs focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Decision Actions */}
            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleReview('REJECTED')}
                className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-2 rounded-lg text-xs transition flex items-center gap-1.5"
              >
                <XCircle className="h-4 w-4" /> Reject Application
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleReview('APPROVED')}
                className="bg-green-600 hover:bg-green-700 text-white font-bold px-5 py-2 rounded-lg text-xs transition flex items-center gap-1.5 shadow"
              >
                <CheckCircle className="h-4 w-4" /> {selectedApp.paymentStatus === 'SUCCESS' ? 'Approve & Issue Digital Pass' : 'Approve Concession'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminApplicationsPage;
