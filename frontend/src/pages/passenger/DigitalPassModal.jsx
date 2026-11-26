import React from 'react';
import { X, Printer, ShieldCheck, Bus, MapPin, Calendar, QrCode } from 'lucide-react';

const DigitalPassModal = ({ pass, onClose }) => {
  if (!pass) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-100 flex flex-col">
        {/* Top Control Bar */}
        <div className="bg-gray-900 text-white px-5 py-3 flex items-center justify-between no-print">
          <span className="text-xs font-semibold flex items-center gap-1.5 text-yellow-400">
            <ShieldCheck className="h-4 w-4" /> Official Digital Bus Pass
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="bg-red-700 hover:bg-red-800 text-white text-xs px-3 py-1.5 rounded-md font-semibold transition flex items-center gap-1.5 shadow"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-white/10 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Pass Card Container */}
        <div className="p-6 bg-gray-100 flex items-center justify-center">
          <div
            id="printable-pass"
            className="w-full bg-white rounded-2xl border-2 border-red-700 shadow-lg overflow-hidden relative"
          >
            {/* Header Ribbon */}
            <div className="bg-gradient-to-r from-red-800 via-red-700 to-red-800 text-white p-4 text-center border-b-2 border-yellow-400 relative">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Bus className="h-5 w-5 text-yellow-300" />
                <h2 className="font-extrabold text-sm tracking-wide uppercase">
                  MSRTC - Tasgaon Taluka Division
                </h2>
              </div>
              <p className="text-[10px] text-red-100 tracking-wider uppercase font-semibold">
                Sangli District • Government of Maharashtra
              </p>
              <span className="absolute right-3 top-3 bg-yellow-400 text-gray-900 text-[10px] font-black px-2 py-0.5 rounded shadow uppercase">
                {pass.application?.passType?.category || 'STUDENT'} PASS
              </span>
            </div>

            {/* Pass Content Grid */}
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                {/* Photo & Basic Details */}
                <div className="space-y-1 text-xs">
                  <span className="text-[10px] text-gray-500 uppercase font-mono block font-bold">Official Bus Pass ID</span>
                  <p className="font-extrabold text-red-700 text-base font-mono tracking-wider">
                    {pass.passNumber}
                  </p>
                  {pass.application?.applicationNumber && (
                    <span className="text-[9px] text-gray-400 font-mono block">App Ref: {pass.application.applicationNumber}</span>
                  )}

                  <div className="pt-2">
                    <span className="text-[10px] text-gray-400 uppercase block">Passenger Name</span>
                    <p className="font-bold text-gray-900 text-sm">{pass.passenger?.fullName}</p>
                  </div>

                  {pass.passenger?.aadharNumber && (
                    <div>
                      <span className="text-[10px] text-gray-400 uppercase block">Aadhar UID</span>
                      <p className="font-mono text-gray-700 text-xs">•••• •••• {pass.passenger.aadharNumber.slice(-4)}</p>
                    </div>
                  )}

                  {pass.application?.institutionName && (
                    <div>
                      <span className="text-[10px] text-gray-400 uppercase block">College / Institute</span>
                      <p className="font-semibold text-gray-800 text-xs truncate max-w-[200px]">
                        {pass.application.institutionName}
                      </p>
                    </div>
                  )}
                </div>

                {/* ZXing Generated QR Code */}
                <div className="text-center shrink-0">
                  <div className="border-2 border-gray-900 p-1 rounded-xl bg-white shadow-sm">
                    <img
                      src={pass.qrImageUrl || '/bus-icon.svg'}
                      alt="Encrypted Pass QR Code"
                      className="w-28 h-28 object-contain"
                    />
                  </div>
                  <span className="text-[9px] font-bold text-gray-600 block mt-1 uppercase tracking-tighter">
                    Scan to Verify
                  </span>
                </div>
              </div>

              {/* Route & Validity Badge */}
              <div className="bg-red-50/70 border border-red-200 rounded-xl p-3 text-xs space-y-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-red-700">Permitted Bus Route</span>
                  <p className="font-bold text-gray-900 text-xs">{pass.route?.routeName}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-red-100 text-[11px]">
                  <div>
                    <span className="text-gray-500 block text-[9px] uppercase">From Stop</span>
                    <span className="font-bold text-gray-800">{pass.sourceStop?.stopName}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[9px] uppercase">To Stop</span>
                    <span className="font-bold text-gray-800">{pass.destinationStop?.stopName}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-red-100 text-[11px]">
                  <div>
                    <span className="text-gray-500 block text-[9px] uppercase">Valid From</span>
                    <span className="font-semibold text-gray-800">{pass.startDate}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[9px] uppercase">Valid Till (Expiry)</span>
                    <span className="font-black text-red-700">{pass.expiryDate}</span>
                  </div>
                </div>
              </div>

              {/* Hologram / Security Seal Bar */}
              <div className="flex items-center justify-between pt-1 text-[10px] text-gray-400 border-t border-gray-100">
                <span className="flex items-center gap-1 text-green-700 font-semibold">
                  <ShieldCheck className="h-3.5 w-3.5" /> Digitally Signed Pass
                </span>
                <span>Depot Head: Tasgaon MSRTC</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DigitalPassModal;
