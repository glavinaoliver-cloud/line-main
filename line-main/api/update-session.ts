import { createClient } from "@supabase/supabase-js";

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).send('Method Not Allowed');
    }

    try {
        const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
        const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

        if (!supabaseUrl || !supabaseKey) {
            return res.status(500).json({ error: "Missing Server Configuration" });
        }

        const { sessionId, summary, tags } = req.body;

        if (!sessionId) {
            return res.status(400).json({ error: "Missing sessionId" });
        }

        const supabase = createClient(supabaseUrl, supabaseKey, {
            auth: { persistSession: false }
        });

        const updates: any = {};
        if (summary !== undefined) updates.summary = summary;
        if (tags !== undefined) updates.tags = tags;

        const { error } = await supabase
            .from("chat_sessions")
            .update(updates)
            .eq("id", sessionId);

        if (error) throw error;

        return res.status(200).json({ success: true });

    } catch (err: any) {
        console.error("[Update Session] Error:", err);
        return res.status(500).json({ error: err.message });
    }
}
