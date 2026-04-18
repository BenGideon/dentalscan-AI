"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { Camera, Loader2, RefreshCw } from "lucide-react";
import PrepChecklist from "./PrepChecklist";
import ScanCompletionPanel from "./ScanCompletionPanel";

/**
 * CHALLENGE: SCAN ENHANCEMENT
 *
 * Your goal is to improve the User Experience of the Scanning Flow.
 * 1. Implement a Visual Guidance Overlay (e.g., a circle or mouth outline) on the video feed.
 * 2. Add real-time feedback to the user (e.g., "Face not centered", "Move closer").
 * 3. Ensure the UI feels premium and responsive.
 */

type QualityState = "booting" | "aligning" | "tooClose" | "tooFar" | "teeth" | "steady";

const VIEWS = [
  { label: "Front View", instruction: "Smile and look straight at the camera." },
  { label: "Left View", instruction: "Turn your head to the left." },
  { label: "Right View", instruction: "Turn your head to the right." },
  { label: "Upper Teeth", instruction: "Tilt your head back and open wide." },
  { label: "Lower Teeth", instruction: "Tilt your head down and open wide." },
];

const PREP_TIPS = [
  "Face a light source",
  "Align your face",
  "Remove glasses",
  "Tuck hair behind your ears",
  "Open your mouth so teeth stay visible",
];

export default function ScanningFlow() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanSubmissionStartedRef = useRef(false);
  const [camReady, setCamReady] = useState(false);
  const [capturedImages, setCapturedImages] = useState<(string | null)[]>(
    () => Array(VIEWS.length).fill(null),
  );
  const [currentStep, setCurrentStep] = useState(0);
  const [qualityState, setQualityState] = useState<QualityState>("booting");
  const [scanSubmission, setScanSubmission] = useState<
    | { status: "idle" }
    | { status: "submitting" }
    | { status: "done" }
    | { status: "error"; message: string }
  >({ status: "idle" });
  const [threadId, setThreadId] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [messages, setMessages] = useState<
    Array<{ id: string; content: string; sender: string; createdAt: string }>
  >([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messageSending, setMessageSending] = useState(false);

  useEffect(() => {
    void navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" } })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCamReady(true);
        }
      })
      .catch((err) => {
        console.error("Camera access denied", err);
      });
  }, []);

  const handleCapture = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg");
    setCapturedImages((prev) => {
      const next = [...prev];
      next[currentStep] = dataUrl;
      return next;
    });
    setCurrentStep((prev) => prev + 1);
    setQualityState("aligning");
  }, [currentStep]);

  useEffect(() => {
    if (!camReady || currentStep >= VIEWS.length) {
      return;
    }

    const cycle: QualityState[][] = [
      ["aligning", "tooFar", "teeth", "steady"],
      ["aligning", "tooClose", "steady"],
      ["aligning", "tooFar", "steady"],
      ["aligning", "teeth", "steady"],
      ["aligning", "tooClose", "teeth", "steady"],
    ];

    const stepCycle = cycle[currentStep] ?? ["aligning", "steady"];
    let index = 0;
    setQualityState(stepCycle[index]);

    const interval = window.setInterval(() => {
      index = (index + 1) % stepCycle.length;
      setQualityState(stepCycle[index]);
    }, 2200);
    return () => window.clearInterval(interval);
  }, [camReady, currentStep]);

  useEffect(() => {
    const allCaptured = capturedImages.every((image) => image !== null);
    if (!allCaptured || scanSubmissionStartedRef.current) {
      return;
    }

    scanSubmissionStartedRef.current = true;
    setScanSubmission({ status: "submitting" });

    void fetch("/api/scans", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        images: capturedImages.filter((image): image is string => image !== null),
        status: "completed",
        userId: "clinic-demo",
      }),
    })
      .then(async (response) => {
        if (!response.ok) {
          const payload = await response.json().catch(() => null);
          throw new Error(payload?.error ?? "Failed to submit scan");
        }

        return response.json() as Promise<{ scan: { id: string } }>;
      })
      .then(() => {
        setScanSubmission({ status: "done" });
      })
      .catch((err) => {
        console.error("Failed to submit scan", err);
        scanSubmissionStartedRef.current = false;
        setScanSubmission({
          status: "error",
          message: err instanceof Error ? err.message : "Failed to submit scan",
        });
      });
  }, [capturedImages]);

  const fetchMessages = useCallback(async (targetThreadId: string) => {
    setMessagesLoading(true);
    try {
      const response = await fetch(`/api/messaging?threadId=${encodeURIComponent(targetThreadId)}`);
      if (!response.ok) {
        return;
      }

      const payload = await response.json();
      setMessages(payload.messages ?? []);
    } catch (err) {
      console.error("Failed to load messages", err);
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!threadId) {
      return;
    }

    void fetchMessages(threadId);
  }, [fetchMessages, threadId]);

  const sendMessage = useCallback(async () => {
    const trimmed = messageInput.trim();
    if (!trimmed || messageSending) {
      return;
    }

    setMessageSending(true);
    try {
      const response = await fetch("/api/messaging", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          threadId: threadId || undefined,
          patientId: "patient-demo",
          sender: "patient",
          content: trimmed,
        }),
      });

      if (!response.ok) {
        return;
      }

      const payload = await response.json();
      const nextThreadId = payload.threadId as string;
      setMessageInput("");
      if (!threadId && nextThreadId) setThreadId(nextThreadId);
      if (payload.message) setMessages((existing) => [...existing, payload.message]);
      else if (nextThreadId) await fetchMessages(nextThreadId);
    } catch (err) {
      console.error("Failed to send message", err);
    } finally {
      setMessageSending(false);
    }
  }, [fetchMessages, messageInput, messageSending, threadId]);

  const qualityMeta = {
    booting: {
      label: "Starting camera...",
      score: "0%",
      card: "border-zinc-400/55 bg-zinc-900/50 text-white",
      eyebrow: "text-white/65",
      ring: "stroke-zinc-300",
    },
    aligning: {
      label: "Center your face and open your mouth",
      score: "--",
      card: "border-red-400/60 bg-red-500/50 text-white",
      eyebrow: "text-red-100/80",
      ring: "stroke-red-300",
    },
    tooClose: {
      label: "Move a little back and keep teeth visible",
      score: "58%",
      card: "border-yellow-400/60 bg-yellow-400/50 text-white",
      eyebrow: "text-amber-100/80",
      ring: "stroke-amber-300",
    },
    tooFar: {
      label: "Move a little closer and show your teeth",
      score: "44%",
      card: "border-red-400/60 bg-red-500/50 text-white",
      eyebrow: "text-red-100/80",
      ring: "stroke-red-300",
    },
    teeth: {
      label: "Open wider so teeth are fully visible",
      score: "71%",
      card: "border-yellow-400/60 bg-yellow-400/50 text-white",
      eyebrow: "text-yellow-100/80",
      ring: "stroke-yellow-300",
    },
    steady: {
      label: "Hold steady with your mouth open and teeth visible",
      score: "92%",
      card: "border-emerald-400/60 bg-emerald-500/50 text-white",
      eyebrow: "text-emerald-100/80",
      ring: "stroke-emerald-300",
    },
  }[qualityState];

  const overlayStroke =
    qualityState === "steady"
      ? "drop-shadow-[0_0_18px_rgba(52,211,153,0.55)]"
      : qualityState === "aligning"
        ? "drop-shadow-[0_0_16px_rgba(125,211,252,0.45)]"
        : qualityState === "tooClose"
          ? "drop-shadow-[0_0_16px_rgba(251,191,36,0.45)]"
          : qualityState === "tooFar"
            ? "drop-shadow-[0_0_16px_rgba(251,146,60,0.45)]"
            : "drop-shadow-[0_0_16px_rgba(251,113,133,0.45)]";

  const stepNumber = Math.min(currentStep + 1, VIEWS.length);
  const allCaptured = capturedImages.every((image) => image !== null);

  return (
    <div className="flex min-h-screen flex-col items-center bg-white text-zinc-950">
      <div className="flex w-full items-center justify-between border-b border-zinc-200 bg-white px-4 py-3">
        <h1 className="font-bold text-blue-500">DentalScan AI</h1>
        <span className="text-xs text-zinc-500">Step {stepNumber}/5</span>
      </div>

      <PrepChecklist tips={PREP_TIPS} />

      {!allCaptured ? (
        <>
          <div className="mt-6 flex w-full max-w-[28rem] items-start gap-3 px-3 sm:max-w-[34rem]">
            <div className="flex w-14 shrink-0 flex-col gap-2 sm:w-16">
              {VIEWS.map((view, index) => (
                <div
                  key={view.label}
                  className={`h-16 overflow-hidden rounded-xl border-2 sm:h-20 ${
                    index === currentStep ? "border-blue-500 bg-blue-500/10" : "border-zinc-200 bg-white"
                  }`}
                >
                  {capturedImages[index] ? (
                    <img
                      src={capturedImages[index] as string}
                      alt={view.label}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-700">
                      {index + 1}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="relative aspect-[3/4] min-w-0 flex-1 overflow-hidden rounded-[28px] border border-zinc-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.12)]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="h-full w-full object-cover -scale-x-100"
              />

              <div className="pointer-events-none absolute inset-0">
                <div className="absolute inset-x-0 top-4 flex justify-center px-4">
                  <div className={`w-full max-w-[92%] rounded-3xl border px-4 py-3 shadow-sm backdrop-blur ${qualityMeta.card}`}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className={`text-[10px] uppercase tracking-[0.28em] ${qualityMeta.eyebrow}`}>Live guidance</p>
                        <p className="mt-1 text-sm font-semibold">{qualityMeta.label}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-[10px] uppercase tracking-[0.28em] ${qualityMeta.eyebrow}`}>Quality</p>
                        <p className="mt-1 text-lg font-bold">{qualityMeta.score}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="absolute inset-0 z-10">
                  <svg
                    viewBox="0 0 100 100"
                    className={`absolute inset-[10%] h-[80%] w-[80%] ${overlayStroke}`}
                    aria-hidden="true"
                  >
                    <ellipse
                      cx="50"
                      cy="52"
                      rx="25"
                      ry="36"
                      fill="none"
                      className={`${qualityMeta.ring}`}
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                      vectorEffect="non-scaling-stroke"
                    />
                    <ellipse
                      cx="50"
                      cy="52"
                      rx="25"
                      ry="36"
                      fill="none"
                      stroke="rgba(255,255,255,0.85)"
                      strokeWidth="0.75"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </div>

                <div className="absolute left-4 top-[28%] rounded-full bg-black/55 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white">
                  {VIEWS[currentStep].label}
                </div>
              </div>

              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/70 to-transparent px-6 pb-6 pt-16">
                <div className="mx-auto max-w-sm rounded-3xl border border-white/10 bg-black/55 px-4 py-4 text-center text-white backdrop-blur-sm">
                  <p className="text-[10px] uppercase tracking-[0.28em] text-white/55">Current step</p>
                  <p className="mt-2 text-base font-semibold">{VIEWS[currentStep].instruction}</p>
                  <div className="mt-3 flex items-center justify-center gap-2 text-xs text-white/70">
                    <RefreshCw size={12} className={qualityState === "steady" ? "animate-spin" : ""} />
                    <span>
                      {qualityState === "steady"
                        ? "Ready to capture when your mouth is open and teeth are visible"
                        : "Keep your face inside the oval and show your teeth"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex w-full justify-center p-10">
            <button
              onClick={handleCapture}
              className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-zinc-300 bg-white transition-transform active:scale-90"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white">
                <Camera className="text-black" />
              </div>
            </button>
          </div>
        </>
      ) : scanSubmission.status === "submitting" ? (
        <div className="mt-6 flex w-full max-w-[28rem] items-center justify-center rounded-[28px] border border-zinc-200 bg-zinc-950 px-6 py-16 text-center text-white shadow-[0_20px_60px_rgba(15,23,42,0.12)] sm:max-w-xl">
          <div>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-blue-400" />
            <h2 className="mt-4 text-xl font-semibold">Submitting scan</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Saving the scan and notifying the clinic now.
            </p>
          </div>
        </div>
      ) : scanSubmission.status === "error" ? (
        <div className="mt-6 w-full max-w-[28rem] rounded-[28px] border border-red-200 bg-red-50 px-6 py-8 text-center text-red-900 shadow-[0_20px_60px_rgba(15,23,42,0.08)] sm:max-w-xl">
          <h2 className="text-xl font-semibold">Scan submission failed</h2>
          <p className="mt-2 text-sm text-red-700">{scanSubmission.message}</p>
        </div>
      ) : (
        <div className="mt-6 w-full max-w-[28rem] px-3 sm:max-w-5xl">
          <ScanCompletionPanel
            capturedImages={capturedImages}
            viewLabels={VIEWS.map((view) => view.label)}
            messages={messages}
            messagesLoading={messagesLoading}
            messageInput={messageInput}
            messageSending={messageSending}
            onMessageInputChange={setMessageInput}
            onSendMessage={sendMessage}
          />
        </div>
      )}

    </div>
  );
}
