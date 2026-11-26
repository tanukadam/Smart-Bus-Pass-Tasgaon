import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import confetti from 'canvas-confetti';
import PaymentReceiptModal from './PaymentReceiptModal';
import RealTimePaymentGatewayModal from './RealTimePaymentGatewayModal';
import {
  FileCheck,
  Compass,
  Upload,
  CreditCard,
  AlertCircle,
  CheckCircle,
  Copy,
  Check,
  ArrowRight,
  ShieldCheck,
  FileText,
  Sparkles,
  RotateCcw,
  GraduationCap,
  Briefcase,
  Accessibility,
  Bus,
  Calendar,
  ExternalLink,
  Lock
} from 'lucide-react';

const CATEGORIES = [
  {
    key: 'STUDENT',
    title: 'Student',
    subtitle: 'School, Junior College & University students in Tasgaon Taluka',
    icon: GraduationCap,
    badge: 'Concession Pass'
  },
  {
    key: 'SERVICE_PASS',
    title: 'Service Pass',
    subtitle: 'Daily working commuters, government staff & institutional employees',
    icon: Briefcase,
    badge: 'Commuter Pass'
  },
  {
    key: 'PHYSICALLY_DISABLED',
    title: 'Physically Disabled',
    subtitle: 'Persons with benchmark disabilities (Divyangjan Concession)',
    icon: Accessibility,
    badge: 'Divyang Concession'
  }
];

const ApplyPassPage = () => {
  const navigate = useNavigate();
  const [passTypes, setPassTypes] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [routeStops, setRouteStops] = useState([]);

  // Category & Pass Type selection
  const [selectedCategory, setSelectedCategory] = useState('STUDENT');
  const [passTypeId, setPassTypeId] = useState('');

  // Route & Stops selection
  const [routeId, setRouteId] = useState('');
  const [sourceStopId, setSourceStopId] = useState('');
  const [destinationStopId, setDestinationStopId] = useState('');

  // Category-specific text details
  const [institutionName, setInstitutionName] = useState('');
  const [studentIdNumber, setStudentIdNumber] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [employeeIdNumber, setEmployeeIdNumber] = useState('');
  const [disabilityIdNumber, setDisabilityIdNumber] = useState('');

  // Category-specific file uploads
  // Common
  const [photoFile, setPhotoFile] = useState(null);
  // Student
  const [studentIdFile, setStudentIdFile] = useState(null);
  const [bonafideFile, setBonafideFile] = useState(null);
  // Service Pass
  const [employeeIdFile, setEmployeeIdFile] = useState(null);
  const [employerCertFile, setEmployerCertFile] = useState(null);
  // Physically Disabled
  const [disabilityCertFile, setDisabilityCertFile] = useState(null);
  const [udidFile, setUdidFile] = useState(null);

  // Fare estimation & calculated validity
  const [calculatedFare, setCalculatedFare] = useState(null);
  const [fareBreakdown, setFareBreakdown] = useState(null);
  const [loadingFare, setLoadingFare] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Confirmation & Payment State
  const [submittedApp, setSubmittedApp] = useState(null);
  const [copiedPassId, setCopiedPassId] = useState(false);
  const [paymentMode, setPaymentMode] = useState('DEMO'); // 'DEMO' or 'ONLINE'
  const [demoSimulateSuccess, setDemoSimulateSuccess] = useState(true);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentReceipt, setPaymentReceipt] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showRealTimeGateway, setShowRealTimeGateway] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState({ demoEnabled: true, razorpayEnabled: true, razorpayKeyId: null });

  // Initial load: Fetch pass types, routes, payment config
  useEffect(() => {
    Promise.all([
      api.get('/transit/pass-types'),
      api.get('/transit/routes'),
      api.get('/passenger/payments/config').catch(() => ({ data: { demoEnabled: true, razorpayEnabled: true } }))
    ]).then(([ptRes, rRes, cfgRes]) => {
      const allTypes = ptRes.data || [];
      setPassTypes(allTypes);

      // Select initial pass type for default STUDENT category
      const studentTypes = allTypes.filter(p => p.category === 'STUDENT');
      if (studentTypes.length > 0) {
        setPassTypeId(studentTypes[0].id);
      } else if (allTypes.length > 0) {
        setPassTypeId(allTypes[0].id);
      }

      setRoutes(rRes.data || []);
      if (rRes.data && rRes.data.length > 0 && !routeId) {
        setRouteId(String(rRes.data[0].id));
      }
      if (cfgRes.data) {
        setPaymentConfig(cfgRes.data);
      }
    }).catch(err => console.error('Failed to load initial transit data:', err));
  }, []);

  // When selectedCategory changes, auto-select first pass type for that category
  const handleCategorySelect = (categoryKey) => {
    setSelectedCategory(categoryKey);
    const available = passTypes.filter(p => p.category === categoryKey);
    if (available.length > 0) {
      setPassTypeId(available[0].id);
    } else {
      setPassTypeId('');
    }
  };

  // When route changes, fetch intermediate stops
  useEffect(() => {
    if (!routeId) {
      setRouteStops([]);
      setSelectedRoute(null);
      setSourceStopId('');
      setDestinationStopId('');
      return;
    }
    const rt = routes.find(r => r.id === Number(routeId));
    setSelectedRoute(rt);

    api.get(`/transit/routes/${routeId}/stops`)
      .then(res => {
        let stops = res.data || [];
        if (stops.length === 0 && rt?.sourceStop && rt?.destinationStop) {
          stops = [
            { id: rt.sourceStop.id, stopSequence: 1, stop: rt.sourceStop, distanceFromSourceKm: 0, standardFare: 0 },
            { id: rt.destinationStop.id, stopSequence: 2, stop: rt.destinationStop, distanceFromSourceKm: rt.totalDistanceKm || 15, standardFare: 25 }
          ];
        }
        setRouteStops(stops);
        if (stops.length >= 2) {
          setSourceStopId(String(stops[0].stop?.id || stops[0].id || ''));
          setDestinationStopId(String(stops[stops.length - 1].stop?.id || stops[stops.length - 1].id || ''));
        } else if (stops.length === 1) {
          setSourceStopId(String(stops[0].stop?.id || stops[0].id || ''));
          setDestinationStopId('');
        } else {
          setSourceStopId('');
          setDestinationStopId('');
        }
      })
      .catch(err => {
        console.error('Failed to load route stops:', err);
        if (rt?.sourceStop && rt?.destinationStop) {
          const fallbackStops = [
            { id: rt.sourceStop.id, stopSequence: 1, stop: rt.sourceStop, distanceFromSourceKm: 0, standardFare: 0 },
            { id: rt.destinationStop.id, stopSequence: 2, stop: rt.destinationStop, distanceFromSourceKm: rt.totalDistanceKm || 15, standardFare: 25 }
          ];
          setRouteStops(fallbackStops);
          setSourceStopId(String(rt.sourceStop.id));
          setDestinationStopId(String(rt.destinationStop.id));
        }
      });
  }, [routeId, routes]);

  const handleSourceStopChange = (newSourceId) => {
    setSourceStopId(newSourceId);
    if (!newSourceId) return;
    const srcSeq = routeStops.find(rs => String(rs.stop?.id || rs.id) === String(newSourceId))?.stopSequence || 0;
    const currentDestSeq = routeStops.find(rs => String(rs.stop?.id || rs.id) === String(destinationStopId))?.stopSequence || 0;

    if (currentDestSeq <= srcSeq) {
      const validSubsequent = routeStops.filter(rs => rs.stopSequence > srcSeq);
      if (validSubsequent.length > 0) {
        const nextDefault = validSubsequent[validSubsequent.length - 1];
        setDestinationStopId(String(nextDefault.stop?.id || nextDefault.id));
      } else {
        setDestinationStopId('');
      }
    }
  };

  // Client-side fare fallback
  const computeClientSideFare = () => {
    const pt = passTypes.find(p => p.id === Number(passTypeId));
    const rt = routes.find(r => r.id === Number(routeId));
    const srcStop = routeStops.find(rs => String(rs.stop?.id || rs.id) === String(sourceStopId));
    const dstStop = routeStops.find(rs => String(rs.stop?.id || rs.id) === String(destinationStopId));

    const sDist = Number(srcStop?.distanceFromSourceKm) || 0;
    const dDist = Number(dstStop?.distanceFromSourceKm) || (rt?.totalDistanceKm ? Number(rt.totalDistanceKm) : 15);
    const segDist = Math.max(1, Math.round((dDist - sDist) * 10) / 10);
    const rate = 1.5;
    const single = Math.ceil(Math.max(10, segDist * rate));
    const days = (pt?.duration === 'THREE_MONTHS' || pt?.duration === 'QUARTERLY') ? 75 : 25;
    const trips = days * 2;
    const gross = single * trips;
    const discPct = Number(pt?.discountPercentage) || (pt?.category === 'STUDENT' ? 66.67 : (pt?.category === 'PHYSICALLY_DISABLED' ? 75 : 30));
    const discount = Math.round((gross * discPct / 100) * 100) / 100;
    const net = Math.round((gross - discount) * 100) / 100;

    setCalculatedFare(net);
    setFareBreakdown({
      routeId: Number(routeId),
      routeCode: rt?.routeCode || 'MSRTC',
      routeName: rt?.routeName || 'Route',
      sourceStopId: Number(sourceStopId),
      sourceStopName: srcStop?.stop?.stopName || srcStop?.stopName || 'Boarding Stop',
      sourceSequence: srcStop?.stopSequence || 1,
      destinationStopId: Number(destinationStopId),
      destinationStopName: dstStop?.stop?.stopName || dstStop?.stopName || 'Destination Stop',
      destinationSequence: dstStop?.stopSequence || 2,
      distanceKm: segDist,
      singleJourneyFare: single,
      workingDays: days,
      totalTrips: trips,
      grossFare: gross,
      discountPercentage: discPct,
      discountAmount: discount,
      calculatedFare: net,
      ratePerKm: rate,
      minimumFare: 10
    });
  };

  // Estimate fare when selection changes
  useEffect(() => {
    if (passTypeId && routeId && sourceStopId && destinationStopId) {
      if (sourceStopId === destinationStopId) {
        setError('Boarding halt and destination halt cannot be identical.');
        setCalculatedFare(null);
        setFareBreakdown(null);
        return;
      }

      const srcSeq = routeStops.find(rs => String(rs.stop?.id || rs.id) === String(sourceStopId))?.stopSequence || 0;
      const dstSeq = routeStops.find(rs => String(rs.stop?.id || rs.id) === String(destinationStopId))?.stopSequence || 0;

      if (srcSeq && dstSeq && srcSeq >= dstSeq) {
        setError('Boarding halt must precede destination halt along this route direction.');
        setCalculatedFare(null);
        setFareBreakdown(null);
        return;
      }

      setLoadingFare(true);
      setError('');

      api.get('/transit/fare-estimate', {
        params: { passTypeId, routeId, sourceStopId, destinationStopId }
      }).then(res => {
        if (res.data && res.data.calculatedFare) {
          setCalculatedFare(res.data.calculatedFare);
          setFareBreakdown(res.data);
        } else {
          computeClientSideFare();
        }
      }).catch(() => {
        computeClientSideFare();
      }).finally(() => {
        setLoadingFare(false);
      });
    } else {
      setCalculatedFare(null);
      setFareBreakdown(null);
    }
  }, [passTypeId, routeId, sourceStopId, destinationStopId, routeStops]);

  // File validation helper (PDF, JPG, JPEG, PNG, max 10MB)
  const validateUploadedFile = (file, label) => {
    if (!file) return null;
    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!allowed.includes(file.type) && !/\.(jpe?g|png|pdf)$/i.test(file.name)) {
      return `${label} must be a valid file format (PDF, JPG, JPEG, or PNG).`;
    }
    if (file.size > 10 * 1024 * 1024) {
      return `${label} exceeds the maximum allowed file size of 10MB.`;
    }
    return null;
  };

  // Handle Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!passTypeId) {
      setError('Please select a pass type.');
      return;
    }
    if (!routeId || !sourceStopId || !destinationStopId) {
      setError('Please select route, boarding halt and destination halt.');
      return;
    }
    if (sourceStopId === destinationStopId) {
      setError('Boarding halt and destination halt cannot be identical.');
      return;
    }

    // Passport photo is mandatory for all categories
    if (!photoFile) {
      setError('A recent passport size photograph is required for bus pass issuance.');
      return;
    }
    const photoErr = validateUploadedFile(photoFile, 'Passport Photograph');
    if (photoErr) {
      setError(photoErr);
      return;
    }

    // Category-specific mandatory checks & validations
    if (selectedCategory === 'STUDENT') {
      if (!institutionName.trim()) {
        setError('School / College name is required for Student Pass.');
        return;
      }
      if (!studentIdNumber.trim()) {
        setError('Student Roll / PRN Number is required for Student Pass.');
        return;
      }
      if (!studentIdFile) {
        setError('Student ID Card upload is mandatory for Student Pass.');
        return;
      }
      if (!bonafideFile) {
        setError('Bonafide Certificate upload is mandatory for Student Pass.');
        return;
      }
      const sIdErr = validateUploadedFile(studentIdFile, 'Student ID Card');
      if (sIdErr) { setError(sIdErr); return; }
      const bonaErr = validateUploadedFile(bonafideFile, 'Bonafide Certificate');
      if (bonaErr) { setError(bonaErr); return; }
    } else if (selectedCategory === 'SERVICE_PASS') {
      if (!organizationName.trim()) {
        setError('Employer / Company / Organization name is required for Service Pass.');
        return;
      }
      if (!employeeIdNumber.trim()) {
        setError('Employee ID Number is required for Service Pass.');
        return;
      }
      if (!employeeIdFile) {
        setError('Employee ID Card upload is mandatory for Service Pass.');
        return;
      }
      if (!employerCertFile) {
        setError('Employer Certificate / Proof upload is mandatory for Service Pass.');
        return;
      }
      const empErr = validateUploadedFile(employeeIdFile, 'Employee ID Card');
      if (empErr) { setError(empErr); return; }
      const empCertErr = validateUploadedFile(employerCertFile, 'Employer Certificate');
      if (empCertErr) { setError(empCertErr); return; }
    } else if (selectedCategory === 'PHYSICALLY_DISABLED') {
      if (!disabilityIdNumber.trim()) {
        setError('Disability Certificate / UDID registration number is required.');
        return;
      }
      if (!disabilityCertFile) {
        setError('Disability Certificate issued by medical authority is mandatory.');
        return;
      }
      const disErr = validateUploadedFile(disabilityCertFile, 'Disability Certificate');
      if (disErr) { setError(disErr); return; }
      if (udidFile) {
        const udidErr = validateUploadedFile(udidFile, 'UDID Card');
        if (udidErr) { setError(udidErr); return; }
      }
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('passTypeId', passTypeId);
      formData.append('routeId', routeId);
      formData.append('sourceStopId', sourceStopId);
      formData.append('destinationStopId', destinationStopId);

      // Category metadata
      if (selectedCategory === 'STUDENT') {
        formData.append('institutionName', institutionName.trim());
        formData.append('studentIdNumber', studentIdNumber.trim());
        formData.append('studentIdFile', studentIdFile);
        formData.append('bonafideFile', bonafideFile);
        // Backwards compatibility mappings
        formData.append('idFile', studentIdFile);
        formData.append('aadharFile', bonafideFile);
      } else if (selectedCategory === 'SERVICE_PASS') {
        formData.append('organizationName', organizationName.trim());
        formData.append('employeeIdNumber', employeeIdNumber.trim());
        formData.append('institutionName', organizationName.trim());
        formData.append('studentIdNumber', employeeIdNumber.trim());
        formData.append('employeeIdFile', employeeIdFile);
        formData.append('hrLetterFile', employerCertFile);
        // Backwards compatibility mappings
        formData.append('idFile', employeeIdFile);
        formData.append('aadharFile', employerCertFile);
      } else if (selectedCategory === 'PHYSICALLY_DISABLED') {
        formData.append('disabilityIdNumber', disabilityIdNumber.trim());
        formData.append('disabilityCertificateFile', disabilityCertFile);
        formData.append('idFile', disabilityCertFile);
        if (udidFile) {
          formData.append('govtPhotoIdFile', udidFile);
          formData.append('aadharFile', udidFile);
        }
      }

      // Photograph
      formData.append('photoFile', photoFile);

      const res = await api.post('/passenger/applications', formData);
      setSubmittedApp(res.data);
      try {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.5 } });
      } catch (e) {}
    } catch (err) {
      const serverMsg = err.response?.data?.message || err.response?.data?.error;
      setError(serverMsg || err.message || 'Failed to submit application. Please verify inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPassId = () => {
    const idToCopy = submittedApp?.passId || submittedApp?.applicationNumber;
    if (idToCopy) {
      navigator.clipboard.writeText(idToCopy);
      setCopiedPassId(true);
      setTimeout(() => setCopiedPassId(false), 2000);
    }
  };

  // Demo payment handler
  const handleConfirmDemoPayment = async () => {
    if (!submittedApp) return;
    try {
      setPaymentProcessing(true);
      setPaymentError('');

      const initRes = await api.post('/passenger/payments/initiate', {
        applicationId: submittedApp.id,
        paymentMode: 'DEMO',
        paymentMethod: 'UPI'
      });

      const paymentId = initRes.data.paymentId;
      await new Promise(r => setTimeout(r, 600));

      const confirmRes = await api.post('/passenger/payments/demo/confirm', {
        paymentId: paymentId,
        simulateSuccess: demoSimulateSuccess,
        failureReason: demoSimulateSuccess ? null : 'Simulated card/UPI decline'
      });

      if (confirmRes.data.paymentStatus === 'SUCCESS') {
        setPaymentReceipt(confirmRes.data);
        try {
          confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
        } catch (e) {}
      } else {
        setPaymentError(confirmRes.data.failureReason || 'Demo payment simulated as failed.');
      }
    } catch (err) {
      setPaymentError(err.response?.data?.message || 'Demo payment failed.');
    } finally {
      setPaymentProcessing(false);
    }
  };

  const handleResetForm = () => {
    setSubmittedApp(null);
    setPaymentReceipt(null);
    setPaymentError('');
    setCalculatedFare(null);
    setFareBreakdown(null);
    setPhotoFile(null);
    setStudentIdFile(null);
    setBonafideFile(null);
    setEmployeeIdFile(null);
    setEmployerCertFile(null);
    setDisabilityCertFile(null);
    setUdidFile(null);
  };

  // Calculate automated validity dates (Start date = Today, Expiry date = Start + 30 / 90 days)
  const selectedPassTypeObj = passTypes.find(p => p.id === Number(passTypeId));
  const isThreeMonths = selectedPassTypeObj?.duration === 'THREE_MONTHS' || selectedPassTypeObj?.duration === 'QUARTERLY';
  const validityDays = isThreeMonths ? 90 : 30;

  const todayDate = new Date();
  const expiryDate = new Date();
  expiryDate.setDate(todayDate.getDate() + validityDays);

  const formattedStartDate = todayDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const formattedExpiryDate = expiryDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  // Filter pass types by currently selected category
  const categoryPassTypes = passTypes.filter(pt => pt.category === selectedCategory);

  // =========================================================================
  // VIEW: APPLICATION CONFIRMATION & PAYMENT SCREEN
  // =========================================================================
  if (submittedApp) {
    const isPaid = paymentReceipt?.paymentStatus === 'SUCCESS';
    const displayPassId = submittedApp.passId || submittedApp.applicationNumber;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Progress Header */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm text-center space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 text-green-700 mx-auto">
            <CheckCircle className="h-8 w-8" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-green-700 bg-green-50 px-2.5 py-1 rounded-full border border-green-200">
              Application Registered
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-2">
              Pass Application Confirmation
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto mt-1">
              Your bus pass application has been securely recorded. Complete fee payment below to transition your application to Depot Administrator review.
            </p>
          </div>

          {/* Unique Bus Pass ID Card */}
          <div className="bg-gradient-to-r from-red-50 via-orange-50 to-amber-50 border-2 border-red-300 rounded-2xl p-5 mt-4 text-left shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 font-mono block">
                  Official Unique Bus Pass ID
                </span>
                <p className="text-2xl sm:text-3xl font-black text-red-700 font-mono tracking-wider mt-0.5">
                  {displayPassId}
                </p>
                <p className="text-[11px] text-gray-600 mt-1">
                  Application Reference: <strong className="font-mono text-gray-900">{submittedApp.applicationNumber}</strong>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyPassId}
                  className="bg-white hover:bg-gray-50 border border-red-300 text-red-700 text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-sm"
                >
                  {copiedPassId ? (
                    <>
                      <Check className="h-4 w-4 text-green-600" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-red-700" /> Copy Pass ID
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 pt-3 border-t border-red-200/60 text-xs">
              <div>
                <span className="text-[10px] text-gray-500 block">Application Status</span>
                <span className={`inline-block font-bold text-[10px] px-2 py-0.5 rounded-full mt-0.5 ${
                  isPaid ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {isPaid ? 'PENDING_APPROVAL' : submittedApp.status || 'PENDING_PAYMENT'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-gray-500 block">Payment Status</span>
                <span className={`inline-block font-bold text-[10px] px-2 py-0.5 rounded-full mt-0.5 ${
                  isPaid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {isPaid ? 'PAID (SUCCESS)' : (submittedApp.paymentStatus || 'UNPAID')}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-gray-500 block">Category</span>
                <span className="font-semibold text-gray-800">{submittedApp.passType?.category?.replace(/_/g, ' ')}</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-500 block">Payable Fee</span>
                <span className="font-black text-red-700 text-sm">₹{submittedApp.calculatedFare}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Travel Details Summary */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2 border-b pb-3 uppercase tracking-wider">
            <Compass className="h-4 w-4 text-red-600" /> Travel Route & Concession Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
              <span className="text-[10px] text-gray-400 block uppercase">Route</span>
              <p className="font-bold text-gray-800 text-sm mt-0.5">
                {submittedApp.route?.routeCode}: {submittedApp.route?.routeName || selectedRoute?.routeName}
              </p>
            </div>
            <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
              <span className="text-[10px] text-gray-400 block uppercase">Boarding & Destination Halts</span>
              <p className="font-bold text-red-700 text-sm mt-0.5">
                {submittedApp.sourceStop?.stopName} → {submittedApp.destinationStop?.stopName}
              </p>
            </div>
          </div>
        </div>

        {/* Payment Error */}
        {paymentError && (
          <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-xl flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
            <p className="text-xs text-red-700 font-semibold">{paymentError}</p>
          </div>
        )}

        {/* Payment Section (Real Payment Gateway Only) */}
        {!isPaid ? (
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-5">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-red-600" /> Pay Concession Fee via Razorpay Gateway
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Secure real payment via UPI, Debit/Credit Cards, or Net Banking for <strong className="text-gray-900">₹{submittedApp.calculatedFare}</strong>.
                </p>
              </div>
              <span className="text-xs bg-red-50 text-red-700 font-extrabold px-3 py-1 rounded-full border border-red-200">
                Fee: ₹{submittedApp.calculatedFare}
              </span>
            </div>

            {/* Gateway Card */}
            <div className="p-4 rounded-xl border-2 border-red-600 bg-red-50/40 shadow-sm">
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-red-700" />
                  <span className="font-bold text-sm text-gray-900">Official Razorpay Payment Gateway</span>
                </div>
                <span className="bg-green-100 text-green-800 text-[10px] font-extrabold px-2 py-0.5 rounded">
                  256-Bit SSL Encrypted
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1">
                Supports all UPI Apps (Google Pay, PhonePe, Paytm, BHIM), RuPay/Visa/Mastercard Debit & Credit Cards, and Indian Nationalized Net Banking.
              </p>
              <div className="mt-3 flex items-center gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1 font-semibold text-gray-700">
                  <ShieldCheck className="h-4 w-4 text-green-600" /> PCI-DSS Level 1 Security
                </span>
                <span>•</span>
                <span>Instant Verified Signature</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/passenger/passes')}
                className="w-full sm:w-auto text-xs text-gray-600 hover:text-gray-800 px-4 py-2.5 rounded-xl border border-gray-300 hover:bg-gray-50 transition"
              >
                Pay Later (Return to My Passes)
              </button>

              <button
                type="button"
                onClick={() => navigate(`/passenger/payment/${submittedApp.id}`, { state: { application: submittedApp, applicationId: submittedApp.id } })}
                className="w-full sm:w-auto bg-red-700 hover:bg-red-800 text-white font-bold text-xs sm:text-sm py-3 px-8 rounded-xl shadow transition flex items-center justify-center gap-2 active:scale-95"
              >
                <CreditCard className="h-4 w-4" /> Proceed to Payment (₹{submittedApp.calculatedFare})
              </button>
            </div>
          </div>
        ) : (
          /* Payment Success Confirmation Card */
          <div className="bg-green-50 border-2 border-green-300 rounded-2xl p-6 shadow-sm space-y-4 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-200 text-green-800 mx-auto">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-xl font-black text-green-950">
                Payment of ₹{submittedApp.calculatedFare} Confirmed!
              </h3>
              <p className="text-xs text-green-800 mt-1 max-w-md mx-auto">
                Transaction Reference: <strong className="font-mono">{paymentReceipt.transactionReference}</strong>.
                Your Pass ID <strong className="font-mono text-red-700">{displayPassId}</strong> is reserved and your application has transitioned to depot administrator review.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowReceiptModal(true)}
                className="bg-white border border-green-300 hover:bg-green-100/50 text-green-900 text-xs font-bold py-2.5 px-4 rounded-xl shadow-sm transition flex items-center gap-1.5"
              >
                <FileText className="h-4 w-4 text-green-700" /> View Payment Receipt
              </button>

              <button
                type="button"
                onClick={() => navigate('/passenger/passes')}
                className="bg-red-700 hover:bg-red-800 text-white text-xs font-bold py-2.5 px-5 rounded-xl shadow transition flex items-center gap-1.5"
              >
                Go to My Passes & Wallet <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleResetForm}
                className="text-xs text-gray-500 hover:text-gray-700 underline px-3 py-2"
              >
                Apply for Another Pass
              </button>
            </div>
          </div>
        )}

        {/* Real Time Payment Gateway Modal */}
        {showRealTimeGateway && (
          <RealTimePaymentGatewayModal
            application={submittedApp}
            onClose={() => setShowRealTimeGateway(false)}
            onSuccess={(receiptData) => {
              setShowRealTimeGateway(false);
              setPaymentReceipt(receiptData);
              try {
                confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
              } catch (e) {}
            }}
          />
        )}

        {/* Receipt Modal */}
        {showReceiptModal && paymentReceipt && (
          <PaymentReceiptModal
            receipt={paymentReceipt}
            onClose={() => setShowReceiptModal(false)}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW: APPLICATION FORM (Category → Pass Type → Route → Fare → Documents → Payment)
  // =========================================================================
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-red-700">Digital Concession Workflow • Tasgaon Taluka</span>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-0.5">
          Apply for Bus Pass
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Select your category, pass duration, and travel route. Upload the required documents to generate your official bus pass.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-xl flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          <p className="text-xs sm:text-sm text-red-700 font-semibold">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* STEP 1: CATEGORY SELECTION (ONLY 3 AUTHORIZED CATEGORIES) */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-black">1</span>
              Select Concession Category
            </h2>
            <span className="text-[11px] text-gray-500">Only 3 official categories active</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {CATEGORIES.map((cat) => {
              const IconComp = cat.icon;
              const isSelected = selectedCategory === cat.key;
              return (
                <div
                  key={cat.key}
                  onClick={() => handleCategorySelect(cat.key)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition select-none flex flex-col justify-between ${
                    isSelected
                      ? 'border-red-600 bg-red-50/50 shadow-sm'
                      : 'border-gray-200 hover:border-red-300 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        isSelected ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'
                      }`}>
                        <IconComp className="h-4 w-4" />
                      </div>
                      <span className="bg-gray-100 text-gray-700 text-[10px] font-bold px-2 py-0.5 rounded">
                        {cat.badge}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-gray-900">{cat.title}</h3>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{cat.subtitle}</p>
                  </div>
                  <div className="mt-3 text-right">
                    <span className={`text-xs font-bold ${isSelected ? 'text-red-700' : 'text-gray-400'}`}>
                      {isSelected ? '✓ Selected' : 'Select'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* STEP 2: PASS TYPE SELECTION (MONTHLY - 30 DAYS & THREE MONTHS - 90 DAYS) */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-black">2</span>
              Select Pass Duration
            </h2>
            <span className="text-[11px] text-gray-500">
              Validity for {CATEGORIES.find(c => c.key === selectedCategory)?.title}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categoryPassTypes.map((pt) => {
              const isSelected = Number(passTypeId) === pt.id;
              const is90Days = pt.duration === 'THREE_MONTHS' || pt.duration === 'QUARTERLY';
              return (
                <div
                  key={pt.id}
                  onClick={() => setPassTypeId(pt.id)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition select-none flex flex-col justify-between ${
                    isSelected
                      ? 'border-red-600 bg-red-50/50 shadow-sm'
                      : 'border-gray-200 hover:border-red-300 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-sm text-gray-900">
                        {is90Days ? 'Three Monthly Pass (90 Days)' : 'Monthly Pass (30 Days)'}
                      </span>
                      <span className="bg-green-100 text-green-800 text-[10px] font-extrabold px-2 py-0.5 rounded">
                        {pt.discountPercentage}% CONCESSION
                      </span>
                    </div>
                    <p className="text-xs text-red-700 font-semibold uppercase tracking-wider">
                      {is90Days ? '90 Days Validity • 75 Travel Days' : '30 Days Validity • 25 Travel Days'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{pt.description}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-gray-100">
                    <span className="text-gray-500">
                      Duration: <strong>{is90Days ? '90 Days' : '30 Days'}</strong>
                    </span>
                    <span className={`font-bold ${isSelected ? 'text-red-700' : 'text-gray-400'}`}>
                      {isSelected ? '✓ Selected' : 'Select'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* STEP 3: ROUTE & HALT SELECTION */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-black">3</span>
              Travel Route & Boarding Halts
            </h2>
            <span className="text-[11px] text-gray-500">MSRTC Tasgaon Division</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                Select Route
              </label>
              <select
                value={routeId}
                onChange={(e) => setRouteId(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
              >
                <option value="">-- Choose Route --</option>
                {routes.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.routeCode}: {r.routeName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                Source (Boarding) Stop
              </label>
              <select
                value={sourceStopId}
                onChange={(e) => handleSourceStopChange(e.target.value)}
                required
                disabled={!routeId}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none disabled:bg-gray-100"
              >
                <option value="">-- Boarding Stop --</option>
                {routeStops.map(rs => {
                  const stopIdVal = rs.stop?.id || rs.id;
                  return (
                    <option key={stopIdVal} value={stopIdVal}>
                      {rs.stopSequence ? `${rs.stopSequence}. ` : ''}{rs.stop?.stopName || 'Stop'}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                Destination Stop
              </label>
              <select
                value={destinationStopId}
                onChange={(e) => setDestinationStopId(e.target.value)}
                required
                disabled={!routeId}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none disabled:bg-gray-100"
              >
                <option value="">-- Destination Stop --</option>
                {routeStops.map(rs => {
                  const stopIdVal = rs.stop?.id || rs.id;
                  const currentSrcSeq = routeStops.find(s => String(s.stop?.id || s.id) === String(sourceStopId))?.stopSequence || 0;
                  const isPrecedingOrEqual = currentSrcSeq > 0 && rs.stopSequence <= currentSrcSeq;
                  return (
                    <option
                      key={stopIdVal}
                      value={stopIdVal}
                      disabled={isPrecedingOrEqual}
                    >
                      {rs.stopSequence ? `${rs.stopSequence}. ` : ''}{rs.stop?.stopName || 'Stop'}
                      {isPrecedingOrEqual ? (rs.stopSequence === currentSrcSeq ? ' (Current Boarding)' : ' (Reverse - Select Return Route)') : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </div>

        {/* STEP 4: FARE & AUTOMATED VALIDITY SUMMARY */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-black">4</span>
              Automated Fare & Validity Calculation
            </h2>
            <span className="text-[11px] text-green-700 font-bold bg-green-50 px-2 py-0.5 rounded border border-green-200">
              Auto-calculated
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            {/* Validity Duration & Dates */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
              <div className="flex items-center gap-1.5 text-gray-700 font-bold text-xs">
                <Calendar className="h-4 w-4 text-red-600" /> Pass Validity Range
              </div>
              <div className="pt-1">
                <p className="text-gray-500 text-[11px]">Valid from:</p>
                <p className="font-bold text-gray-900">{formattedStartDate}</p>
                <p className="text-gray-500 text-[11px] mt-1">Expiry Date ({validityDays} Days):</p>
                <p className="font-bold text-red-700">{formattedExpiryDate}</p>
              </div>
            </div>

            {/* Travel Segment */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
              <div className="flex items-center gap-1.5 text-gray-700 font-bold text-xs">
                <Bus className="h-4 w-4 text-red-600" /> Route & Stage Segment
              </div>
              <div className="pt-1">
                <p className="text-gray-500 text-[11px]">Distance:</p>
                <p className="font-bold text-gray-900">{fareBreakdown ? `${fareBreakdown.distanceKm} km` : 'Select stops'}</p>
                <p className="text-gray-500 text-[11px] mt-1">Single Ticket Rate:</p>
                <p className="font-bold text-gray-900">{fareBreakdown ? `₹${fareBreakdown.singleJourneyFare}` : '₹-'}</p>
              </div>
            </div>

            {/* Concession Breakdown */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
              <div className="flex items-center gap-1.5 text-gray-700 font-bold text-xs">
                <CreditCard className="h-4 w-4 text-red-600" /> Concession Fee Payable
              </div>
              <div className="pt-1">
                <p className="text-gray-500 text-[11px]">Total Commuter Trips:</p>
                <p className="font-bold text-gray-900">{fareBreakdown ? `${fareBreakdown.totalTrips} Trips` : '-'}</p>
                <p className="text-gray-500 text-[11px] mt-1">Net Concession Fee:</p>
                <p className="text-xl font-black text-red-700">₹{loadingFare ? '...' : (calculatedFare || 0)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* STEP 5: CATEGORY-WISE REQUIRED DOCUMENT UPLOADS */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-black">5</span>
              Category-Wise Required Documents
            </h2>
            <span className="text-[11px] text-gray-500">PDF, JPG, JPEG, PNG (Max 10MB)</span>
          </div>

          {/* STUDENT CATEGORY FIELDS & UPLOADS */}
          {selectedCategory === 'STUDENT' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                    College / School Name (Tasgaon) *
                  </label>
                  <input
                    type="text"
                    required
                    value={institutionName}
                    onChange={(e) => setInstitutionName(e.target.value)}
                    placeholder="e.g. Padmabhushan Vasantraodada Patil College"
                    className="w-full border border-gray-300 rounded-lg p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                    Student Roll / PRN Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={studentIdNumber}
                    onChange={(e) => setStudentIdNumber(e.target.value)}
                    placeholder="e.g. PRN-2026-9041"
                    className="w-full border border-gray-300 rounded-lg p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                {/* 1. Student ID Card */}
                <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                  <label className="cursor-pointer block">
                    <span className="text-xs font-bold text-gray-800 block mb-1">1. Student ID Card *</span>
                    <span className="text-[10px] text-gray-400 block mb-2">School/College Identity Card</span>
                    <input
                      type="file"
                      required
                      accept="image/*,.pdf"
                      onChange={(e) => setStudentIdFile(e.target.files[0])}
                      className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                    />
                  </label>
                  {studentIdFile && <p className="text-[10px] text-green-600 font-bold mt-1">✓ {studentIdFile.name}</p>}
                </div>

                {/* 2. Bonafide Certificate */}
                <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                  <label className="cursor-pointer block">
                    <span className="text-xs font-bold text-gray-800 block mb-1">2. Bonafide Certificate *</span>
                    <span className="text-[10px] text-gray-400 block mb-2">Issued by School/College Principal</span>
                    <input
                      type="file"
                      required
                      accept="image/*,.pdf"
                      onChange={(e) => setBonafideFile(e.target.files[0])}
                      className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                    />
                  </label>
                  {bonafideFile && <p className="text-[10px] text-green-600 font-bold mt-1">✓ {bonafideFile.name}</p>}
                </div>

                {/* 3. Passport Photo */}
                <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                  <label className="cursor-pointer block">
                    <span className="text-xs font-bold text-gray-800 block mb-1">3. Passport Photograph *</span>
                    <span className="text-[10px] text-gray-400 block mb-2">Recent Passport Size Photo</span>
                    <input
                      type="file"
                      required
                      accept="image/*"
                      onChange={(e) => setPhotoFile(e.target.files[0])}
                      className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                    />
                  </label>
                  {photoFile && <p className="text-[10px] text-green-600 font-bold mt-1">✓ {photoFile.name}</p>}
                </div>
              </div>
            </div>
          )}

          {/* SERVICE PASS CATEGORY FIELDS & UPLOADS */}
          {selectedCategory === 'SERVICE_PASS' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                    Employer / Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="e.g. Maharashtra State Electricity Board / Bank of India"
                    className="w-full border border-gray-300 rounded-lg p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                    Employee ID Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={employeeIdNumber}
                    onChange={(e) => setEmployeeIdNumber(e.target.value)}
                    placeholder="e.g. EMP-TAS-204"
                    className="w-full border border-gray-300 rounded-lg p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                {/* 1. Employee ID Card */}
                <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                  <label className="cursor-pointer block">
                    <span className="text-xs font-bold text-gray-800 block mb-1">1. Employee ID Card *</span>
                    <span className="text-[10px] text-gray-400 block mb-2">Company / Department ID Card</span>
                    <input
                      type="file"
                      required
                      accept="image/*,.pdf"
                      onChange={(e) => setEmployeeIdFile(e.target.files[0])}
                      className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                    />
                  </label>
                  {employeeIdFile && <p className="text-[10px] text-green-600 font-bold mt-1">✓ {employeeIdFile.name}</p>}
                </div>

                {/* 2. Employer Certificate */}
                <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                  <label className="cursor-pointer block">
                    <span className="text-xs font-bold text-gray-800 block mb-1">2. Employer Certificate *</span>
                    <span className="text-[10px] text-gray-400 block mb-2">Employment Proof or HR Letter</span>
                    <input
                      type="file"
                      required
                      accept="image/*,.pdf"
                      onChange={(e) => setEmployerCertFile(e.target.files[0])}
                      className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                    />
                  </label>
                  {employerCertFile && <p className="text-[10px] text-green-600 font-bold mt-1">✓ {employerCertFile.name}</p>}
                </div>

                {/* 3. Passport Photo */}
                <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                  <label className="cursor-pointer block">
                    <span className="text-xs font-bold text-gray-800 block mb-1">3. Passport Photograph *</span>
                    <span className="text-[10px] text-gray-400 block mb-2">Recent Passport Size Photo</span>
                    <input
                      type="file"
                      required
                      accept="image/*"
                      onChange={(e) => setPhotoFile(e.target.files[0])}
                      className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                    />
                  </label>
                  {photoFile && <p className="text-[10px] text-green-600 font-bold mt-1">✓ {photoFile.name}</p>}
                </div>
              </div>
            </div>
          )}

          {/* PHYSICALLY DISABLED CATEGORY FIELDS & UPLOADS */}
          {selectedCategory === 'PHYSICALLY_DISABLED' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  UDID / Disability Certificate Number *
                </label>
                <input
                  type="text"
                  required
                  value={disabilityIdNumber}
                  onChange={(e) => setDisabilityIdNumber(e.target.value)}
                  placeholder="e.g. MH24-DIS-8910 or UDID Number"
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-red-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                {/* 1. Disability Certificate */}
                <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                  <label className="cursor-pointer block">
                    <span className="text-xs font-bold text-gray-800 block mb-1">1. Disability Certificate *</span>
                    <span className="text-[10px] text-gray-400 block mb-2">Authorized Medical Authority</span>
                    <input
                      type="file"
                      required
                      accept="image/*,.pdf"
                      onChange={(e) => setDisabilityCertFile(e.target.files[0])}
                      className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                    />
                  </label>
                  {disabilityCertFile && <p className="text-[10px] text-green-600 font-bold mt-1">✓ {disabilityCertFile.name}</p>}
                </div>

                {/* 2. UDID Card */}
                <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                  <label className="cursor-pointer block">
                    <span className="text-xs font-bold text-gray-800 block mb-1">2. UDID Card (If available)</span>
                    <span className="text-[10px] text-gray-400 block mb-2">Govt UDID Smart Card</span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setUdidFile(e.target.files[0])}
                      className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                    />
                  </label>
                  {udidFile && <p className="text-[10px] text-green-600 font-bold mt-1">✓ {udidFile.name}</p>}
                </div>

                {/* 3. Passport Photo */}
                <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition">
                  <label className="cursor-pointer block">
                    <span className="text-xs font-bold text-gray-800 block mb-1">3. Passport Photograph *</span>
                    <span className="text-[10px] text-gray-400 block mb-2">Recent Passport Size Photo</span>
                    <input
                      type="file"
                      required
                      accept="image/*"
                      onChange={(e) => setPhotoFile(e.target.files[0])}
                      className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                    />
                  </label>
                  {photoFile && <p className="text-[10px] text-green-600 font-bold mt-1">✓ {photoFile.name}</p>}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* STEP 6: SUBMIT PASS APPLICATION & PROCEED TO PAYMENT */}
        <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white p-6 rounded-2xl shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-xs text-yellow-400 font-semibold uppercase tracking-wider">
              Ready to Submit • {CATEGORIES.find(c => c.key === selectedCategory)?.title} Pass
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold text-white">
                ₹{loadingFare ? '...' : (calculatedFare || 0)}
              </span>
              <span className="text-xs text-green-400 font-medium">
                ({validityDays} Days Validity • {formattedStartDate} to {formattedExpiryDate})
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              One trip per calendar day rule enforced by Tasgaon Conductor terminals.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting || loadingFare || !routeId}
            className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 px-8 rounded-xl shadow-lg transition flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
          >
            {submitting ? 'Submitting Application...' : 'Proceed to Payment & Review'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ApplyPassPage;
