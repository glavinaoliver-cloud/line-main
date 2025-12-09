import { createClient } from "@supabase/supabase-js";

// Helper to call Gemini REST API
async function callGeminiAnalysis(apiKey: string, history: any[]) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    // Convert DB messages to Gemini format
    // We prefix the text so the AI clearly knows who is speaking (Bot vs Human Agent)
    const contents = history.map((msg: any) => {
        const role = msg.sender_type === 'user' ? 'user' : 'model';
        let contentText = msg.content || "";

        // Add explicit labels for the context
        if (msg.sender_type === 'admin') {
            contentText = `[Human Support Agent]: ${contentText}`;
        } else if (msg.sender_type === 'ai') {
            contentText = `[AI Bot]: ${contentText}`;
        }

        return {
            role: role,
            parts: [{ text: contentText }]
        };
    });

    // Add the instruction prompt
    const prompt = `
    You are a customer support supervisor. 
    Analyze the ENTIRE conversation history provided above.
    
    Output a JSON object with exactly these two fields:
    1. "summary": A detailed "Customer Note" (max 100 words). Include:
       - Customer's core issue or request.
       - Key details (product names, dates, order IDs).
       - Current status (Resolved, Pending, Needs Info).
       - Any specific preferences or tone (e.g., "Customer is impatient").
    2. "sentiment": One of the following values: "Positive", "Neutral", "Negative", "Urgent".

    Output JSON only. Do not wrap in markdown code blocks.
    `;

    contents.push({ role: 'user', parts: [{ text: prompt }] });

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents })
    });

    if (!response.ok) {
        throw new Error(`Gemini API Error: ${response.status}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

    // Clean and parse JSON
    try {
        // Find the first '{' and last '}' to extract JSON content reliably
        const jsonStart = text.indexOf('{');
        const jsonEnd = text.lastIndexOf('}');
        if (jsonStart !== -1 && jsonEnd !== -1) {
            const jsonStr = text.substring(jsonStart, jsonEnd + 1);
            return JSON.parse(jsonStr);
        }
        throw new Error("No JSON found in response");
    } catch (e) {
        console.error("Failed to parse Gemini JSON:", text);
        return { summary: "Analysis unavailable", sentiment: "Neutral" };
    }
}

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).send('Method Not Allowed');
    }

    try {
        const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
        const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
        const geminiApiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;

        if (!supabaseUrl || !supabaseKey || !geminiApiKey) {
            return res.status(500).json({ error: "Missing Server Configuration" });
        }

        const { sessionId } = req.body;
        if (!sessionId) {
            return res.status(400).json({ error: "Missing sessionId" });
        }

        const supabase = createClient(supabaseUrl, supabaseKey, {
            auth: { persistSession: false }
        });

        // 1. Fetch FULL history (Increased limit to 100 to cover almost all support chats)
        const { data: messages, error } = await supabase
            .from("messages")
            .select("sender_type, content")
            .eq("session_id", sessionId)
            .order("created_at", { ascending: false })
            .limit(100);

        if (error) throw error;

        if (!messages || messages.length === 0) {
            return res.status(200).json({ summary: "No messages yet", sentiment: "Neutral" });
        }

        // Messages come in DESC order (newest first), reverse to ASC (chronological) for AI
        const history = messages.reverse();

        // 2. Call Gemini
        const result = await callGeminiAnalysis(geminiApiKey, history);

        // 3. Return result directly (Frontend handles saving)
        return res.status(200).json(result);

    } catch (err: any) {
        console.error("[Analyze Chat] Error:", err);
        return res.status(500).json({ error: err.message });
    }
}