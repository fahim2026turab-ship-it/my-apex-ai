"use client";

import React, { useEffect, useRef } from "react";

export default function ShaderBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;
    let phase = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      phase += 0.008;

      // Nero profondo identico all'immagine APEX
      ctx.fillStyle = "#010308";
      ctx.fillRect(0, 0, w, h);

      // Onde/montagne topografiche a punti ciano e oro in basso
      const layers = 14;
      for (let l = 0; l < layers; l++) {
        const ratio = l / layers;
        const baseY = h * 0.78 + ratio * (h * 0.22);
        const isGold = l > 6 && l < 12;

        ctx.strokeStyle = isGold
          ? `rgba(255, 165, 30, ${0.12 + ratio * 0.25})`
          : `rgba(0, 210, 255, ${0.1 + ratio * 0.22})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();

        for (let x = 0; x <= w; x += 14) {
          const nx = x / w;
          // Picco montuoso a sinistra + cresta dolce verso destra
          const leftPeak = Math.exp(-Math.pow((nx - 0.14) * 9, 2)) * 95 * (1 - ratio * 0.4);
          const midRidge = Math.exp(-Math.pow((nx - 0.52) * 5, 2)) * 42 * Math.sin(nx * 10 + phase + l * 0.3);
          const wave = Math.sin(nx * 14 + phase + l * 0.4) * 10;
          const y = baseY - leftPeak - midRidge - wave;

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);

          // Puntini luminosi lungo le creste
          if (x % 42 === 0 && (leftPeak > 15 || isGold)) {
            ctx.fillStyle = isGold ? "rgba(255, 185, 50, 0.65)" : "rgba(0, 225, 255, 0.55)";
            ctx.fillRect(x, y - 1, 2, 2);
          }
        }
        ctx.stroke();
      }

      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none" }}
    />
  );
}
