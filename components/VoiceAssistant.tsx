"use client";

import React, { useState, useRef, useEffect } from "react";

const QUICK_APPS = [
  { id: "gmail", label: "Gmail", color: "#ff5f56" },
  { id: "youtube:HOME", label: "YouTube", color: "#ff3b30" },
  { id: "canva", label: "Canva", color: "#00c4cc" },
  { id: "workspace", label: "Drive", color: "#34a853" },
  { id: "docs", label: "Word/Docs", color: "#4285f4" },
  { id: "slides", label: "Slides", color: "#fbbc05" },
  { id: "playstore", label: "Play Store", color: "#00e676" },
  { id: "github", label: "GitHub", color: "#e0e0e0" },
  { id: "figma", label: "Figma", color: "#a259ff" }
];

export default function VoiceAssistant() {
  const [status, setStatus] = useState("idle");
  const [mode, setMode] = useState("command");
  const [engine, setEngine] = useState("claude");
  const [voiceLoop, setVoiceLoop] = useState(false);
  const [snapActive, setSnapActive] = useState(false);
  const [input, setInput] = useState("");
  const [subtitle, setSubtitle] = useState("JARVIS-APEX HUD ONLINE. Select a module or speak.");
  const [history, setHistory] = useState([]);

  const recognitionRef = useRef(null);
  const audioCtxRef = useRef(null);
  const snapStreamRef = useRef(null);
  const voiceLoopRef = useRef(false);
  const isBusyRef = useRef(false);

  const updateSystemState = (newState) => {
    setStatus(newState);
    isBusyRef.current = newState !== "idle";
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("apex-state-change", { detail: newState }));
    }
  };

  useEffect(() => {
    voiceLoopRef.current = voiceLoop;
  }, [voiceLoop]);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
  }, []);

  const resolveUrl = (cmd) => {
    const p = "https://";
    if (cmd === "gmail") return p + "mail.google" + ".com";
    if (cmd === "canva") return p + "www.canva" + ".com";
    if (cmd === "playstore") return p + "play.google" + ".com";
    if (cmd === "docs") return p + "docs.google" + ".com/document";
    if (cmd === "slides") return p + "docs.google" + ".com/presentation";
    if (cmd === "workspace") return p + "drive.google" + ".com";
    if (cmd === "github") return p + "github" + ".com";
    if (cmd === "figma") return p + "www.figma" + ".com";
    if (cmd === "notion") return p + "www.notion" + ".so";
    if (cmd === "calendar") return p + "calendar.google" + ".com";
    if (cmd.startsWith("youtube:")) {
      const q = cmd.replace("youtube:", "").trim();
      return q === "HOME"
        ? p + "www.youtube" + ".com"
        : p + "www.youtube" + ".com/results?search_query=" + encodeURIComponent(q);
    }
    if (cmd.startsWith("search:")) {
      const q = cmd.replace("search:", "").trim();
      return p + "www.google" + ".com/search?q=" + encodeURIComponent(q);
    }
    return null;
  };

  const launchApp = (cmd, label) => {
    const url = resolveUrl(cmd);
    if (url) {
      setSubtitle(`Launching ${label} module...`);
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const speak = (text) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      updateSystemState("idle");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find((v) => v.lang.includes("en-US") && v.name.includes("Google")) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("en"));

    if (enVoice) utterance.voice = enVoice;
    utterance.lang = "en-US";
    utterance.rate = 1.06;
    utterance.pitch = 0.9;
    utterance.volume = 1.0;

    utterance.onstart = () => updateSystemState("speaking");
    utterance.onend = () => {
      updateSystemState("idle");
      if (voiceLoopRef.current) {
        setTimeout(() => startVoiceRecognition(), 350);
      }
    };
    utterance.onerror = () => updateSystemState("idle");
    window.speechSynthesis.speak(utterance);
  };
  const askApex = async (userText) => {
    if (!userText.trim()) return;
    updateSystemState("thinking");
    setSubtitle(`> ${userText}`);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userText, history, mode, engine })
      });
      const data = await res.json();
      setSubtitle(data.reply);
      setHistory((prev) => [
        ...prev.slice(-6),
        { role: "user", content: userText },
        { role: "assistant", content: data.reply }
      ]);
      speak(data.reply);

      const cmds = data.actionCommands || (data.actionCommand ? [data.actionCommand] : []);
      cmds.forEach((c) => { const u = resolveUrl(c); if (u) window.open(u, "_blank", "noopener,noreferrer"); });
    } catch {
      setSubtitle("Network connection interrupted.");
      updateSystemState("idle");
    }
  };

  const startVoiceRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSubtitle("Voice input unavailable on this browser.");
      return;
    }
    try { recognitionRef.current?.stop(); } catch {}

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onstart = () => {
      updateSystemState("listening");
      setSubtitle("Listening for command...");
    };
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      askApex(transcript);
    };
    recognition.onerror = (e) => {
      updateSystemState("idle");
      if (e.error !== "aborted" && voiceLoopRef.current) {
        setTimeout(() => startVoiceRecognition(), 800);
      }
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  const toggleVoiceLoop = () => {
    if (voiceLoop) {
      setVoiceLoop(false);
      voiceLoopRef.current = false;
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
      updateSystemState("idle");
      setSubtitle("Continuous voice loop standby.");
    } else {
      setVoiceLoop(true);
      voiceLoopRef.current = true;
      speak("All systems online. Ready to build, Sir.");
    }
  };

  const toggleSnapSensor = async () => {
    if (snapActive) {
      snapStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close();
      setSnapActive(false);
      setSubtitle("Acoustic snap trigger offline.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      snapStreamRef.current = stream;
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      setSnapActive(true);
      setSubtitle("Snap trigger armed. Snap your fingers to activate.");

      let lastTrigger = 0;
      const detectSnap = () => {
        if (!snapStreamRef.current?.active) return;
        analyser.getByteFrequencyData(dataArray);
        let highFreqSum = 0;
        for (let i = 20; i < 60; i++) highFreqSum += dataArray[i];
        const avgHigh = highFreqSum / 40;
        const now = Date.now();
        if (avgHigh > 135 && now - lastTrigger > 2500 && !isBusyRef.current) {
          lastTrigger = now;
          startVoiceRecognition();
        }
        requestAnimationFrame(detectSnap);
      };
      detectSnap();
    } catch {
      setSubtitle("Microphone access required for Snap trigger.");
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input;
    setInput("");
    askApex(text);
  };

  return (
    <>
      <div style={{ position: "fixed", right: 16, top: "50%", transform: "translateY(-50%)", zIndex: 45, display: "flex", flexDirection: "column", gap: 6, background: "rgba(4, 12, 24, 0.82)", border: "1px solid rgba(0, 240, 255, 0.28)", borderRadius: 14, padding: "10px 8px", backdropFilter: "blur(8px)" }}>
        <div style={{ fontSize: "0.62rem", letterSpacing: "0.18em", color: "#00f0ff", textAlign: "center", fontWeight: "bold" }}>SYSTEMS</div>
        {QUICK_APPS.map((app) => (
          <button key={app.id} type="button" onClick={() => launchApp(app.id, app.label)} style={{ padding: "6px 10px", borderRadius: 8, border: `1px solid ${app.color}55`, background: "rgba(255,255,255,0.04)", color: "#f0ede8", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", textAlign: "right" }}>
            {app.label} ↗
          </button>
        ))}
      </div>

      <div style={{ position: "fixed", bottom: 18, left: "50%", transform: "translateX(-50%)", zIndex: 50, width: "min(94vw, 680px)", background: "rgba(4, 12, 24, 0.88)", border: mode === "rnd" ? "1px solid #f5b041" : "1px solid rgba(0, 240, 255, 0.45)", borderRadius: 18, padding: "14px 18px", backdropFilter: "blur(12px)", boxShadow: mode === "rnd" ? "0 0 30px rgba(245, 176, 65, 0.22)" : "0 0 30px rgba(0, 240, 255, 0.18)", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", letterSpacing: "0.15em", textTransform: "uppercase", color: mode === "rnd" ? "#f5b041" : "#00f0ff" }}>
          <span>STATUS: {status}</span>
          <span>AGENT: {mode === "muse" ? "MUSE CREATIVE AI" : mode === "rnd" ? "R&D TECH LAB" : "APEX COMMAND"}</span>
        </div>

        <div style={{ fontSize: "0.9rem", color: "#e8fbff", textAlign: "center", minHeight: 24, fontWeight: 500 }}>{subtitle}</div>

        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" onClick={toggleVoiceLoop} style={{ padding: "8px 13px", borderRadius: 10, border: "1px solid #00ff88", background: voiceLoop ? "rgba(0, 255, 136, 0.22)" : "transparent", color: "#00ff88", fontSize: "0.78rem", fontWeight: "bold", cursor: "pointer" }}>
            {voiceLoop ? "Voice Loop: ON" : "Voice Loop: OFF"}
          </button>
          <button type="button" onClick={toggleSnapSensor} style={{ padding: "8px 13px", borderRadius: 10, border: "1px solid #f5b041", background: snapActive ? "rgba(245, 176, 65, 0.22)" : "transparent", color: "#f5b041", fontSize: "0.78rem", fontWeight: "bold", cursor: "pointer" }}>
            {snapActive ? "Snap: ON" : "Snap: OFF"}
          </button>
          <button type="button" onClick={() => setMode(mode === "command" ? "rnd" : mode === "rnd" ? "muse" : "command")} style={{ padding: "8px 13px", borderRadius: 10, border: "1px solid #a259ff", background: mode === "rnd" ? "rgba(162, 89, 255, 0.28)" : "transparent", color: "#d8b4fe", fontSize: "0.78rem", fontWeight: "bold", cursor: "pointer" }}>
            {mode === "rnd" ? "R&D Lab: ACTIVE" : "Switch to R&D Lab"}
          </button>
          <button type="button" onClick={startVoiceRecognition} style={{ padding: "8px 15px", borderRadius: 10, border: "1px solid #00f0ff", background: status === "listening" ? "#ff3b30" : "rgba(0, 240, 255, 0.2)", color: "#fff", fontSize: "0.78rem", fontWeight: "bold", cursor: "pointer" }}>
            {status === "listening" ? "Listening..." : "Speak Now"}
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8 }}>
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={mode === "rnd" ? "Design a new AI product, hardware spec, or business model..." : "Say 'Open Figma', 'Search AI robotics on YouTube', or ask anything..."} style={{ flex: 1, padding: "9px 13px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.22)", background: "rgba(0,0,0,0.5)", color: "#fff", outline: "none", fontSize: "0.85rem" }} />
          <button type="submit" style={{ padding: "9px 16px", borderRadius: 10, border: "none", background: mode === "rnd" ? "#f5b041" : "#00f0ff", color: "#04080f", fontWeight: "bold", cursor: "pointer" }}>Execute</button>
        </form>
      </div>
    </>
  );
}
