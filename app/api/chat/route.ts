import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "ECLIPSE is not connected yet. Add GROQ_API_KEY to your hosting environment variables." },
      { status: 503 }
    );
  }

  try {
    const { messages } = await req.json();
    if (!Array.isArray(messages)) {
      return Response.json({ error: "Invalid message format." }, { status: 400 });
    }

    const safeMessages = messages
      .filter((m: any) => ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-24)
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 12000) }));

    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: "You are ECLIPSE, a helpful, thoughtful, accurate AI assistant. Be clear and friendly. Explain complex things simply, use Markdown when useful, and be honest when uncertain. Do not claim to have abilities or access you do not have."
          },
          ...safeMessages
        ],
        temperature: 0.7,
        max_tokens: 2048,
        stream: true
      })
    });

    if (!upstream.ok) {
      const detail = await upstream.text();
      return Response.json({ error: `AI provider error (${upstream.status}). Check your API key, model and provider limits. ${detail.slice(0, 300)}` }, { status: 502 });
    }

    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive"
      }
    });
  } catch {
    return Response.json({ error: "Something went wrong while contacting the AI. Please try again." }, { status: 500 });
  }
}