import { createClient } from "@supabase/supabase-js";

export const config = {
    runtime: 'edge', 
};

export default async function handler(req: Request) {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    // 1. Env & Body parsing
    const { rawInput, currentPrompt } = await req.json();
    
    // We use the same API Key as the main bot
    const geminiApiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;

    if (!geminiApiKey) {
        return new Response(JSON.stringify({ error: "Missing Gemini API Key" }), { status: 500 });
    }

    if (!rawInput || rawInput.trim().length < 5) {
        return new Response(JSON.stringify({ error: "Input too short. Please provide more details." }), { status: 400 });
    }

    // 2. The "Architect" Prompt
    // This instructs Gemini to act as a Prompt Engineer
    const metaPrompt = `
    You are an expert AI Prompt Engineer and System Architect.
    Your goal is to take the user's "Raw Knowledge/Notes" and convert them into a HIGHLY EFFICIENT, STRUCTURED System Instruction for a Customer Support Bot.

    **Guidelines for Output:**
    1. **Structure:** Use clear Markdown headers: # IDENTITY, # BEHAVIOR RULES, # KNOWLEDGE BASE, # ESCALATION POLICY.
    2. **Token Efficiency:** Be concise. Remove fluff. Use bullet points.
    3. **Logic:** Ensure there is a clear distinction between "General Chat" (be friendly) and "Business Questions" (stick to facts).
    4. **Safety:** Include a rule to strictly refuse answering questions outside the provided knowledge base (hallucination prevention).

    **Current System Prompt (for context):**
    ${currentPrompt || "None"}

    **User's Raw Knowledge/Notes:**
    ${rawInput}

    **Output:** 
    Return ONLY the raw Markdown text for the new System Instruction. Do not include introductory text like "Here is your prompt".
    `;

    // 3. Call Gemini
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: metaPrompt }] }]
        })
    });

    if (!response.ok) {
        const txt = await response.text();
        throw new Error(`Gemini API Error: ${response.status} ${txt}`);
    }

    const data = await response.json();
    const optimizedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!optimizedText) {
        throw new Error("AI returned empty response.");
    }

    return new Response(JSON.stringify({ optimizedText }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    console.error("Optimization Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}