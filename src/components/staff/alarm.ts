"use client";

import { useEffect, useRef } from "react";

const REPEAT_MS = 3000;

// A loud two-tone beep made with Web Audio, so there is no sound file to load
// or fail. Browsers only allow audio after a tap, which is what "Start shift"
// is for: it calls unlock() from the tap handler.
export class Alarm {
  private ctx: AudioContext | null = null;

  unlock() {
    this.ctx ??= new AudioContext();
    void this.ctx.resume();
    this.beep(); // short confirmation that sound works
  }

  get ready() {
    return this.ctx?.state === "running";
  }

  beep() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const start = ctx.currentTime;
    [880, 660, 880, 660].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      const t0 = start + i * 0.22;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.9, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.21);
    });
    navigator.vibrate?.([200, 100, 200]);
  }
}

// Beeps immediately and then every few seconds while `ringing` is true.
export function useRepeatingAlarm(alarm: Alarm, ringing: boolean) {
  useEffect(() => {
    if (!ringing) return;
    alarm.beep();
    const timer = setInterval(() => alarm.beep(), REPEAT_MS);
    return () => clearInterval(timer);
  }, [alarm, ringing]);
}

// Keeps the counter screen on during a shift. The lock is dropped whenever
// the page is hidden, so it is taken again when the page comes back.
export function useWakeLock(enabled: boolean) {
  const lock = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (!enabled || !("wakeLock" in navigator)) return;
    let cancelled = false;

    const acquire = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) void sentinel.release();
        else lock.current = sentinel;
      } catch {
        // Battery saver or unsupported: the board still works.
      }
    };

    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock.current?.release();
      lock.current = null;
    };
  }, [enabled]);
}
