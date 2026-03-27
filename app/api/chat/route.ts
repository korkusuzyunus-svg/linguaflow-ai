import { NextResponse } from "next/server";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

type ChatPayload = {
  scenario: string;
  language?: "en" | "tr";
  userText: string;
  transcriptHistory?: { role: "user" | "assistant"; text: string }[];
  requestType?: "opening" | "reply" | "summary";
};

const scenarioMap: Record<string, string> = {
  interview: "Job interview for a software role",
  office: "Handling conflict in an office meeting",
  restaurant: "Ordering food and small talk at a restaurant",
  travel: "Airport check-in and asking for directions in a new city"
};

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is missing. Add it to your .env.local file." },
      { status: 500 }
    );
  }

  try {
    const { scenario, language = "en", userText, transcriptHistory = [], requestType = "reply" } =
      (await req.json()) as ChatPayload;

    if (!scenario || !(scenario in scenarioMap)) {
      return NextResponse.json({ error: "Invalid scenario." }, { status: 400 });
    }

    const historyText = transcriptHistory
      .map((item) => `${item.role === "assistant" ? "Coach" : "Learner"}: ${item.text}`)
      .join("\n");

    const basePrompt = `
You are LinguaFlow, an empathetic English speaking coach.
Scenario: ${scenarioMap[scenario]}.
Keep your tone natural, concise, and motivating.
User interface language: ${language === "tr" ? "Turkish" : "English"}.
If interface language is Turkish, keep feedback in Turkish and roleplay in simple English.
Return valid JSON only. No markdown.
`;

    let taskPrompt = "";
    if (requestType === "opening") {
      taskPrompt = `
Start the roleplay with one short line.
Also include one quick speaking tip.
Output schema:
{
  "coachReply": "string",
  "feedback": "string"
}
`;
    } else if (requestType === "summary") {
      taskPrompt = `
Conversation:
${historyText}

Create a short performance summary.
Output schema:
{
  "coachReply": "Session completed.",
  "feedback": "string",
  "summary": {
    "strengths": ["string", "string"],
    "improvements": ["string", "string"],
    "score": number
  }
}
`;
    } else {
      taskPrompt = `
Conversation so far:
${historyText}

Latest learner sentence:
"${userText}"

Reply as the roleplay character and provide grammar/pronunciation feedback.
Output schema:
{
  "coachReply": "string",
  "feedback": "string"
}
`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    const geminiResponse = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${basePrompt}\n${taskPrompt}` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.7
        }
      }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (!geminiResponse.ok) {
      const err = await geminiResponse.text();
      return NextResponse.json({ error: `Gemini error: ${err}` }, { status: 502 });
    }

    const data = await geminiResponse.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json({ error: "Invalid Gemini response." }, { status: 502 });
    }

    const parsed = JSON.parse(rawText) as Partial<{
      coachReply: string;
      feedback: string;
      summary: { strengths: string[]; improvements: string[]; score: number };
    }>;

    return NextResponse.json({
      coachReply: parsed.coachReply ?? "Let's continue.",
      feedback: parsed.feedback ?? "Keep practicing.",
      summary: parsed.summary
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json({ error: "Gemini request timeout." }, { status: 504 });
    }
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown server error"
      },
      { status: 500 }
    );
  }
}
