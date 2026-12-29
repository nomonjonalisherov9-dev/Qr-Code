"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Copy,
  ExternalLink,
  ScanLine,
  Upload,
  AlertCircle,
  Edit3,
} from "lucide-react";
import { useApp } from "@/components/providers/AppContext";

interface QRScannerPanelProps {
  onUseInEditor: (decodedText: string) => void;
}

export function QRScannerPanel({ onUseInEditor }: QRScannerPanelProps) {
  const { t, toast } = useApp();
  const [mode, setMode] = useState<"upload" | "camera">("upload");
  const [decoded, setDecoded] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const decodeImageFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setDecoded(null);

    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = url;
      });

      const canvas = document.createElement("canvas");
      const maxDim = 1200;
      const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * ratio));
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas error");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const { default: jsQR } = await import("jsqr");
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "attemptBoth",
      });

      if (code && code.data) {
        setDecoded(code.data);
        toast(t.scanner.verified, "success");
      } else {
        setErrorMsg(t.scanner.notFound);
      }
    } catch {
      setErrorMsg(t.scanner.notFound);
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const startCamera = async () => {
    setErrorMsg(null);
    setDecoded(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const { default: jsQR } = await import("jsqr");
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      const tick = () => {
        if (!videoRef.current || !ctx || !streamRef.current) return;
        const v = videoRef.current;
        if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imgData.data, imgData.width, imgData.height, {
            inversionAttempts: "dontInvert",
          });
          if (code && code.data) {
            setDecoded(code.data);
            toast(t.scanner.verified, "success");
            stopCamera();
            return;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setErrorMsg(t.scanner.cameraError);
      stopCamera();
    }
  };

  const isUrl = decoded ? /^https?:\/\//i.test(decoded) : false;

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="text-center space-y-1.5">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <ScanLine className="h-6 w-6" />
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
          {t.scanner.title}
        </h2>
        <p className="text-sm text-[var(--text-muted)]">{t.scanner.subtitle}</p>
      </div>

      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1.5">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode("upload");
            }}
            className={`studio-btn flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold ${
              mode === "upload"
                ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Upload className="h-4 w-4" />
            {t.scanner.uploadTab}
          </button>
          <button
            type="button"
            onClick={() => setMode("camera")}
            className={`studio-btn flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold ${
              mode === "camera"
                ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Camera className="h-4 w-4" />
            {t.scanner.cameraTab}
          </button>
        </div>

        {mode === "upload" ? (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => decodeImageFile(e.target.files?.[0])}
            />
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                decodeImageFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className="studio-btn flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)]/60 p-10 text-center hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/30"
            >
              <Upload className="h-8 w-8 text-[var(--accent)]" />
              <p className="text-sm font-semibold text-[var(--text)]">{t.scanner.dropHint}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-black aspect-video flex items-center justify-center">
              <video
                ref={videoRef}
                muted
                playsInline
                className={`h-full w-full object-cover ${cameraActive ? "block" : "hidden"}`}
              />
              {!cameraActive && (
                <div className="text-center text-white/70 space-y-2 p-6">
                  <Camera className="mx-auto h-10 w-10 opacity-70" />
                  <p className="text-xs font-medium">{t.scanner.startCamera}</p>
                </div>
              )}
            </div>

            <div className="flex justify-center">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="studio-btn inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
                >
                  <Camera className="h-4 w-4" />
                  {t.scanner.startCamera}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="studio-btn inline-flex items-center gap-2 rounded-xl bg-[var(--danger)] px-5 py-2.5 text-xs font-bold text-white"
                >
                  <CameraOff className="h-4 w-4" />
                  {t.scanner.stopCamera}
                </button>
              )}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-4 text-xs font-semibold text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {decoded && (
          <div className="rounded-2xl border border-[var(--success)]/40 bg-[var(--success)]/5 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--success)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>{t.scanner.verified}</span>
            </div>
            <div className="font-mono-code break-all rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--text)]">
              {decoded}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(decoded);
                  toast(t.scanner.copyText + "!", "success");
                }}
                className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)]"
              >
                <Copy className="h-3.5 w-3.5" />
                {t.scanner.copyText}
              </button>
              {isUrl && (
                <a
                  href={decoded}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--accent)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t.scanner.openLink}
                </a>
              )}
              <button
                type="button"
                onClick={() => onUseInEditor(decoded)}
                className="studio-btn inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                {t.scanner.useInEditor}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
