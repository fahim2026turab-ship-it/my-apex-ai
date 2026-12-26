"use client";

import React, { useState, useEffect, useRef } from "react";

export default function TechHudModules({ onVisionResult }) {
  const [brandName, setBrandName] = useState("APEX AI");
  const [editingBrand, setEditingBrand] = useState(false);
  const [telemetry, setTelemetry] = useState({ fps: 60, ram: "4.1 / 8.0 GB", net: "LINKED", cores: 8 });
  const [camActive, setCamActive] = useState(false);
  const [gestureActive, setGestureActive] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [pointer, setPointer] = useState({ x: 50, y: 50, active: false });

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const prevFrameRef = useRef(null);
  const streamRef = useRef(null);
  const lastGestureTriggerRef = useRef(0);

  useEffect(() => {
    const saved = localStorage.getItem("custom_ai_brand");
    if (saved) setBrandName(saved);

    const cores = navigator.hardwareConcurrency || 8;
    const mem = (navigator as any).deviceMemory || 8;
    let frames = 0;
    let lastTime = performance.now();
    let rafId;

    const tick = (now) => {
      frames++;
      if (now - lastTime >= 1000) {
        const fps = Math.min(60, Math.round((frames * 1000) / (now - lastTime)));
        const usedEst = (mem * (0.48 + Math.random() * 0.03)).toFixed(1);
        setTelemetry({ fps, ram: `${usedEst} / ${mem}.0 GB`, net: navigator.onLine ? "LINKED" : "OFFLINE", cores });
        frames = 0;
        lastTime = now;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const saveBrand = (val) => {
    const clean = val.trim() || "APEX AI";
    setBrandName(clean);
    localStorage.setItem("custom_ai_brand", clean);
    setEditingBrand(false);
  };

  const toggleCamera = async () => {
    if (camActive) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      setCamActive(false);
      setPointer({ x: 50, y: 50, active: false });
      window.dispatchEvent(new CustomEvent("apex-hand-move", { detail: { active: false, x: 0, y: 0 } }));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 320, height: 240 } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamActive(true);
      setGestureActive(true);
    } catch {
      alert("Permesso fotocamera frontale negato. Controlla l'icona della videocamera nella barra di Chrome.");
    }
  };
  useEffect(() => {
    if (!camActive || !gestureActive) {
      setPointer((p) => ({ ...p, active: false }));
      window.dispatchEvent(new CustomEvent("apex-hand-move", { detail: { active: false, x: 0, y: 0 } }));
      return;
    }
    const interval = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;
      const ctx = canvas.getContext("2d");
      const w = 64, h = 48;
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(video, 0, 0, w, h);
      const curr = ctx.getImageData(0, 0, w, h).data;

      if (prevFrameRef.current) {
        let sumX = 0, sumY = 0, count = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const diff = Math.abs(curr[idx] - prevFrameRef.current[idx]);
            if (diff > 36) {
              sumX += (w - x);
              sumY += y;
              count++;
            }
          }
        }
        if (count > 16) {
          const pctX = ((sumX / count) / w) * 100;
          const pctY = ((sumY / count) / h) * 100;
          const normX = (pctX / 100 - 0.5) * 2;
          const normY = (pctY / 100 - 0.5) * 2;

          setPointer({ x: pctX, y: pctY, active: true });
          window.dispatchEvent(new CustomEvent("apex-hand-move", { detail: { active: true, x: normX, y: normY } }));

          // Gesto rapido/avvicinamento mano (molti pixel in movimento) -> attiva ascolto vocale
          const now = Date.now();
          if (count > 520 && now - lastGestureTriggerRef.current > 4000) {
            lastGestureTriggerRef.current = now;
            window.dispatchEvent(new CustomEvent("apex-gesture-trigger"));
          }
        }
      }
      prevFrameRef.current = new Uint8ClampedArray(curr);
    }, 80);
    return () => clearInterval(interval);
  }, [camActive, gestureActive]);

  const scanWithVisionAI = async () => {
    if (!videoRef.current || scanning) return;
    setScanning(true);
    try {
      const snapCanvas = document.createElement("canvas");
      snapCanvas.width = 320;
      snapCanvas.height = 240;
      snapCanvas.getContext("2d").drawImage(videoRef.current, 0, 0, 320, 240);
      const imageBase64 = snapCanvas.toDataURL("image/jpeg", 0.75);

      const res = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64 })
      });
      const data = await res.json();
      if (onVisionResult && data.reply) onVisionResult(data.reply);
    } finally {
      setScanning(false);
    }
  };

  return (
    <>
      <div style={{ position: "fixed", top: 14, left: "50%", transform: "translateX(-50%)", zIndex: 48, display: "flex", alignItems: "center", gap: 14, background: "rgba(4, 12, 24, 0.85)", border: "1px solid rgba(0, 240, 255, 0.35)", borderRadius: 14, padding: "8px 16px", backdropFilter: "blur(10px)", flexWrap: "wrap", justifyContent: "center" }}>
        {editingBrand ? (
          <input autoFocus defaultValue={brandName} onBlur={(e) => saveBrand(e.target.value)} onKeyDown={(e) => e.key === "Enter" && saveBrand((e.target as HTMLInputElement).value)} style={{ background: "#000", color: "#00f0ff", border: "1px solid #00f0ff", borderRadius: 6, padding: "2px 8px", fontWeight: "bold", fontSize: "0.85rem" }} />
        ) : (
          <button type="button" onClick={() => setEditingBrand(true)} style={{ background: "transparent", border: "none", color: "#00f0ff", fontWeight: 800, letterSpacing: "0.18em", fontSize: "0.85rem", cursor: "pointer" }}>
            ◈ {brandName} ✎
          </button>
        )}
        <div style={{ display: "flex", gap: 10, fontSize: "0.68rem", color: "#9ee7ff", fontFamily: "monospace" }}>
          <span>CPU:{telemetry.cores}C</span>
          <span>RAM:{telemetry.ram}</span>
          <span>FPS:{telemetry.fps}</span>
          <span style={{ color: "#00ff88" }}>● {telemetry.net}</span>
        </div>
        <button type="button" onClick={toggleCamera} style={{ padding: "5px 12px", borderRadius: 8, border: "1px solid #f5b041", background: camActive ? "rgba(245,176,65,0.28)" : "rgba(245,176,65,0.12)", color: "#fbbf24", fontSize: "0.72rem", fontWeight: "bold", cursor: "pointer" }}>
          {camActive ? "Front Cam: ON" : "Start Hand Cam"}
        </button>
      </div>

      <div style={{ position: "fixed", left: 16, bottom: 20, zIndex: 46, display: camActive ? "flex" : "none", flexDirection: "column", gap: 6, background: "rgba(4, 12, 24, 0.9)", border: "1px solid rgba(0, 240, 255, 0.45)", borderRadius: 12, padding: 8, width: 205 }}>
        <div style={{ position: "relative", width: "100%", borderRadius: 8, overflow: "hidden" }}>
          <video ref={videoRef} muted playsInline style={{ width: "100%", display: "block", transform: "scaleX(-1)" }} />
          {pointer.active && (
            <div style={{ position: "absolute", left: `${pointer.x}%`, top: `${pointer.y}%`, width: 16, height: 16, transform: "translate(-50%, -50%)", borderRadius: "50%", border: "2px solid #ffb703", boxShadow: "0 0 10px #00f0ff", pointerEvents: "none" }} />
          )}
        </div>
        <canvas ref={canvasRef} style={{ display: "none" }} />
        <div style={{ display: "flex", gap: 4 }}>
          <button type="button" onClick={() => setGestureActive(!gestureActive)} style={{ flex: 1, padding: "5px", borderRadius: 6, border: "1px solid #00ff88", background: gestureActive ? "rgba(0,255,136,0.25)" : "transparent", color: "#00ff88", fontSize: "0.66rem", fontWeight: "bold", cursor: "pointer" }}>
            {gestureActive ? "Hand: ON" : "Hand: OFF"}
          </button>
          <button type="button" onClick={scanWithVisionAI} style={{ flex: 1, padding: "5px", borderRadius: 6, border: "none", background: "#00f0ff", color: "#04080f", fontSize: "0.66rem", fontWeight: "bold", cursor: "pointer" }}>
            {scanning ? "Scanning..." : "AI Scan"}
          </button>
        </div>
      </div>
    </>
  );
}
