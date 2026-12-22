"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

/* @info - A live camera, not a file picker: the photo is taken now, so an old picture from the gallery
   cannot be used. It needs a secure page (https or localhost), which the app already is. */

const MAX_EDGE = 1280;

export function CameraCapture({
  onCapture,
  onCancel,
}: {
  onCapture: (file: File) => void;
  onCancel: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [state, setState] = useState<"starting" | "live" | "error">("starting");
  const [attempt, setAttempt] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` is the retry trigger
  useEffect(() => {
    let stopped = false;
    setState("starting");
    if (!navigator.mediaDevices?.getUserMedia) {
      setState("error");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then((s) => {
        if (stopped) {
          for (const t of s.getTracks()) t.stop();
          return;
        }
        stream.current = s;
        if (video.current) video.current.srcObject = s;
        setState("live");
      })
      .catch(() => !stopped && setState("error"));
    return () => {
      stopped = true;
      for (const t of stream.current?.getTracks() ?? []) t.stop();
      stream.current = null;
    };
  }, [attempt]);

  const take = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const scale = Math.min(1, MAX_EDGE / Math.max(v.videoWidth, v.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(v, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return setState("error");
        onCapture(new File([blob], "check.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.85,
    );
  };

  return (
    <div className="mt-4 flex flex-col gap-3">
      {state === "error" ? (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-500/15 dark:text-red-200"
        >
          <p>
            The camera could not start. Allow camera access for this site, then
            try again.
          </p>
          <div className="mt-3 flex gap-2">
            <Button type="button" onClick={() => setAttempt((n) => n + 1)}>
              Try the camera again
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <>
          <video
            ref={video}
            autoPlay
            playsInline
            muted
            aria-label="Camera preview"
            className="aspect-[3/4] max-h-[55dvh] w-auto max-w-full rounded-2xl bg-black object-cover"
          />
          {state === "starting" && <output>Starting the camera</output>}
          <div className="flex gap-2">
            <Button type="button" disabled={state !== "live"} onClick={take}>
              Take photo
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
