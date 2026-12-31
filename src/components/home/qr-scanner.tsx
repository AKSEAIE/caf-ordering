"use client";

import jsQR from "jsqr";
import { useEffect, useRef } from "react";

const EVERY_MS = 200;
const MAX_SIDE = 640; // plenty for a poster, and quick on old phones

// Shows the back camera and reports the first QR code it sees. The pictures
// never leave the phone. Uses jsqr because iPhones have no built-in reader.
export function QrScanner({ onCode, onNoCamera }: { onCode: (text: string) => void; onNoCamera: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current!;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    function look() {
      if (stopped) return;
      if (video.videoWidth > 0) {
        const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(data, width, height, { inversionAttempts: "dontInvert" });
        if (code?.data) return onCode(code.data);
      }
      timer = setTimeout(look, EVERY_MS);
    }

    async function start() {
      try {
        // mediaDevices is missing on pages not served over https.
        const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped) return opened.getTracks().forEach((track) => track.stop());
        stream = opened;
        video.srcObject = opened;
        await video.play();
        look();
      } catch {
        if (!stopped) onNoCamera();
      }
    }
    void start();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onCode, onNoCamera]);

  return <video ref={videoRef} muted playsInline className="aspect-square w-full rounded bg-ink object-cover" />;
}
