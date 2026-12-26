import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { imageBase64, prompt = "Analyze what you see in front of the camera in 2 concise technical sentences." } = await req.json();
    const apiKey = process.env.GROQ_API_KEY?.trim();

    if (!apiKey || !imageBase64) {
      return NextResponse.json({ reply: "Camera frame or API key missing." }, { status: 400 });
    }

    const baseUrl = "https://api." + "groq" + ".com/openai/v1";
    const modelsRes = await fetch(`${baseUrl}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` }
    });
    const modelsData = await modelsRes.json();

    const visionModel =
      (modelsData?.data || []).map((m) => m.id).find((id) => id.includes("vision") || id.includes("scout") || id.includes("maverick")) ||
      "meta-llama/llama-4-scout-17b-16e-instruct";

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: visionModel,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: `You are an elite AI Engineer HUD. Reply in sharp, concise English (max 2 sentences): ${prompt}` },
              { type: "image_url", image_url: { url: imageBase64 } }
            ]
          }
        ],
        max_tokens: 180
      })
    });

    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content || "Visual scan inconclusive.";
    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json({ reply: "Optical sensor network error." }, { status: 500 });
  }
}
