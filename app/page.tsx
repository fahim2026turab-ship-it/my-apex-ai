import ApexWorld from "@/components/ApexWorld";
import VoiceAssistant from "@/components/VoiceAssistant";

export default function Home() {
  return (
    <main
      id="main"
      style={{ background: "#010308", color: "#f0ede8", position: "relative", overflow: "hidden", height: "100vh" }}
    >
      {/* Logo & Tagline stile APEX AI Chief of Staff */}
      <div
        style={{
          position: "fixed",
          left: "clamp(24px, 6vw, 90px)",
          top: "38%",
          transform: "translateY(-50%)",
          zIndex: 30,
          pointerEvents: "none",
          userSelect: "none"
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <span
            style={{
              fontSize: "clamp(4.5rem, 9vw, 8.5rem)",
              fontWeight: 200,
              lineHeight: 0.9,
              background: "linear-gradient(135deg, #00e5ff 15%, #ffb703 85%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              filter: "drop-shadow(0 0 18px rgba(0, 229, 255, 0.35))"
            }}
          >
            A
          </span>
          <div>
            <div
              style={{
                fontSize: "clamp(1.6rem, 3.2vw, 3rem)",
                letterSpacing: "0.48em",
                fontWeight: 300,
                color: "#f8fafc"
              }}
            >
              PEX
            </div>
            <div
              style={{
                fontSize: "clamp(0.62rem, 1vw, 0.85rem)",
                letterSpacing: "0.42em",
                color: "#fbbf24",
                marginTop: 6,
                fontWeight: 500
              }}
            >
              AI CHIEF OF STAFF
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 22,
            fontSize: "clamp(0.58rem, 0.9vw, 0.78rem)",
            letterSpacing: "0.28em",
            color: "#38bdf8",
            textTransform: "uppercase",
            opacity: 0.9
          }}
        >
          KNOWS YOU &nbsp;-&nbsp; KNOWS YOUR BUSINESS &nbsp;-&nbsp; GETS THINGS DONE
        </div>
      </div>

      {/* Busto Olografico 3D spostato leggermente a destra come nel design */}
      <section style={{ position: "relative", height: "100vh", width: "100vw", transform: "translateX(14%)" }}>
        <ApexWorld />
      </section>

      <VoiceAssistant />
    </main>
  );
}
