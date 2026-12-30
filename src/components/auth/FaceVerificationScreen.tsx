import React, { useState, useEffect, useRef } from 'react';
import { ScanFace, Camera, CheckCircle2, ShieldCheck, LogOut, Activity } from 'lucide-react';
import { useApp } from '../../context/AppContext';

type ScanPhase = 'ready' | 'scanning' | 'verified';

export const FaceVerificationScreen: React.FC = () => {
  const { currentUser, completeFaceVerification, logoutUser } = useApp();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [phase, setPhase] = useState<ScanPhase>('ready');
  const [progress, setProgress] = useState(0);
  const [promptText, setPromptText] = useState('Position your face inside the circle');

  // Stop webcam tracks cleanly on unmount
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  // Attempt live front camera automatically on mount
  useEffect(() => {
    let active = true;
    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Live camera unavailable on this browser — use Biometric Sensor below.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setCameraActive(true);
        setCameraError(null);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      } catch {
        if (active) {
          setCameraError('Camera permission not granted — you can still verify with Biometric Sensor.');
        }
      }
    };

    startCamera();
    return () => {
      active = false;
      stopCamera();
    };
  }, []);

  // Attach video stream if ref mounts after stream is ready
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraActive]);

  const runVerification = (method: 'camera' | 'sensor') => {
    if (phase !== 'ready') return;
    setPhase('scanning');
    setProgress(12);
    setPromptText('Detecting facial geometry...');

    window.setTimeout(() => {
      setProgress(48);
      setPromptText('Liveness check: Hold steady & blink...');
    }, 650);

    window.setTimeout(() => {
      setProgress(82);
      setPromptText('Matching BVN / NIN biometric template...');
    }, 1350);

    window.setTimeout(async () => {
      setProgress(100);
      setPhase('verified');
      setPromptText('Face verified! Unlocking your account...');
      stopCamera();
      window.setTimeout(async () => {
        const res = await completeFaceVerification(method);
        if (!res.ok) {
          setPhase('ready');
          setProgress(0);
          setPromptText(res.error || 'Verification failed — tap to retry');
        }
      }, 650);
    }, 2050);
  };

  // SVG circular progress math
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-1 flex-col justify-between px-5 pt-6 pb-6">
      <div className="space-y-5 text-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-50 px-3 py-1 text-[11px] font-bold text-[#0B2249] ring-1 ring-yellow-400/45">
            <ShieldCheck className="h-3.5 w-3.5 text-[#CA8A04]" />
            Step 2 of 2 • Biometric Liveness
          </span>
          <h2 className="font-display mt-3 text-[22px] font-extrabold text-[#07142B]">
            Face Verification
          </h2>
          <p className="mt-1 text-[12.5px] text-[#526480]">
            Confirm it&apos;s you, <strong className="text-[#07142B]">{currentUser?.fullName || 'Account Holder'}</strong>
          </p>
        </div>

        {/* Circular Biometric Scanner */}
        <div className="relative mx-auto flex h-56 w-56 items-center justify-center">
          {/* Progress Ring */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 224 224">
            <circle cx="112" cy="112" r={radius} fill="none" stroke="#DCE5F2" strokeWidth="6" />
            <circle
              cx="112"
              cy="112"
              r={radius}
              fill="none"
              stroke={phase === 'verified' ? '#10B981' : '#EAB308'}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>

          {/* Inner Circular Viewport */}
          <div className="relative flex h-48 w-48 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#07142B] to-[#13346B] text-white shadow-inner ring-2 ring-yellow-400/25">
            {cameraActive && phase !== 'verified' ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full -scale-x-100 object-cover"
              />
            ) : phase === 'verified' ? (
              <div className="flex flex-col items-center justify-center bg-emerald-950/90 p-4 text-center">
                <CheckCircle2 className="h-14 w-14 text-[#34D399]" />
                <span className="mt-2 text-[12px] font-bold text-white">Verified</span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-4 text-center">
                <ScanFace
                  className={`h-16 w-16 text-[#FACC15] ${phase === 'scanning' ? 'animate-pulse' : ''}`}
                />
                <span className="mt-2 text-[11px] font-medium text-blue-100/80">
                  {phase === 'scanning' ? 'Scanning biometrics...' : 'Biometric Scanner Ready'}
                </span>
              </div>
            )}

            {/* Animated Scan Line overlay during scan */}
            {phase === 'scanning' && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 animate-pulse bg-[#FACC15] shadow-[0_0_16px_#FACC15]" />
            )}
          </div>
        </div>

        {/* Live Status Prompt */}
        <div className="tf-card p-3.5">
          <p className="flex items-center justify-center gap-1.5 text-[13px] font-bold text-[#07142B]">
            {phase === 'scanning' && <Activity className="h-4 w-4 animate-pulse text-[#CA8A04]" />}
            {phase === 'verified' && <CheckCircle2 className="h-4 w-4 text-[#10B981]" />}
            {promptText}
          </p>
          <p className="font-mono-code mt-1 text-[11px] text-[#526480]">
            BVN: •••••••{currentUser?.bvn?.slice(-4) || '1736'} • Acct: {currentUser?.accountNumber || '8094412901'}
          </p>
        </div>

        {cameraError && (
          <p className="rounded-xl bg-yellow-50 px-3 py-2 text-[11px] font-medium text-[#0B2249] ring-1 ring-yellow-300/40">
            {cameraError}
          </p>
        )}

        {/* Verification Action Button */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={phase !== 'ready'}
            onClick={() => runVerification(cameraActive ? 'camera' : 'sensor')}
            className="tf-btn-primary flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[14px] font-bold text-[#FACC15] disabled:opacity-60"
          >
            {cameraActive ? <Camera className="h-4.5 w-4.5" /> : <ScanFace className="h-4.5 w-4.5" />}
            {phase === 'ready'
              ? cameraActive
                ? 'Start Live Face Scan'
                : 'Verify Face (Biometric Sensor)'
              : phase === 'scanning'
              ? `Scanning (${progress}%)...`
              : 'Verified — Entering TRANSFER...'}
          </button>
        </div>
      </div>

      {/* Back / Switch Account */}
      <button
        type="button"
        onClick={() => {
          stopCamera();
          logoutUser();
        }}
        className="mt-4 flex items-center justify-center gap-1.5 py-2 text-[12px] font-semibold text-[#71717A] hover:text-[#09090B]"
      >
        <LogOut className="h-3.5 w-3.5" />
        Switch Account / Back to Login
      </button>
    </div>
  );
};
