import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useLocation } from 'react-router-dom';
import api from '../../services/api';
import DigitalPassModal from './DigitalPassModal';
import PaymentModal from './PaymentModal';
import PaymentReceiptModal from './PaymentReceiptModal';
import {
  QrCode,
  CreditCard,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  Printer,
  History,
  ShieldCheck,
  ChevronRight,
  RefreshCw,
  X
} from 'lucide-react';

const MyPassesPage = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [passes, setPasses] = useState([]);
  const [applications, setApplications] = useState([]);
  const [payments, setPayments] = useState([]);
  const [selectedPass, setSelectedPass] = useState(null);
  const [payApp, setPayApp] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSuccessBanner, setShowSuccessBanner] = useState(false);

  // Detect successful payment redirect
  const paidPassId = searchParams.get('paidPassId') || location.state?.passId;
  const justPaidReceipt = location.state?.paymentReceipt;

  const loadData = async () => {
    try {
      setLoading(true);
      const [passRes, appRes, payRes] = await Promise.all([
        api.get('/passenger/passes'),
        api.get('/passenger/applications'),
        api.get('/passenger/payments/history')
      ]);
      setPasses(passRes.data || []);
      setApplications(appRes.data || []);
      setPayments(payRes.data || []);
    } catch (err) {
      console.error('Error fetching passes and applications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Show success banner when redirected from a successful payment
  useEffect(() => {
    if (paidPassId || location.state?.justPaid) {
      setShowSuccessBanner(true);
    }
  }, [paidPassId, location.state]);

  const handlePaymentSuccess = () => {
    setPayApp(null);
    loadData();
  };

  const isAppPaid = (app) => {
    return app.paymentStatus === 'SUCCESS' || app.paymentStatus === 'PAID';
  };

  const isAwaitingPayment = (app) => {
    if (isAppPaid(app)) return false;
    if (['ISSUED', 'DOCS_REJECTED', 'REJECTED', 'CANCELLED'].includes(app.status)) {
      return false;
    }
    return true;
  };

  return (
    <div className="space-y-8">
      {/* ─── Payment Success Banner ─── */}
      {showSuccessBanner && paidPassId && (
        <div className="relative bg-gradient-to-r from-green-700 to-emerald-700 text-white rounded-2xl p-5 shadow-lg animate-in slide-in-from-top-2">
          <button
            onClick={() => setShowSuccessBanner(false)}
            className="absolute top-3 right-3 text-white/70 hover:text-white transition"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <CheckCircle className="h-7 w-7 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-green-200 mb-0.5">
                Payment Confirmed &amp; Recorded
              </p>
              <h2 className="text-xl font-black">
                {justPaidReceipt ? `₹${justPaidReceipt.amount} Paid Successfully!` : 'Payment Successful!'}
              </h2>
              <p className="text-sm text-green-100 mt-1">
                Your bus pass <strong className="font-mono text-yellow-300">{paidPassId}</strong> is now active and ready to use.
              </p>
              {justPaidReceipt && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {justPaidReceipt.transactionReference && (
                    <div className="bg-white/10 rounded-lg p-2.5">
                      <p className="text-green-200 text-[10px] uppercase font-semibold mb-0.5">Transaction ID</p>
                      <p className="font-mono font-bold truncate">{justPaidReceipt.transactionReference}</p>
                    </div>
                  )}
                  {justPaidReceipt.amount && (
                    <div className="bg-white/10 rounded-lg p-2.5">
                      <p className="text-green-200 text-[10px] uppercase font-semibold mb-0.5">Amount Paid</p>
                      <p className="font-bold">₹{justPaidReceipt.amount}</p>
                    </div>
                  )}
                  {justPaidReceipt.passNumber && (
                    <div className="bg-white/10 rounded-lg p-2.5">
                      <p className="text-green-200 text-[10px] uppercase font-semibold mb-0.5">Pass ID</p>
                      <p className="font-mono font-bold truncate">{justPaidReceipt.passNumber}</p>
                    </div>
                  )}
                  {justPaidReceipt.paymentTimestamp && (
                    <div className="bg-white/10 rounded-lg p-2.5">
                      <p className="text-green-200 text-[10px] uppercase font-semibold mb-0.5">Payment Date</p>
                      <p className="font-bold">{new Date(justPaidReceipt.paymentTimestamp).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red-700">Passenger Wallet</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-0.5">
            My Digital Passes & Payments
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage your digital passes, view verified fee receipts, and pay pending concession fees.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="text-xs bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-2 rounded-xl flex items-center gap-1.5 shadow-sm transition"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-red-600' : ''}`} /> Refresh
        </button>
      </div>

      {/* 1. Applications Awaiting Payment Section */}
      {applications.some(isAwaitingPayment) && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-amber-950 flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-amber-700" />
              Applications Awaiting Concession Fee Payment
            </h2>
            <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full uppercase">
              Action Required
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {applications.filter(isAwaitingPayment).map(app => (
              <div key={app.id} className="bg-white p-4 rounded-xl border border-amber-200 shadow-sm flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-gray-500 font-mono">PASS ID:</span>
                    <span className="text-xs font-black text-red-700 font-mono">{app.passId || app.applicationNumber}</span>
                  </div>
                  <p className="font-semibold text-gray-800 text-xs mt-0.5">{app.route?.routeName || app.route?.routeCode}</p>
                  <p className="text-[11px] text-gray-500">
                    {app.sourceStop?.stopName} → {app.destinationStop?.stopName}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-bold text-gray-900">Fee: ₹{app.calculatedFare}</span>
                    <span className="text-[10px] bg-amber-100 text-amber-800 font-semibold px-1.5 py-0.5 rounded border border-amber-200">
                      Payment Pending
                    </span>
                  </div>
                </div>
                <Link
                  to={`/passenger/payment/${app.id}`}
                  className="bg-red-700 hover:bg-red-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow transition shrink-0 flex items-center gap-1.5"
                >
                  <CreditCard className="h-3.5 w-3.5" /> Pay ₹{app.calculatedFare}
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Issued Active Digital Passes */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
          <QrCode className="h-5 w-5 text-red-600" /> Active Digital Bus Passes ({passes.length})
        </h2>

        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading passes...</div>
        ) : passes.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-gray-200">
            <FileText className="h-10 w-10 text-gray-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-700">No digital passes issued yet</p>
            <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
              Once your pass application is approved by the Tasgaon depot administrator and payment is confirmed, your digital pass will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {passes.map((p) => {
              const isActive = p.status === 'ACTIVE';
              return (
                <div
                  key={p.id}
                  className={`bg-white rounded-2xl border p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between ${
                    isActive ? 'border-red-200 ring-1 ring-red-100' : 'border-gray-200 opacity-75'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-mono text-gray-400 block font-bold">BUS PASS ID</span>
                        <span className="font-extrabold text-sm text-red-700 font-mono tracking-wider">{p.passNumber}</span>
                      </div>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {p.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                      <img
                        src={p.qrImageUrl || '/bus-icon.svg'}
                        alt="QR Code"
                        className="w-16 h-16 object-contain bg-white p-1 rounded border border-gray-200 shrink-0"
                      />
                      <div className="text-xs">
                        <p className="font-bold text-gray-800 line-clamp-1">{p.route?.routeName}</p>
                        <p className="text-gray-500 text-[11px] mt-0.5">
                          {p.sourceStop?.stopName} → {p.destinationStop?.stopName}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-1">
                          Expires: <strong className="text-red-600">{p.expiryDate}</strong>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 mt-2 border-t border-gray-100 flex gap-2">
                    <button
                      onClick={() => setSelectedPass(p)}
                      className="flex-1 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold py-2 px-3 rounded-lg transition flex items-center justify-center gap-1.5 shadow"
                    >
                      <QrCode className="h-3.5 w-3.5" /> View / Print Pass
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Applications Status Overview */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-gray-900 flex items-center gap-2 border-b pb-3">
          <Clock className="h-4 w-4 text-red-600" /> Pass Applications Roster ({applications.length})
        </h2>

        {applications.length === 0 ? (
          <p className="text-xs text-gray-400 py-3 text-center">No submitted pass applications found.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {applications.map((app) => {
              const isPaid = isAppPaid(app);
              const displayId = app.passId || app.applicationNumber;
              const matchingPayment = payments.find(p =>
                p.applicationId === app.id ||
                p.applicationNumber === app.applicationNumber ||
                (p.passId && p.passId === app.passId)
              );

              return (
                <div key={app.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-extrabold text-red-700 text-xs sm:text-sm">
                        Pass ID: {displayId}
                      </span>
                      <span className="font-mono text-[10px] text-gray-400">
                        (Ref: {app.applicationNumber})
                      </span>
                      {/* Application Approval Status Badge */}
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        app.status === 'ISSUED' || app.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                        app.status === 'APPROVED_AWAITING_PAYMENT' ? 'bg-blue-100 text-blue-800' :
                        app.status === 'PENDING_APPROVAL' || app.status === 'PAID_PENDING_APPROVAL' ? 'bg-purple-100 text-purple-800' :
                        app.status === 'DOCS_REJECTED' || app.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {app.status === 'PAID_PENDING_APPROVAL' ? 'PAID / UNDER REVIEW' : app.status}
                      </span>
                      {/* Payment Status Badge */}
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isPaid ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}>
                        {isPaid ? '✓ PAID / SUCCESS' : 'UNPAID'}
                      </span>
                    </div>
                    <p className="font-semibold text-gray-800 mt-1">{app.route?.routeName || app.route?.routeCode}</p>
                    <p className="text-[11px] text-gray-500">
                      {app.sourceStop?.stopName} → {app.destinationStop?.stopName} • Category: <strong>{app.passType?.category}</strong> • Fee: <strong>₹{app.calculatedFare}</strong>
                    </p>
                    {isPaid && matchingPayment && (
                      <p className="text-[11px] text-emerald-700 mt-0.5 font-medium">
                        Txn Ref: <strong className="font-mono">{matchingPayment.transactionReference}</strong> • Paid: {matchingPayment.paymentTimestamp ? new Date(matchingPayment.paymentTimestamp).toLocaleDateString() : 'Confirmed'}
                      </p>
                    )}
                    {app.adminRemarks && (
                      <p className="text-[11px] text-gray-600 bg-gray-50 p-1.5 rounded mt-1 border">
                        Admin Remarks: {app.adminRemarks}
                      </p>
                    )}
                  </div>

                  <div className="sm:text-right shrink-0">
                    {!isPaid && !['ISSUED', 'DOCS_REJECTED', 'REJECTED', 'CANCELLED'].includes(app.status) && (
                      <Link
                        to={`/passenger/payment/${app.id}`}
                        className="inline-flex items-center gap-1 bg-red-700 hover:bg-red-800 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg shadow transition"
                      >
                        <CreditCard className="h-3 w-3" /> Pay Fee (₹{app.calculatedFare}) →
                      </Link>
                    )}
                    {isPaid && app.status !== 'ISSUED' && (
                      <span className="text-[11px] text-purple-700 font-semibold bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
                        Fee Paid • Under Depot Review
                      </span>
                    )}
                    {app.status === 'ISSUED' && (
                      <span className="text-[11px] text-green-700 font-semibold bg-green-50 px-2.5 py-1 rounded-lg border border-green-200">
                        Pass Active & Valid
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Payment & Transaction Receipts History */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-gray-900 flex items-center gap-2 border-b pb-3">
          <History className="h-4 w-4 text-red-600" /> Transaction & Payment Receipts History ({payments.length})
        </h2>

        {payments.length === 0 ? (
          <div className="text-center py-6 text-xs text-gray-400">
            No payment transaction records found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                <tr>
                  <th className="p-2.5">Txn Reference</th>
                  <th className="p-2.5">App Number</th>
                  <th className="p-2.5">Mode / Gateway</th>
                  <th className="p-2.5">Method</th>
                  <th className="p-2.5">Amount</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Date & Time</th>
                  <th className="p-2.5 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((pay) => (
                  <tr key={pay.paymentId || pay.transactionReference} className="hover:bg-gray-50">
                    <td className="p-2.5 font-mono font-bold text-gray-900">{pay.transactionReference}</td>
                    <td className="p-2.5 font-mono text-red-700">{pay.applicationNumber}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        pay.paymentMode === 'ONLINE' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {pay.paymentMode === 'ONLINE' ? 'Razorpay' : 'Demo Sandbox'}
                      </span>
                    </td>
                    <td className="p-2.5 text-gray-600">{pay.paymentMethod}</td>
                    <td className="p-2.5 font-bold text-gray-900">₹{pay.amount}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        pay.paymentStatus === 'SUCCESS' ? 'bg-green-100 text-green-800' :
                        pay.paymentStatus === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {pay.paymentStatus}
                      </span>
                    </td>
                    <td className="p-2.5 text-gray-500 text-[11px]">
                      {pay.paymentTimestamp ? new Date(pay.paymentTimestamp).toLocaleString() : 'N/A'}
                    </td>
                    <td className="p-2.5 text-right">
                      <button
                        onClick={() => setSelectedReceipt(pay)}
                        className="bg-gray-100 hover:bg-red-50 hover:text-red-700 text-gray-700 text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition inline-flex items-center gap-1"
                      >
                        <FileText className="h-3 w-3" /> View Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {selectedPass && (
        <DigitalPassModal pass={selectedPass} onClose={() => setSelectedPass(null)} />
      )}

      {payApp && (
        <PaymentModal
          application={payApp}
          onClose={() => setPayApp(null)}
          onSuccess={handlePaymentSuccess}
        />
      )}

      {selectedReceipt && (
        <PaymentReceiptModal
          receipt={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
};

export default MyPassesPage;
