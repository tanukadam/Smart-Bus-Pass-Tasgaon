import React, { useState, useRef, useEffect } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Upload,
  Image as ImageIcon,
  XCircle,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  FileCheck,
  FolderOpen
} from 'lucide-react';

const DECODER_ELEMENT_ID = 'tasgaon-qr-file-decoder-surface';

/**
 * Enterprise QR Photo Uploader Component
 * Allows conductors to upload and decode QR codes from Android Gallery or Laptop files.
 * - Supports JPG, JPEG, PNG, WEBP.
 * - Decodes QR locally in the browser (no camera permission required, no unnecessary image uploads).
 * - Displays image preview, detection status, and provides Remove & Upload Another actions.
 */
const QrPhotoUploader = ({ onScan, isVerifying, onClear, lastScannedCode }) => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDecoding, setIsDecoding] = useState(false);
  const [decodeError, setDecodeError] = useState(null);
  const [detectedToken, setDetectedToken] = useState(null);
  const fileInputRef = useRef(null);
  const html5QrCodeRef = useRef(null);

  // Initialize decoder container reference
  useEffect(() => {
    return () => {
      if (selectedImage) {
        URL.revokeObjectURL(selectedImage);
      }
      if (html5QrCodeRef.current) {
        try {
          html5QrCodeRef.current.clear();
        } catch (e) {}
      }
    };
  }, []);

  const decodeImageFile = async (file) => {
    if (!file) return;

    // Validate format
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    const validExtensions = /\.(jpe?g|png|webp)$/i;
    const isValidType = validTypes.includes(file.type.toLowerCase()) || validExtensions.test(file.name);

    if (!isValidType) {
      setDecodeError('Unsupported file format. Please upload a JPG, JPEG, PNG, or WEBP image.');
      return;
    }

    // Set preview
    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
    }
    const previewUrl = URL.createObjectURL(file);
    setSelectedImage(previewUrl);
    setSelectedFile(file);
    setDecodeError(null);
    setDetectedToken(null);
    setIsDecoding(true);

    if (onClear) {
      onClear();
    }

    try {
      if (!html5QrCodeRef.current) {
        html5QrCodeRef.current = new Html5Qrcode(DECODER_ELEMENT_ID);
      }

      // Read and decode the QR code directly from the uploaded image locally
      const decodedText = await html5QrCodeRef.current.scanFile(file, false);

      if (!decodedText || !decodedText.trim()) {
        throw new Error('Empty QR code payload');
      }

      setDetectedToken(decodedText.trim());
      setIsDecoding(false);

      // Prevent repeated verification of the exact same scan
      if (onScan) {
        onScan(decodedText.trim());
      }
    } catch (err) {
      console.warn('QR file decoding failed:', err);
      setIsDecoding(false);
      setDetectedToken(null);
      setDecodeError(
        'No QR code detected in the selected image. Please ensure the QR code is clear, well-lit, and not cropped or blurry.'
      );
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      decodeImageFile(file);
    }
    // Reset input value so re-selecting same file triggers onChange
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleRemovePhoto = () => {
    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
    }
    setSelectedImage(null);
    setSelectedFile(null);
    setDecodeError(null);
    setDetectedToken(null);
    setIsDecoding(false);
    if (onClear) {
      onClear();
    }
  };

  const handleUploadAnother = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Hidden DOM element required by Html5Qrcode for offscreen image processing */}
      <div id={DECODER_ELEMENT_ID} className="hidden" aria-hidden="true" />

      {/* Hidden file input supporting Android Gallery, Camera Roll & Laptop filesystem */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Upload Zone / Drop Area when no image is selected */}
      {!selectedImage ? (
        <div
          onClick={handleUploadAnother}
          className="w-full border-2 border-dashed border-gray-300 hover:border-red-500 rounded-2xl p-6 sm:p-8 bg-gray-50/80 hover:bg-red-50/40 transition cursor-pointer text-center group flex flex-col items-center justify-center gap-3"
        >
          <div className="w-14 h-14 rounded-2xl bg-white border border-gray-200 group-hover:border-red-300 group-hover:bg-red-50 text-gray-500 group-hover:text-red-700 flex items-center justify-center shadow-sm transition">
            <Upload className="h-7 w-7 transition-transform group-hover:-translate-y-0.5" />
          </div>

          <div>
            <p className="text-sm font-bold text-gray-900 group-hover:text-red-700 transition">
              Select or Upload QR Code Photo
            </p>
            <p className="text-xs text-gray-500 mt-1 max-w-sm">
              Tap to browse from <strong>Android Gallery</strong> or <strong>Laptop files</strong>. Supports JPG, JPEG, PNG and WEBP.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <span className="text-[10px] font-bold uppercase tracking-wider bg-white text-gray-600 px-2.5 py-1 rounded-full border border-gray-200">
              No Camera Permission Needed
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-white text-gray-600 px-2.5 py-1 rounded-full border border-gray-200">
              Local Browser Decoding
            </span>
          </div>

          <button
            type="button"
            className="mt-2 bg-red-700 hover:bg-red-800 text-white font-bold text-xs px-4 py-2 rounded-xl shadow transition flex items-center gap-1.5"
          >
            <FolderOpen className="h-3.5 w-3.5" /> Browse Photos
          </button>
        </div>
      ) : (
        /* Image Preview Card with Actions */
        <div className="bg-gray-50 rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
              <ImageIcon className="h-4 w-4 text-red-600" />
              <span>Selected Pass Photo Preview</span>
              {selectedFile && (
                <span className="text-gray-400 font-normal">
                  ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUploadAnother}
                className="bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold px-2.5 py-1 rounded-lg text-xs shadow-xs transition flex items-center gap-1"
              >
                <Upload className="h-3 w-3" /> Upload Another Photo
              </button>
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold px-2.5 py-1 rounded-lg text-xs shadow-xs transition flex items-center gap-1"
              >
                <XCircle className="h-3 w-3" /> Remove Photo
              </button>
            </div>
          </div>

          {/* Centered Image Preview Container */}
          <div className="relative max-w-xs sm:max-w-sm mx-auto aspect-square rounded-xl overflow-hidden border border-gray-300 bg-white shadow-inner flex items-center justify-center p-2">
            <img
              src={selectedImage}
              alt="Uploaded QR Code Preview"
              className="max-w-full max-h-full object-contain rounded-lg"
            />

            {/* Decoding in Progress Spinner Overlay */}
            {isDecoding && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center text-white space-y-2">
                <RefreshCw className="h-7 w-7 text-yellow-400 animate-spin" />
                <span className="text-xs font-bold tracking-wide uppercase">
                  Reading QR Code Locally...
                </span>
              </div>
            )}
          </div>

          {/* Status Message Badges */}
          {detectedToken && !isVerifying && (
            <div className="p-3 bg-green-50 border border-green-300 rounded-xl text-xs text-green-900 flex items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                <div>
                  <span className="font-bold">QR Code Successfully Decoded</span>
                  <p className="text-[11px] font-mono text-green-800 truncate max-w-xs sm:max-w-md">
                    {detectedToken}
                  </p>
                </div>
              </div>
              <span className="text-[10px] bg-green-200 text-green-900 px-2 py-0.5 rounded font-bold uppercase flex-shrink-0">
                Extracted
              </span>
            </div>
          )}

          {isVerifying && (
            <div className="p-3 bg-blue-50 border border-blue-300 rounded-xl text-xs text-blue-900 flex items-center gap-2 shadow-xs">
              <RefreshCw className="h-4 w-4 text-blue-600 animate-spin flex-shrink-0" />
              <span className="font-semibold">
                Verifying bus pass with Tasgaon transit server...
              </span>
            </div>
          )}

          {/* Decode Error Alert */}
          {decodeError && (
            <div className="p-3.5 bg-red-50 border border-red-300 rounded-xl text-xs text-red-950 space-y-2 shadow-xs">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">QR Detection Failed</p>
                  <p className="text-[11px] text-red-800 leading-relaxed mt-0.5">
                    {decodeError}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 pt-1 border-t border-red-200/60">
                <button
                  type="button"
                  onClick={handleUploadAnother}
                  className="bg-red-700 hover:bg-red-800 text-white font-bold px-3 py-1.5 rounded-lg text-xs shadow-xs transition flex items-center gap-1"
                >
                  <Upload className="h-3 w-3" /> Upload Another Photo
                </button>
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold px-3 py-1.5 rounded-lg text-xs shadow-xs transition"
                >
                  Remove Photo
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QrPhotoUploader;
