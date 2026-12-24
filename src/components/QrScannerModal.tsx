import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Loader2,
  RefreshCw,
  ScanLine,
  Search,
  X,
} from 'lucide-react';
import { extractRegistrationIdFromQr } from '../services/organizer';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScan: (registrationId: string) => void;
}

export function QrScannerModal({ open, onClose, onScan }: QrScannerModalProps) {
  const prefersReduced = useReducedMotion();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const handledScanRef = useRef(false);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleDecoded = useCallback(
    (rawValue: string) => {
      const regId = extractRegistrationIdFromQr(rawValue);
      if (!regId) return false;
      if (handledScanRef.current) return true;
      handledScanRef.current = true;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(100);
      }
      stopCamera();
      onScan(regId);
      return true;
    },
    [onScan, stopCamera]
  );

  // Lock body scroll, focus close button, Escape key
  useEffect(() => {
    if (!open) return;

    handledScanRef.current = false;
    setManualInput('');
    setManualError(null);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      stopCamera();
    };
  }, [open, onClose, stopCamera]);

  // Start camera & scan loop
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const startCamera = async () => {
      stopCamera();
      setCameraState('starting');
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('error');
        setCameraError(
          'Camera access is not supported in this browser. Use the manual Ref ID entry below.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        if (cancelled) {
          stopCamera();
          return;
        }

        setCameraState('active');

        const scanFrame = () => {
          if (cancelled || handledScanRef.current) return;
          const v = videoRef.current;
          const canvas = canvasRef.current;
          if (v && canvas && v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (code?.data) {
                const matched = handleDecoded(code.data);
                if (matched) return;
              }
            }
          }
          rafRef.current = window.requestAnimationFrame(scanFrame);
        };

        rafRef.current = window.requestAnimationFrame(scanFrame);
      } catch (err) {
        if (cancelled) return;
        setCameraState('error');
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission denied. Allow camera access or enter the Ref ID manually below.'
            : 'Unable to access camera. You can enter the Ref ID manually below.';
        setCameraError(msg);
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, facingMode, handleDecoded, stopCamera]);

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    setManualError(null);
    const id = extractRegistrationIdFromQr(manualInput);
    if (!id) {
      setManualError('Enter a valid registration Ref ID (e.g., PIN27-...) or attendance URL.');
      return;
    }
    handledScanRef.current = true;
    stopCamera();
    onScan(id);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-scanner-modal-title"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 pb-24 sm:p-6 bg-black/85 backdrop-blur-sm"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rounded-2xl border border-[#2C2C2C] bg-[#161616] shadow-[0_28px_80px_rgba(0,0,0,0.9)] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#2C2C2C] bg-[#0A0A0A]/70">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl border border-[#F5B800]/40 bg-[#F5B800]/10 flex items-center justify-center text-[#F5B800] shrink-0">
                  <ScanLine className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="qr-scanner-modal-title"
                    className="font-display text-base font-bold text-[#F5F5F5] truncate"
                  >
                    Scan Attendance QR
                  </h2>
                  <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                    Point camera at participant pass
                  </p>
                </div>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close QR scanner"
                className="w-9 h-9 rounded-xl border border-[#2C2C2C] bg-[#161616] flex items-center justify-center text-[#A8A8A8] hover:border-[#F5B800] hover:text-[#F5B800] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Camera Viewfinder */}
            <div className="p-5 space-y-4">
              <div className="relative aspect-square w-full max-w-[320px] mx-auto rounded-2xl overflow-hidden border border-[#2C2C2C] bg-[#0A0A0A]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    cameraState === 'active' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

                {/* Corner Brackets */}
                {cameraState === 'active' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-6"
                  >
                    <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-[#F5B800] rounded-tl-lg" />
                    <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-[#F5B800] rounded-tr-lg" />
                    <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-[#F5B800] rounded-bl-lg" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-[#F5B800] rounded-br-lg" />
                    {!prefersReduced && (
                      <motion.div
                        className="absolute inset-x-1 h-0.5 bg-[#F5B800] shadow-[0_0_12px_rgba(245,184,0,0.85)]"
                        initial={{ top: '4%' }}
                        animate={{ top: ['4%', '94%', '4%'] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    )}
                  </div>
                )}

                {cameraState === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#A8A8A8]">
                    <Loader2 className="w-6 h-6 animate-spin text-[#F5B800]" />
                    <span className="font-mono-tech text-xs uppercase tracking-wider">
                      Starting camera...
                    </span>
                  </div>
                )}

                {cameraState === 'error' && (
                  <div className="absolute inset-0 p-5 flex flex-col items-center justify-center text-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#161616] border border-[#2C2C2C] flex items-center justify-center text-[#A8A8A8]">
                      <CameraOff className="w-5 h-5" />
                    </div>
                    <p className="text-xs text-[#A8A8A8] leading-relaxed">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2C2C2C] bg-[#161616] text-[11px] font-semibold text-[#F5F5F5] hover:border-[#F5B800] transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Retry Camera</span>
                    </button>
                  </div>
                )}
              </div>

              {cameraState === 'active' && (
                <div className="flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
                    }
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-xs font-semibold text-[#A8A8A8] hover:border-[#F5B800] hover:text-[#F5F5F5] transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Switch Camera</span>
                  </button>
                </div>
              )}

              {/* Manual Entry Fallback */}
              <form onSubmit={handleManualSubmit} className="pt-3 border-t border-[#2C2C2C] space-y-2.5">
                <label
                  htmlFor="manual-qr-ref-input"
                  className="block font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]"
                >
                  Or enter Ref ID manually
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#A8A8A8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="manual-qr-ref-input"
                      type="text"
                      value={manualInput}
                      onChange={(e) => {
                        setManualInput(e.target.value);
                        if (manualError) setManualError(null);
                      }}
                      placeholder="PIN27-..."
                      autoComplete="off"
                      className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-xs font-mono-tech text-[#F5F5F5] placeholder:text-[#A8A8A8]/50 focus:outline-none focus:border-[#F5B800] transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#FFD54A] transition-colors shrink-0"
                  >
                    Open
                  </button>
                </div>
                {manualError && (
                  <p className="flex items-center gap-1.5 text-[11px] text-red-300">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-400" />
                    <span>{manualError}</span>
                  </p>
                )}
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
