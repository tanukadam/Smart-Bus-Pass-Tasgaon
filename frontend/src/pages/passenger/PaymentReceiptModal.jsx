import React from 'react';
import {
  X,
  Printer,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  Compass,
  Bus,
  Calendar,
  CreditCard
} from 'lucide-react';

const PaymentReceiptModal = ({ receipt, onClose }) => {
  if (!receipt) return null;

  const isSuccess = receipt.paymentStatus === 'SUCCESS';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="bg-red-700 text-white p-5 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Bus className="h-5 w-5 text-yellow-300" />
            <div>
              <h3 className="text-base font-bold">Official Payment Receipt</h3>
              <span className="text-[10px] text-red-100 block">
                MSRTC Tasgaon Depot • Digital Transit Pass Concession
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Printable Receipt Body */}
        <div id="payment-receipt-content" className="p-6 space-y-5 text-xs text-gray-700">
          {/* Header watermark */}
          <div className="text-center pb-4 border-b border-gray-200">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-red-700 block">
              Maharashtra State Road Transport Corporation (MSRTC)
            </span>
            <h2 className="text-lg font-black text-gray-900 mt-0.5">
              Tasgaon Depot Digital Bus Pass Fee Receipt
            </h2>
            <p className="text-[11px] text-gray-500 font-mono mt-1">
              Txn Ref: <strong className="text-gray-900">{receipt.transactionReference}</strong>
            </p>
          </div>

          {/* Status Badge */}
          <div className={`p-3 rounded-xl flex items-center justify-between ${
            isSuccess ? 'bg-green-50 border border-green-200 text-green-900' : 'bg-red-50 border border-red-200 text-red-900'
          }`}>
            <div className="flex items-center gap-2">
              {isSuccess ? <CheckCircle className="h-4 w-4 text-green-600" /> : <AlertCircle className="h-4 w-4 text-red-600" />}
              <div>
                <span className="font-bold block text-xs">Payment Status: {receipt.paymentStatus}</span>
                <span className="text-[10px] text-gray-500">
                  Mode: <strong>{receipt.paymentMode === 'ONLINE' ? 'Razorpay Test Gateway' : 'Demo Test Simulation'}</strong>
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-gray-400 block uppercase">Paid Amount</span>
              <span className="text-base font-extrabold text-red-700">₹{receipt.amount}</span>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
            <div>
              <span className="text-[10px] text-gray-400 block uppercase">Applicant Name</span>
              <p className="font-bold text-gray-900">{receipt.passengerName}</p>
              <p className="text-[11px] text-gray-500">{receipt.passengerPhone}</p>
            </div>
            <div>
              <span className="text-[10px] text-gray-400 block uppercase">Bus Pass ID</span>
              <p className="font-extrabold text-red-700 font-mono text-xs sm:text-sm">{receipt.passId || receipt.passNumber || 'Assigned on submission'}</p>
              <p className="text-[10px] text-gray-500 font-mono">App Ref: {receipt.applicationNumber}</p>
            </div>
            <div className="col-span-2 pt-2 border-t border-gray-200">
              <span className="text-[10px] text-gray-400 block uppercase">Travel Route & Boarding Halts</span>
              <p className="font-bold text-gray-800">{receipt.routeCode}: {receipt.routeName}</p>
              <p className="text-[11px] text-red-700 font-semibold mt-0.5">
                {receipt.sourceStopName} → {receipt.destinationStopName}
              </p>
            </div>
          </div>

          {/* Gateway Audit Trail */}
          <div className="space-y-1.5 text-[11px] bg-white p-3 rounded-lg border border-gray-200">
            <div className="flex justify-between">
              <span className="text-gray-500">Payment Gateway:</span>
              <span className="font-semibold text-gray-800">{receipt.paymentGateway || 'DEMO_GATEWAY'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Payment Method:</span>
              <span className="font-semibold text-gray-800">{receipt.paymentMethod}</span>
            </div>
            {receipt.gatewayOrderId && (
              <div className="flex justify-between font-mono">
                <span className="text-gray-500">Gateway Order ID:</span>
                <span className="text-gray-700 truncate max-w-[240px]">{receipt.gatewayOrderId}</span>
              </div>
            )}
            {receipt.gatewayPaymentId && (
              <div className="flex justify-between font-mono">
                <span className="text-gray-500">Gateway Payment ID:</span>
                <span className="text-gray-700 truncate max-w-[240px]">{receipt.gatewayPaymentId}</span>
              </div>
            )}
            {(receipt.passNumber || receipt.passId) && (
              <div className="flex justify-between font-mono pt-1 border-t border-gray-100 text-green-700 font-bold">
                <span>Unique Bus Pass ID:</span>
                <span>{receipt.passNumber || receipt.passId}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 border-t border-gray-100 text-[10px] text-gray-400">
              <span>Receipt Timestamp:</span>
              <span>{receipt.paymentTimestamp ? new Date(receipt.paymentTimestamp).toLocaleString() : new Date().toLocaleString()}</span>
            </div>
          </div>

          {receipt.failureReason && (
            <div className="p-2.5 bg-red-50 text-red-700 rounded-lg text-xs font-medium border border-red-200">
              Reason: {receipt.failureReason}
            </div>
          )}

          <div className="text-center text-[10px] text-gray-400 pt-2 border-t border-gray-100 flex items-center justify-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-green-600" />
            Computer-generated digitally signed receipt. Valid for academic verification and audit.
          </div>
        </div>

        {/* Modal Actions */}
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end gap-3 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-200 rounded-lg transition"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 bg-gray-800 hover:bg-gray-900 text-white text-xs font-bold rounded-lg shadow transition flex items-center gap-1.5"
          >
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentReceiptModal;

