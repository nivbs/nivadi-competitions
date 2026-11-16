"use client";

import { useEffect, useRef } from "react";

const SRC = "/audio/sad-violin.mp3";
const FADE_SEC = 0.35;
const TARGET_GAIN = 0.9;

/**
 * Plays the sad violin sting once while `active` is true (clock timeout).
 * Fires `onEnded` when playback finishes. Stops and cleans up when `active` becomes false.
 */
export function useSadViolin(active: boolean, onEnded?: () => void) {
  const endedRef = useRef(onEnded);
  const teardownRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    endedRef.current = onEnded;
  }, [onEnded]);

  useEffect(() => {
    if (!active) {
      teardownRef.current?.();
      teardownRef.current = null;
      return;
    }

    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      endedRef.current?.();
      return;
    }

    let cancelled = false;
    let notified = false;
    const audio = new Audio(SRC);
    audio.preload = "auto";
    audio.loop = false;

    let ctx: AudioContext | null = null;
    let source: MediaElementAudioSourceNode | null = null;
    let gain: GainNode | null = null;

    const notifyEnded = () => {
      if (notified) return;
      notified = true;
      endedRef.current?.();
    };

    const stop = () => {
      cancelled = true;
      audio.removeEventListener("ended", notifyEnded);
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        /* seek may fail */
      }
      try {
        source?.disconnect();
        gain?.disconnect();
      } catch {
        /* already torn down */
      }
      void ctx?.close();
      ctx = null;
      source = null;
      gain = null;
    };

    const run = async () => {
      try {
        ctx = new AudioContext();
        gain = ctx.createGain();
        gain.gain.value = 0;
        source = ctx.createMediaElementSource(audio);
        source.connect(gain).connect(ctx.destination);

        audio.addEventListener("ended", notifyEnded, { once: true });

        await audio.play();
        if (cancelled) return;

        if (ctx.state === "suspended") await ctx.resume();

        const t0 = ctx.currentTime;
        gain.gain.cancelScheduledValues(t0);
        gain.gain.setValueAtTime(0, t0);
        gain.gain.linearRampToValueAtTime(TARGET_GAIN, t0 + FADE_SEC);
      } catch {
        stop();
        notifyEnded();
      }
    };

    void run();

    teardownRef.current = stop;

    return () => {
      stop();
      teardownRef.current = null;
    };
  }, [active]);
}