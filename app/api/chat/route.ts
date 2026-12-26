import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { message, history = [], mode = "command", engine = "auto" } = await req.json();
    const openaiKey = process.env.OPENAI_API_KEY?.trim();
    const claudeKey = process.env.ANTHROPIC_API_KEY?.trim();
    const groqKey = process.env.GROQ_API_KEY?.trim();

    const validOpenAI = openaiKey && openaiKey.startsWith("sk-");
    const validClaude = claudeKey && claudeKey.startsWith("sk-ant-");

    const systemPrompt =
      mode === "muse"
        ? "You are MUSE AI AGENT inside APEX. Act as an autonomous Creative & Tech Director: design bold products and trigger tools."
        : mode === "rnd"
        ? "You are APEX R&D ARCHITECT. Engineer breakthrough hardware/software prototypes and business models."
        : "You are APEX AI, a futuristic JARVIS command system powered by GPT. Reply in sharp, concise English (max 3 sentences). You can launch tools by appending tags at the end: [[ACTION:gmail]], [[ACTION:youtube:QUERY]], [[ACTION:canva]], [[ACTION:playstore]], [[ACTION:docs]], [[ACTION:slides]], [[ACTION:workspace]], [[ACTION:github]], [[ACTION:figma]], [[ACTION:search:QUERY]].";

    const recentHistory = Array.isArray(history) ? history.slice(-6) : [];
    let rawReply = "";
    if ((engine === "claude" || engine === "auto") && validClaude) {
      const url = ["https://", "api.anthropic", ".com/v1/messages"].join("");
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": claudeKey,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 320,
          system: systemPrompt,
          messages: [...recentHistory, { role: "user", content: message }]
        })
      });
      const data = await res.json();
      if (!res.ok) return NextResponse.json({ reply: `Claude Error: ${data?.error?.message || res.statusText}` });
      rawReply = data?.content?.[0]?.text || "";
    } else if ((engine === "openai" || engine === "auto") && validOpenAI) {
      const url = ["https://", "api.openai", ".com/v1/chat/completions"].join("");
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "system", content: systemPrompt }, ...recentHistory, { role: "user", content: message }],
          max_tokens: 320
        })
      });
      const data = await res.json();
      if (!res.ok) return NextResponse.json({ reply: `OpenAI Error: ${data?.error?.message || res.statusText}` });
      rawReply = data?.choices?.[0]?.message?.content || "";
    } else if (groqKey) {
      const url = ["https://", "api.groq", ".com/openai/v1/chat/completions"].join("");
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [{ role: "system", content: systemPrompt }, ...recentHistory, { role: "user", content: message }],
          max_tokens: 320
        })
      });
      const data = await res.json();
      rawReply = data?.choices?.[0]?.message?.content || "Ready.";
    } else {
      return NextResponse.json({ reply: "No valid AI API key configured in .env.local." });
    }

    const matches = [...rawReply.matchAll(/\[\[ACTION:(.*?)\]\]/g)];
    const actionCommands = matches.map((m) => m[1].trim());
    const cleanReply = rawReply.replace(/\[\[ACTION:.*?\]\]/g, "").trim();

    return NextResponse.json({ reply: cleanReply, actionCommands });
  } catch (err) {
    return NextResponse.json({ reply: `System error: ${err?.message || "network"}` }, { status: 500 });
  }
}
