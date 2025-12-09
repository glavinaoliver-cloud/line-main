import { createClient } from "@supabase/supabase-js";

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
     return res.status(405).send('Method Not Allowed');
  }

  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
        return res.status(500).json({ error: "Server Configuration Error" });
    }

    // payload contains { type: 'image', url: '...' } or just text
    const { sessionId, text, type, metadata } = req.body; 

    if (!sessionId) {
        return res.status(400).json({ error: "Missing sessionId" });
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false }
    });

    // 2. Get Session
    const { data: session, error } = await supabase
      .from("chat_sessions")
      .select("line_user_id")
      .eq("id", sessionId)
      .single();

    if (error || !session) {
        return res.status(404).json({ error: "Session not found." });
    }

    // Determine Message Object for LINE
    const messageType = type || 'text';
    const messageContent = text || (messageType === 'image' ? '[Image]' : '[File]');
    let lineMessagePayload: any = { type: 'text', text: messageContent };

    if (messageType === 'image' && metadata?.url) {
        // LINE requires 'originalContentUrl' and 'previewImageUrl' (must be HTTPS)
        lineMessagePayload = {
            type: 'image',
            originalContentUrl: metadata.url,
            previewImageUrl: metadata.url // Use same for preview
        };
    } else if (messageType === 'file' && metadata?.url) {
        // LINE File logic would go here, but Push API doesn't support 'file' type directly well without linked content
        // Best practice is to send a text link for files, OR an image.
        // For simplicity, we send text link for files.
        lineMessagePayload = {
             type: 'text',
             text: `📎 File Sent: ${metadata.fileName || 'Attachment'}\n${metadata.url}`
        };
    } else if (messageType === 'sticker' && metadata?.packageId) {
        lineMessagePayload = {
            type: 'sticker',
            packageId: metadata.packageId,
            stickerId: metadata.stickerId
        };
    }

    // 3. Send to LINE
    if (!session.line_user_id.startsWith("test_")) {
        const { data: configData } = await supabase.from('bot_config').select('line_channel_access_token').eq('id', 1).single();
        const token = configData?.line_channel_access_token || process.env.LINE_CHANNEL_ACCESS_TOKEN;

        if (!token) return res.status(500).json({ error: "Missing LINE Token" });

        const lineRes = await fetch("https://api.line.me/v2/bot/message/push", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            to: session.line_user_id,
            messages: [lineMessagePayload],
          }),
        });

        if (!lineRes.ok) {
            const errorText = await lineRes.text();
            console.error("LINE API Error:", errorText);
            return res.status(500).json({ error: "Failed to send to LINE: " + errorText });
        }
    }

    // 4. Save to DB
    await supabase.from("messages").insert({
      session_id: sessionId,
      sender_type: "admin",
      content: messageContent,
      message_type: messageType,
      metadata: metadata || {}
    });

    await supabase
      .from("chat_sessions")
      .update({ last_message_at: new Date().toISOString() })
      .eq("id", sessionId);

    return res.status(200).json({ success: true });

  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}