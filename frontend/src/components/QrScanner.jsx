import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  RefreshCw,
  AlertTriangle,
  ShieldAlert,
  HelpCircle,
  SwitchCamera,
  CheckCircle2,
  Lock,
  Wifi
} from 'lucide-react';

/**
 * Enterprise-grade, dual-device QR Scanner Component
 * Supports Laptop/Desktop Webcams and Android/iOS Mobile Cameras (Rear/Environment by default).
 * Enforces browser security guidelines (Secure Context / HTTPS requirement for LAN IP testing).
 */
const QrScanner = ({
  onScan,
  scannerActive = true,
  onScannerActiveChange,
  isVerifying = false,
  lastScannedCode = null
}) => {
  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [errorType, setErrorType] = useState(null); // 'INSECURE_HTTP' | 'PERMISSION_DENIED' | 'NOT_FOUND' | 'IN_USE' | 'UNSUPPORTED' | 'GENERIC'
  const [showHttpsInfo, setShowHttpsInfo] = useState(false);
  const [cooldown, setCooldown] = useState(false);

  const html5QrCodeRef = useRef(null);
  const lastScannedRef = useRef('');
  const lastScanTimestampRef = useRef(0);
  const readerElementId = 'tasgaon-qr-reader-container';

  // Check if current context is secure (HTTPS or localhost)
  const isSecureEnvironment = () => {
    if (typeof window === 'undefined') return true;
    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '[::1]';
    return window.isSecureContext || isLocal;
  };

  // Helper to detect rear/back camera from label or settings
  const isRearCamera = (label = '') => {
    return /back|rear|environment|facing\s*back|camera2\s*0/i.test(label);
  };

  /**
   * Stop camera scanning cleanly, releasing media stream tracks
   */
  const stopScanner = useCallback(async () => {
    try {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        await html5QrCodeRef.current.stop();
      }
    } catch (err) {
      // Ignore errors when stopping already stopped scanner
    } finally {
      setIsScanning(false);
      if (onScannerActiveChange) {
        onScannerActiveChange(false);
      }
    }
  }, [onScannerActiveChange]);

  /**
   * Start scanning using selected camera ID or environment facingMode
   */
  const startScanner = useCallback(
    async (cameraIdToUse = selectedCameraId) => {
      setErrorMessage(null);
      setErrorType(null);

      // 1. Check for browser MediaDevices support
      if (typeof navigator === 'undefined' || !navigator.mediaDevices) {
        if (!isSecureEnvironment()) {
          setErrorType('INSECURE_HTTP');
          setErrorMessage(
            'Camera access requires a Secure Context (HTTPS). When opening the app over a LAN IP (e.g. 192.168.x.x) on mobile, browsers strictly disable camera access unless served over HTTPS or localhost.'
          );
        } else {
          setErrorType('UNSUPPORTED');
          setErrorMessage('Your browser does not support mediaDevices camera streaming API.');
        }
        return;
      }

      try {
        // Ensure previous scanner instance is stopped
        if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
          await html5QrCodeRef.current.stop();
        }

        if (!html5QrCodeRef.current) {
          html5QrCodeRef.current = new Html5Qrcode(readerElementId);
        }

        // Camera config / constraints
        let cameraConfig;
        if (cameraIdToUse) {
          cameraConfig = { deviceId: { exact: cameraIdToUse } };
        } else {
          // Default to environment facing rear camera for mobile, browser will fallback to webcam if desktop
          cameraConfig = { facingMode: 'environment' };
        }

        const qrboxConfig = (viewfinderWidth, viewfinderHeight) => {
          const minDim = Math.min(viewfinderWidth, viewfinderHeight);
          const boxSize = Math.floor(minDim * 0.72);
          return {
            width: Math.max(180, Math.min(boxSize, 320)),
            height: Math.max(180, Math.min(boxSize, 320))
          };
        };

        const config = {
          fps: 12,
          qrbox: qrboxConfig,
          aspectRatio: 1.0,
          disableFlip: false
        };

        await html5QrCodeRef.current.start(
          cameraConfig,
          config,
          (decodedText) => {
            const now = Date.now();
            // Accidental duplicate scan prevention (3-second client debounce for identical payload)
            if (
              lastScannedRef.current === decodedText &&
              now - lastScanTimestampRef.current < 3000
            ) {
              return;
            }

            lastScannedRef.current = decodedText;
            lastScanTimestampRef.current = now;
            setCooldown(true);
            setTimeout(() => setCooldown(false), 2000);

            if (onScan) {
              onScan(decodedText);
            }
          },
          () => {
            // Frame search callback (ignore continuously scanning non-QR frames)
          }
        );

        setIsScanning(true);
        if (onScannerActiveChange) {
          onScannerActiveChange(true);
        }

        // Once camera permission is granted, enumerate cameras to populate descriptive labels
        try {
          const devices = await Html5Qrcode.getCameras();
          if (Array.isArray(devices) && devices.length > 0) {
            setCameras(devices);
            if (!cameraIdToUse) {
              const rear = devices.find((d) => isRearCamera(d.label));
              setSelectedCameraId(rear ? rear.id : devices[0].id);
            }
          }
        } catch (e) {
          // Camera list refresh failed silently
        }
      } catch (err) {
        console.error('Html5Qrcode start error:', err);
        const errStr = (err && (err.name || err.message || err.toString())) || '';

        if (
          errStr.includes('NotAllowedError') ||
          errStr.includes('Permission') ||
          errStr.includes('denied')
        ) {
          setErrorType('PERMISSION_DENIED');
          setErrorMessage(
            'Camera permission was denied. Please allow camera permissions in your browser address bar or settings.'
          );
        } else if (
          errStr.includes('NotFoundError') ||
          errStr.includes('DevicesNotFoundError')
        ) {
          setErrorType('NOT_FOUND');
          setErrorMessage('No camera hardware found on this device.');
        } else if (
          errStr.includes('NotReadableError') ||
          errStr.includes('TrackStartError') ||
          errStr.includes('in use')
        ) {
          setErrorType('IN_USE');
          setErrorMessage(
            'Camera is in use by another application or tab. Please close other camera apps and retry.'
          );
        } else if (errStr.includes('OverconstrainedError')) {
          // Facing mode constraint failed, fallback to any available camera
          try {
            const devices = await Html5Qrcode.getCameras();
            if (devices && devices.length > 0 && cameraIdToUse !== devices[0].id) {
              return await startScanner(devices[0].id);
            }
          } catch (e) {}
          if (cameraIdToUse !== '') {
            return await startScanner('');
          } else {
            setErrorType('GENERIC');
            setErrorMessage('Unable to activate the requested camera constraints. Please select a camera from the dropdown.');
          }
        } else {
          setErrorType('GENERIC');
          setErrorMessage(
            'Could not start camera scanner. Please verify your camera connection and permissions.'
          );
        }
        setIsScanning(false);
        if (onScannerActiveChange) {
          onScannerActiveChange(false);
        }
      }
    },
    [selectedCameraId, onScan, onScannerActiveChange]
  );

  // Initial camera discovery
  useEffect(() => {
    let isMounted = true;

    const discoverCameras = async () => {
      if (!isSecureEnvironment() && (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)) {
        setErrorType('INSECURE_HTTP');
        setErrorMessage(
          'Insecure HTTP connection detected on LAN IP. Browsers restrict camera access to HTTPS or localhost.'
        );
        return;
      }

      try {
        const devices = await Html5Qrcode.getCameras();
        if (!isMounted) return;

        if (devices && devices.length > 0) {
          setCameras(devices);
          // Auto-select rear camera for mobile if present, otherwise first available (laptop webcam)
          const rearCam = devices.find((d) => isRearCamera(d.label));
          const initialId = rearCam ? rearCam.id : devices[0].id;
          setSelectedCameraId(initialId);

          if (scannerActive) {
            startScanner(initialId);
          }
        } else {
          if (scannerActive) {
            // Even if getCameras returns empty (e.g. before prompt in some mobile browsers), start() triggers permission prompt
            startScanner();
          }
        }
      } catch (err) {
        if (!isMounted) return;
        // Still attempt default start to trigger browser permission request prompt
        if (scannerActive) {
          startScanner();
        }
      }
    };

    discoverCameras();

    return () => {
      isMounted = false;
      // Stop camera tracks cleanly when component unmounts or user navigates away
      if (html5QrCodeRef.current) {
        if (html5QrCodeRef.current.isScanning) {
          html5QrCodeRef.current
            .stop()
            .then(() => html5QrCodeRef.current.clear())
            .catch(() => {});
        } else {
          try {
            html5QrCodeRef.current.clear();
          } catch (e) {}
        }
      }
    };
  }, []);

  // Handle external scannerActive prop change
  useEffect(() => {
    if (scannerActive && !isScanning) {
      startScanner(selectedCameraId);
    } else if (!scannerActive && isScanning) {
      stopScanner();
    }
  }, [scannerActive]);

  // Handle camera switch via dropdown
  const handleCameraChange = (e) => {
    const newId = e.target.value;
    setSelectedCameraId(newId);
    if (isScanning) {
      stopScanner().then(() => {
        startScanner(newId);
      });
    }
  };

  // Flip camera toggle (cycle through cameras)
  const handleFlipCamera = () => {
    if (cameras.length < 2) return;
    const currentIndex = cameras.findIndex((c) => c.id === selectedCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    const nextCamera = cameras[nextIndex];
    setSelectedCameraId(nextCamera.id);
    if (isScanning) {
      stopScanner().then(() => {
        startScanner(nextCamera.id);
      });
    }
  };

  return (
    <div className="w-full space-y-3">
      {/* HTTPS / LAN Warning Banner if accessed insecurely */}
      {!isSecureEnvironment() && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-xs text-amber-900 shadow-sm flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <p className="font-bold">Insecure Connection Notice (HTTP on LAN)</p>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Camera access from a mobile phone or another device connected via LAN IP requires a
              secure context (<strong>HTTPS</strong>). Browsers allow camera on{' '}
              <code>http://localhost</code>, but block <code>getUserMedia</code> on LAN IPs (e.g.{' '}
              <code>http://192.168.x.x:5173</code>) without SSL/TLS.
            </p>
            <button
              type="button"
              onClick={() => setShowHttpsInfo(!showHttpsInfo)}
              className="text-amber-800 font-bold underline hover:text-amber-950 inline-flex items-center gap-1"
            >
              <HelpCircle className="h-3 w-3" />
              {showHttpsInfo ? 'Hide HTTPS Guide' : 'How to enable HTTPS for Android testing'}
            </button>
            {showHttpsInfo && (
              <div className="mt-2 p-2.5 bg-white/80 rounded-lg border border-amber-200 text-[11px] text-gray-800 space-y-1 font-sans">
                <p className="font-semibold text-gray-900">Options for Mobile Android Testing:</p>
                <ol className="list-decimal pl-4 space-y-1 text-gray-700">
                  <li>
                    <strong>ngrok HTTPS Tunnel (Recommended for Real Android Testing):</strong> Run{' '}
                    <code>ngrok http 5173</code> in your terminal and open the generated{' '}
                    <code>https://&lt;subdomain&gt;.ngrok-free.app</code> URL on your Android phone.
                    Browsers trust ngrok's public SSL certificate immediately with full camera access.
                  </li>
                  <li>
                    <strong>Chrome Port Forwarding (Recommended for USB debugging):</strong> Connect
                    phone via USB, open <code>chrome://inspect</code> on your PC, forward port 5173
                    to <code>localhost:5173</code>, and navigate to{' '}
                    <code>http://localhost:5173</code> on phone Chrome (treated as Secure Context!).
                  </li>
                  <li>
                    <strong>Chrome Flag (Dev Only):</strong> On mobile Chrome, open{' '}
                    <code>chrome://flags/#unsafely-treat-insecure-origin-as-secure</code> and add
                    your PC's LAN IP (e.g. <code>http://192.168.x.x:5173</code>).
                  </li>
                </ol>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Camera Controls Bar: Switcher, Start/Stop, Flip */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-200 text-xs">
        {/* Camera Selector Dropdown */}
        <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
          <Camera className="h-4 w-4 text-red-600 flex-shrink-0" />
          {cameras.length > 0 ? (
            <select
              value={selectedCameraId}
              onChange={handleCameraChange}
              className="bg-white border border-gray-300 rounded-lg px-2.5 py-1 text-xs font-medium text-gray-800 focus:ring-2 focus:ring-red-600 focus:outline-none w-full truncate"
            >
              {cameras.map((cam, idx) => (
                <option key={cam.id || idx} value={cam.id}>
                  {cam.label || `Camera ${idx + 1}`} {isRearCamera(cam.label) ? '(Rear Camera)' : ''}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-gray-500 font-medium truncate">
              {isScanning ? 'Default Camera Active' : 'Select Camera'}
            </span>
          )}

          {/* Quick Flip Camera Button (if multiple cameras detected) */}
          {cameras.length > 1 && (
            <button
              type="button"
              onClick={handleFlipCamera}
              title="Switch between front and rear cameras"
              className="p-1.5 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded-lg transition shadow-sm flex items-center justify-center flex-shrink-0"
            >
              <SwitchCamera className="h-3.5 w-3.5 text-gray-700" />
            </button>
          )}
        </div>

        {/* Start / Stop Scanner Controls */}
        <div className="flex items-center gap-2">
          {isScanning ? (
            <button
              type="button"
              onClick={stopScanner}
              className="bg-gray-800 hover:bg-gray-900 text-white font-bold px-3 py-1.5 rounded-lg shadow-sm transition flex items-center gap-1.5 text-xs"
            >
              <CameraOff className="h-3.5 w-3.5 text-red-400" /> Stop Camera
            </button>
          ) : (
            <button
              type="button"
              onClick={() => startScanner(selectedCameraId)}
              className="bg-red-700 hover:bg-red-800 text-white font-bold px-3 py-1.5 rounded-lg shadow-sm transition flex items-center gap-1.5 text-xs"
            >
              <Camera className="h-3.5 w-3.5 text-white" /> Start Camera
            </button>
          )}
        </div>
      </div>

      {/* Main Scanner Viewport Container */}
      <div className="relative w-full aspect-square max-w-sm sm:max-w-md mx-auto rounded-2xl overflow-hidden border-2 border-gray-300 bg-black shadow-inner flex items-center justify-center">
        {/* html5-qrcode attaches video element inside this div */}
        <div
          id={readerElementId}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            isScanning ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />

        {/* Live scanning overlay with laser line when actively scanning */}
        {isScanning && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
            {/* Viewfinder Target Framing Corners */}
            <div className="w-[68%] h-[68%] relative border-2 border-dashed border-white/40 rounded-xl">
              {/* Top-Left Corner */}
              <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-red-500 rounded-tl" />
              {/* Top-Right Corner */}
              <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-red-500 rounded-tr" />
              {/* Bottom-Left Corner */}
              <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-red-500 rounded-bl" />
              {/* Bottom-Right Corner */}
              <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-red-500 rounded-br" />

              {/* Animated Laser Scan Line */}
              <div className="absolute inset-x-2 top-0 h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_12px_#ef4444] animate-pulse" />
            </div>

            {/* Target Guidance Prompt */}
            <span className="mt-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur text-[11px] text-white font-medium tracking-wide">
              Align Bus Pass QR inside square
            </span>
          </div>
        )}

        {/* Verification in Progress overlay */}
        {isVerifying && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center text-white space-y-2 z-10">
            <RefreshCw className="h-8 w-8 text-yellow-400 animate-spin" />
            <span className="text-xs font-bold uppercase tracking-wider">Verifying with Server...</span>
          </div>
        )}

        {/* Paused / Standby State View */}
        {!isScanning && !errorMessage && (
          <div className="absolute inset-0 bg-gray-900/90 text-white flex flex-col items-center justify-center p-6 text-center space-y-3 z-10">
            <div className="w-14 h-14 rounded-2xl bg-gray-800 border border-gray-700 flex items-center justify-center text-gray-400 shadow">
              <Camera className="h-7 w-7 text-gray-300" />
            </div>
            <div>
              <p className="font-bold text-sm text-gray-100">Camera Scanner Paused</p>
              <p className="text-xs text-gray-400 mt-0.5 max-w-xs">
                Camera is off to preserve battery and prevent accidental duplicate scans.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startScanner(selectedCameraId)}
              className="mt-1 bg-red-700 hover:bg-red-800 text-white font-bold px-4 py-2 rounded-xl shadow-lg text-xs flex items-center gap-1.5 transition active:scale-95"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Scan Again / Start Scanner
            </button>
          </div>
        )}

        {/* Error State View */}
        {errorMessage && (
          <div className="absolute inset-0 bg-gray-900/95 text-white flex flex-col items-center justify-center p-6 text-center space-y-3 z-10">
            <div className="w-12 h-12 rounded-xl bg-red-950/80 border border-red-500/50 flex items-center justify-center text-red-400 shadow">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="font-bold text-sm text-red-200">
                {errorType === 'PERMISSION_DENIED'
                  ? 'Camera Permission Required'
                  : errorType === 'INSECURE_HTTP'
                  ? 'HTTPS Connection Required'
                  : errorType === 'NOT_FOUND'
                  ? 'No Camera Found'
                  : 'Scanner Initialization Error'}
              </p>
              <p className="text-[11px] text-gray-300 max-w-xs leading-relaxed">{errorMessage}</p>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => startScanner(selectedCameraId)}
                className="bg-red-700 hover:bg-red-800 text-white font-bold px-3.5 py-1.5 rounded-lg shadow text-xs flex items-center gap-1.5 transition"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Try Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Cooldown toast badge */}
      {cooldown && (
        <div className="text-center">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-700 bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full">
            <CheckCircle2 className="h-3 w-3" /> QR Captured • Validating
          </span>
        </div>
      )}
    </div>
  );
};

export default QrScanner;
