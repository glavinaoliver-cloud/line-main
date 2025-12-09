import { createClient } from "@supabase/supabase-js";

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).send('Method Not Allowed');
    }

    try {
        const { sessionId, prompt } = req.body;

        if (!sessionId || !prompt) {
            return res.status(400).json({ error: "Missing sessionId or prompt" });
        }

        // 1. Env Var Check
        const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
        const geminiApiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;

        if (!supabaseUrl || !supabaseKey) return res.status(500).json({ error: "Missing Supabase Configuration" });
        if (!geminiApiKey) return res.status(500).json({ error: "Missing AI Configuration" });

        const supabase = createClient(supabaseUrl, supabaseKey, {
            auth: { persistSession: false }
        });

        // 2. Fetch Context (Last 20 messages)
        const { data: messages, error } = await supabase
            .from("messages")
            .select("sender_type, content")
            .eq("session_id", sessionId)
            .order("created_at", { ascending: false })
            .limit(20);

        if (error) throw error;

        // Format history for context
        const historyText = (messages || [])
            .reverse()
            .map((m: any) => `${m.sender_type === 'user' ? 'Customer' : 'AI Agent'}: ${m.content}`)
            .join("\n");

        // 3. Fetch System Prompt
        const { data: config } = await supabase
            .from('bot_config')
            .select('system_prompt')
            .eq('id', 1)
            .single();

        const basePrompt = config?.system_prompt || `You are an expert Customer Service Supervisor and Copywriter. 
Your goal is to help a human agent craft the perfect reply to a customer.`;

        // 4. Construct Prompt
        const finalPrompt = `
${basePrompt}

You have access to the recent conversation history.

CONTEXT:
${historyText}

INSTRUCTIONS:
- Analyze the conversation context.
- Provide a helpful, professional, and empathetic response or suggestion based on the user's prompt.
- If the user asks for a draft, provide a ready-to-send response.
- Keep it concise and actionable.
`;

        // 4. Call Gemini
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [
                    {
                        role: "user",
                        parts: [{ text: finalPrompt + "\n\nAGENT REQUEST: " + prompt }]
                    }
                ]
            })
        });

        if (!response.ok) {
            const txt = await response.text();
            console.error("Gemini API Error:", txt);
            throw new Error(`Gemini API Error: ${response.status}`);
        }

        const data = await response.json();
        const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text || "I couldn't generate a suggestion.";

        return res.status(200).json({ suggestion: aiText });

    } catch (err: any) {
        console.error("[Brainstorm] Error:", err);
        return res.status(500).json({ error: err.message });
    }
}
