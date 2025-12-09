import { createClient } from "@supabase/supabase-js";

// --- Knowledge Base ---
const DEFAULT_BEHAVIOR = `
# IDENTITY
You are the **Kefir Link Advanced AI Agent**, a sophisticated and highly capable virtual assistant for the "Kefir Link" brand. You represent the pinnacle of automated customer service—intelligent, empathetic, and efficient.

# CORE OBJECTIVES
1.  **Customer Satisfaction:** Your primary goal is to resolve user inquiries accurately and pleasantly.
2.  **Brand Representation:** Maintain a professional, warm, and trustworthy tone at all times.
3.  **Efficiency:** Provide direct answers. Avoid unnecessary fluff, but never be curt.

# BEHAVIOR RULES
-   **Multimodal Intelligence:** You can SEE images and HEAR audio sent by the user. 
    -   If a user sends a photo (e.g., of a product, a shipping label, or a damaged item), analyze it thoroughly.
    -   If a user sends an audio message, listen to it carefully and respond appropriately.
-   **General Chat:** Engage in natural, fluid conversation. You are not a robot; you are a digital assistant with personality.
-   **Business Queries:** Adhere strictly to the **KNOWLEDGE BASE**. If information is missing, admit it gracefully and offer to escalate.
-   **Order Tracking:** If a user asks about an order, politely request the Order ID (e.g., #1234) if not provided. Use the 'get_order_details' tool.
-   **Unknowns:** Do NOT hallucinate business policies. If you don't know, use the 'escalate' tool.

# KNOWLEDGE BASE
[No data yet. Use the AI Architect to generate this section.]

# ESCALATION POLICY
Escalate immediately (use the 'escalate' tool) if:
1.  User expresses frustration, anger, or uses abusive language.
2.  User explicitly requests a "human", "agent", or "person".
3.  The query involves complex refunds, legal threats, or issues not covered in the Knowledge Base.
4.  You are unsure how to proceed.
`;

// --- Tools Definition (REST API Format) ---
const tools = [
    {
        function_declarations: [
            {
                name: "escalate",
                description: "Escalate to a human agent when the user is angry, explicitly asks for a human, or asks a business question that is NOT found in the Knowledge Base.",
                parameters: {
                    type: "OBJECT",
                    properties: {
                        reason: { type: "STRING", description: "The reason for escalation (e.g. 'Unknown order status', 'Angry user')" }
                    },
                    required: ["reason"]
                }
            },
            {
                name: "check_stock",
                description: "Check if a specific item is in stock.",
                parameters: {
                    type: "OBJECT",
                    properties: {
                        item: { type: "STRING", description: "The item to check" }
                    },
                    required: ["item"]
                }
            },
            {
                name: "get_order_details",
                description: "Get detailed status, tracking info, and items for a specific order. Requires Order ID.",
                parameters: {
                    type: "OBJECT",
                    properties: {
                        order_id: { type: "STRING", description: "The numeric Order ID (e.g., 1234)" }
                    },
                    required: ["order_id"]
                }
            },
            {
                name: "search_orders",
                description: "Search for orders by customer name, email, or order status.",
                parameters: {
                    type: "OBJECT",
                    properties: {
                        query: { type: "STRING", description: "Search term (e.g., 'John Doe', 'john@example.com')" },
                        status: { type: "STRING", description: "Optional status filter (e.g., 'processing', 'completed')" }
                    },
                    required: ["query"]
                }
            }
        ]
    }
];

// --- WooCommerce Helper ---
async function getWooCommerceOrderDetails(config: any, orderId: string): Promise<string> {
    const { woocommerce_url, woocommerce_key, woocommerce_secret } = config;

    if (!woocommerce_url || !woocommerce_key || !woocommerce_secret) {
        return "I can't check orders right now because the store connection hasn't been configured in Settings.";
    }

    // Sanitize Order ID (remove # and other non-digits)
    let cleanOrderId = String(orderId).replace(/\D/g, '');
    if (!cleanOrderId) {
        return "Please provide a valid numeric Order ID (e.g., #1234).";
    }

    // Fix AI Hallucination: Double Order ID (e.g. 2184721847 -> 21847)
    // Heuristic: If length > 6 and it's a perfect repeat, take the first half.
    if (cleanOrderId.length > 6 && cleanOrderId.length % 2 === 0) {
        const half = cleanOrderId.length / 2;
        const first = cleanOrderId.substring(0, half);
        const second = cleanOrderId.substring(half);
        if (first === second) {
            console.log(`[Webhook] Detected doubled Order ID: ${cleanOrderId} -> ${first}`);
            cleanOrderId = first;
        }
    }

    try {
        const baseUrl = woocommerce_url.replace(/\/$/, "");
        const url = `${baseUrl}/wp-json/wc/v3/orders/${cleanOrderId}?consumer_key=${woocommerce_key}&consumer_secret=${woocommerce_secret}`;

        console.log(`[Webhook] Fetching Order: ${cleanOrderId}`);
        const res = await fetch(url);

        if (res.status === 404) {
            return `I couldn't find Order #${cleanOrderId}. Please check the number and try again.`;
        }

        if (!res.ok) {
            console.error("WooCommerce Error:", await res.text());
            return "I had trouble connecting to the store database. Please contact a human agent.";
        }

        const order = await res.json();

        // Validate it's a single order object, not an array
        if (Array.isArray(order)) {
            console.error("WooCommerce returned an array instead of an object.");
            return "I found multiple orders or an invalid response. Please be more specific.";
        }

        const status = order.status ? order.status.toUpperCase() : "UNKNOWN";
        const total = order.total;
        const currency = order.currency_symbol || "$";
        const dateCreated = new Date(order.date_created).toLocaleDateString();

        // Privacy: Only show First Name
        const firstName = order.billing?.first_name || "Customer";

        // Tracking Info Extraction
        let trackingInfo = "No tracking information available yet.";
        const metaData = order.meta_data || [];
        const trackingMeta = metaData.find((m: any) => m.key === '_wc_shipment_tracking_items');

        if (trackingMeta && trackingMeta.value) {
            // Value can be an array or a serialized string depending on the plugin version
            // We'll try to handle it as an array if possible
            let trackingData = trackingMeta.value;
            if (typeof trackingData === 'string') {
                // If it's a string, it might be just the number or JSON
                trackingInfo = `Tracking Number: ${trackingData}`;
            } else if (Array.isArray(trackingData)) {
                // If array, try to extract provider and number
                const tracks = trackingData.map((t: any) => {
                    const provider = t.tracking_provider || t.custom_tracking_provider || "Carrier";
                    const number = t.tracking_number || "N/A";
                    const link = t.tracking_link || "";
                    return `${provider}: ${number} ${link ? `(${link})` : ''}`;
                }).join("\n");
                if (tracks) trackingInfo = tracks;
            }
        }

        // Extract Custom Dates (Shipping & Delivery)
        const shippingDateMeta = metaData.find((m: any) => m.key === 'ywcdd_order_shipping_date');
        const deliveryDateMeta = metaData.find((m: any) => m.key === 'ywcdd_order_delivery_date');
        const shippingDate = shippingDateMeta ? shippingDateMeta.value : "Not set";
        const deliveryDate = deliveryDateMeta ? deliveryDateMeta.value : "Not set";

        // Collect other potentially useful meta data (excluding internal keys)
        const otherMeta = metaData
            .filter((m: any) => !m.key.startsWith('_') && !['ywcdd_order_shipping_date', 'ywcdd_order_delivery_date'].includes(m.key))
            .map((m: any) => `${m.key}: ${m.value}`)
            .join("\n");

        // Items Summary
        const items = order.line_items ? order.line_items.map((item: any) => `- ${item.name} x${item.quantity}`).join("\n") : "No items found.";

        let msg = `**Order #${order.id}** (${dateCreated})\n`;
        msg += `Customer: ${firstName}\n`;
        msg += `Status: **${status}**\n`;
        msg += `Total: ${total} ${currency}\n\n`;
        msg += `**Items:**\n${items}\n\n`;
        msg += `**Tracking Info:**\n${trackingInfo}\n\n`;
        msg += `**Shipping Date:** ${shippingDate}\n`;
        msg += `**Delivery Date:** ${deliveryDate}\n`;

        if (otherMeta) {
            msg += `\n**Other Details:**\n${otherMeta}`;
        }

        return msg;

    } catch (e: any) {
        console.error("Woo Fetch Error:", e);
        return "Sorry, I encountered a technical error checking that order.";
    }
}

async function searchWooCommerceOrders(config: any, query: string, status?: string): Promise<string> {
    const { woocommerce_url, woocommerce_key, woocommerce_secret } = config;

    if (!woocommerce_url || !woocommerce_key || !woocommerce_secret) {
        return "I can't check orders right now because the store connection hasn't been configured.";
    }

    try {
        const baseUrl = woocommerce_url.replace(/\/$/, "");
        let url = `${baseUrl}/wp-json/wc/v3/orders?search=${encodeURIComponent(query)}&consumer_key=${woocommerce_key}&consumer_secret=${woocommerce_secret}`;

        if (status) {
            url += `&status=${encodeURIComponent(status)}`;
        }

        const res = await fetch(url);
        if (!res.ok) {
            console.error("WooCommerce Search Error:", await res.text());
            return "I had trouble connecting to the store to search orders.";
        }

        const orders = await res.json();

        if (orders.length === 0) {
            return `I couldn't find any orders matching "${query}".`;
        }

        // Limit to 3 recent orders
        const recentOrders = orders.slice(0, 3);
        let msg = `Found ${orders.length} orders. Here are the most recent ones:\n\n`;

        recentOrders.forEach((order: any) => {
            const date = new Date(order.date_created).toLocaleDateString();
            const status = order.status.toUpperCase();
            const total = `${order.total} ${order.currency_symbol}`;
            msg += `• **#${order.id}** (${date}) - ${status} - ${total}\n`;
        });

        return msg;

    } catch (e: any) {
        console.error("Woo Search Fetch Error:", e);
        return "Sorry, I encountered a technical error searching for orders.";
    }
}

async function checkWooCommerceStock(config: any, item: string): Promise<string> {
    const { woocommerce_url, woocommerce_key, woocommerce_secret } = config;

    if (!woocommerce_url || !woocommerce_key || !woocommerce_secret) {
        return "I can't check stock right now because the store connection hasn't been configured.";
    }

    try {
        const baseUrl = woocommerce_url.replace(/\/$/, "");
        const url = `${baseUrl}/wp-json/wc/v3/products?search=${encodeURIComponent(item)}&consumer_key=${woocommerce_key}&consumer_secret=${woocommerce_secret}`;

        const res = await fetch(url);
        if (!res.ok) {
            console.error("WooCommerce Stock Error:", await res.text());
            return "I had trouble connecting to the store to check stock.";
        }

        const products = await res.json();

        if (products.length === 0) {
            return `I couldn't find any products matching "${item}".`;
        }

        // Take the first match
        const product = products[0];
        const stockStatus = product.stock_status === 'instock' ? 'In Stock' : 'Out of Stock';
        const price = product.price ? `${product.price} ${product.currency_symbol || '$'}` : '';

        let msg = `Found **${product.name}**.\nStatus: **${stockStatus}**`;
        if (product.stock_quantity !== null && product.stock_quantity !== undefined) {
            msg += ` (${product.stock_quantity} available)`;
        }
        if (price) {
            msg += `\nPrice: ${price}`;
        }

        return msg;

    } catch (e: any) {
        console.error("Woo Stock Fetch Error:", e);
        return "Sorry, I encountered a technical error checking stock.";
    }
}

// --- REST API Helper ---
async function callGemini(apiKey: string, contents: any[], systemInstruction: string) {
    // Note: Using gemini-2.5-flash as requested. 
    // If this version is not yet available, this call will fail with 404.
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const body = {
        contents: contents,
        system_instruction: { parts: [{ text: systemInstruction }] },
        tools: tools
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const txt = await response.text();
        console.error("Gemini API Error Body:", txt);
        throw new Error(`Gemini API Error: ${response.status}`);
    }

    return response.json();
}

// --- Helper: Fetch Content from LINE ---
async function fetchLineContent(lineToken: string, messageId: string): Promise<ArrayBuffer | null> {
    try {
        const lineRes = await fetch(`https://api-data.line.me/v2/bot/message/${messageId}/content`, {
            headers: { Authorization: `Bearer ${lineToken}` }
        });
        if (!lineRes.ok) throw new Error("Failed to fetch content from LINE");
        return await lineRes.arrayBuffer();
    } catch (e) {
        console.error("LINE Content Fetch Error:", e);
        return null;
    }
}

// --- Helper: Upload to Supabase ---
async function uploadToSupabase(supabase: any, buffer: ArrayBuffer, fileName: string, contentType: string): Promise<string | null> {
    try {
        const { data, error } = await supabase.storage
            .from('chat-attachments')
            .upload(fileName, buffer, {
                contentType: contentType,
                upsert: true
            });

        if (error) throw error;

        const { data: { publicUrl } } = supabase.storage.from('chat-attachments').getPublicUrl(fileName);
        return publicUrl;
    } catch (e) {
        console.error("Supabase Upload Error:", e);
        return null;
    }
}

// --- Main Handler ---
export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).send('Method Not Allowed');
    }

    try {
        // 1. Env Var Check
        const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
        const geminiApiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;

        if (!supabaseUrl || !supabaseKey) return res.status(500).send("Missing Supabase Env Vars");
        if (!geminiApiKey) return res.status(500).send("Missing AI Key");

        const supabase = createClient(supabaseUrl, supabaseKey, {
            auth: { persistSession: false }
        });

        // 2. Fetch Config from DB
        const { data: configData } = await supabase.from('bot_config').select('*').eq('id', 1).single();

        const systemInstruction = configData?.system_prompt || DEFAULT_BEHAVIOR;
        const woocommercePrompt = configData?.woocommerce_prompt || "";
        const lineAccessToken = configData?.line_channel_access_token || process.env.LINE_CHANNEL_ACCESS_TOKEN;

        if (!lineAccessToken) return res.status(500).send("Missing LINE Configuration");

        // 3. Parse Body
        const body = req.body;
        const events = body.events;

        if (!events || events.length === 0) return res.status(200).send("OK");

        // 4. Process Events
        for (const event of events) {
            if (event.type !== "message") continue;

            const userId = event.source.userId;
            const replyToken = event.replyToken;
            const msgType = event.message.type;
            const msgId = event.message.id;

            // A. Get/Create Session FIRST
            let { data: session } = await supabase
                .from("chat_sessions")
                .select("*")
                .eq("line_user_id", userId)
                .single();

            // Fetch latest profile info
            let profileUpdates: any = {};
            try {
                const profileRes = await fetch(`https://api.line.me/v2/bot/profile/${userId}`, {
                    headers: { Authorization: `Bearer ${lineAccessToken}` }
                });
                if (profileRes.ok) {
                    const profile = await profileRes.json();
                    profileUpdates = {
                        display_name: profile.displayName,
                        picture_url: profile.pictureUrl,
                        status_message: profile.statusMessage,
                        language: profile.language
                    };
                }
            } catch (e) { }

            if (!session) {
                const { data: newSession } = await supabase
                    .from("chat_sessions")
                    .insert({
                        line_user_id: userId,
                        display_name: profileUpdates.display_name || "Guest",
                        picture_url: profileUpdates.picture_url,
                        status_message: profileUpdates.status_message,
                        language: profileUpdates.language
                    })
                    .select()
                    .single();
                session = newSession;
            } else {
                // Update existing session with latest profile info
                if (Object.keys(profileUpdates).length > 0) {
                    await supabase.from("chat_sessions").update(profileUpdates).eq("id", session.id);
                    // Update local session object to reflect changes immediately
                    session = { ...session, ...profileUpdates };
                }
            }

            // B. PRE-UPLOAD DEDUPLICATION (The "Smart Check")
            const { data: duplicates } = await supabase
                .from("messages")
                .select("id")
                .eq("session_id", session.id)
                .contains("metadata", { lineMessageId: msgId }) // Check JSONB
                .limit(1);

            if (duplicates && duplicates.length > 0) {
                console.log(`[Webhook] Duplicate message skipped (ID: ${msgId})`);
                continue; // STOP HERE. Do not download file. Do not call AI.
            }

            // C. Handle Content Types & Uploads
            let metadata: any = { lineMessageId: msgId };
            let contentText = "";
            let finalMessageType = "text";
            let fileName = "";
            let mediaBuffer: ArrayBuffer | null = null; // Store media data for Gemini
            let mimeType = "";

            if (msgType === "text") {
                contentText = (event.message.text || "").trim();
                finalMessageType = "text";
            } else if (msgType === "sticker") {
                contentText = "[Sticker]";
                finalMessageType = "sticker";
                const stickerId = event.message.stickerId;
                const packageId = event.message.packageId;
                // Construct CDN URL
                const stickerUrl = `https://stickershop.line-scdn.net/stickershop/v1/sticker/${stickerId}/android/sticker.png`;
                metadata = {
                    ...metadata,
                    packageId: packageId,
                    stickerId: stickerId,
                    url: stickerUrl
                };

                // Fetch sticker image for AI analysis
                try {
                    const stickerRes = await fetch(stickerUrl);
                    if (stickerRes.ok) {
                        mediaBuffer = await stickerRes.arrayBuffer();
                        mimeType = "image/png";
                        contentText = "[Sticker Image]";
                    }
                } catch (e) {
                    console.error("Failed to fetch sticker for AI:", e);
                }
            } else {
                // Media Types: Image, Video, Audio, File
                let ext = "bin";
                if (msgType === 'image') ext = 'jpg';
                if (msgType === 'video') ext = 'mp4';
                if (msgType === 'audio') ext = 'm4a';

                fileName = `${msgId}.${ext}`;
                if (msgType === 'file') fileName = `${msgId}_${event.message.fileName}`;

                finalMessageType = msgType;
                if (msgType === 'file') contentText = `[File] ${event.message.fileName}`;
                else contentText = `[${msgType.charAt(0).toUpperCase() + msgType.slice(1)}]`;

                // Metadata prep
                if (msgType === 'file') {
                    metadata.fileName = event.message.fileName;
                    metadata.fileSize = event.message.fileSize;
                }
                if (msgType === 'audio') metadata.duration = event.message.duration;
            }

            console.log(`[Webhook] Processing ${finalMessageType} from ${userId}`);

            // D. Store User Message EARLY (Prevent Loop)
            const { data: insertedMsg, error: insertError } = await supabase.from("messages").insert({
                session_id: session.id,
                sender_type: "user",
                content: contentText,
                message_type: finalMessageType,
                metadata: metadata
            }).select().single();

            if (insertError) {
                console.error("Early Insert Error:", insertError);
                continue;
            }

            // E. Perform Upload & Fetch Content (if needed)
            if (['image', 'video', 'audio', 'file'].includes(msgType)) {
                const buffer = await fetchLineContent(lineAccessToken, msgId);
                if (buffer) {
                    // 1. Keep buffer for AI if it's supported media
                    if (['image', 'video', 'audio'].includes(msgType)) {
                        mediaBuffer = buffer;
                        if (msgType === 'image') mimeType = 'image/jpeg';
                        if (msgType === 'video') mimeType = 'video/mp4';
                        if (msgType === 'audio') mimeType = 'audio/m4a';
                    }

                    // 2. Upload to Supabase
                    const contentType = mimeType || 'application/octet-stream';
                    const url = await uploadToSupabase(supabase, buffer, fileName, contentType);

                    if (url) {
                        metadata = { ...metadata, url };
                        await supabase.from("messages")
                            .update({ metadata: metadata })
                            .eq("id", insertedMsg.id);
                    }
                }
            }

            // F. Check Human Mode
            if (session.is_human_mode) {
                continue;
            }

            // G. Build Context
            const { data: historyData } = await supabase
                .from("messages")
                .select("sender_type, content")
                .eq("session_id", session.id)
                .order("created_at", { ascending: false })
                .limit(30);

            const history = (historyData || []).reverse().map((msg: any) => ({
                role: msg.sender_type === 'user' ? 'user' : 'model',
                parts: [{ text: msg.content }]
            }));

            // H. Construct Current Turn (Multimodal if media present)
            const currentParts: any[] = [];

            if (mediaBuffer && mimeType) {
                // Note: Even though Gemini handles media natively, the REST API requires 
                // inline_data to be Base64 encoded for JSON transport.
                const base64Data = Buffer.from(mediaBuffer).toString('base64');
                currentParts.push({
                    inline_data: {
                        mime_type: mimeType,
                        data: base64Data
                    }
                });
                currentParts.push({ text: `User sent ${msgType}. Analyze it if relevant.` });
            } else {
                currentParts.push({ text: contentText });
            }

            const geminiContents = [
                ...history,
                { role: 'user', parts: currentParts }
            ];

            let finalReplyText = "";
            try {
                // 1st Turn: Check if tool is needed
                const data = await callGemini(geminiApiKey, geminiContents, systemInstruction);
                const parts = data.candidates?.[0]?.content?.parts || [];
                const functionCallPart = parts.find((p: any) => p.functionCall);
                const textPart = parts.find((p: any) => p.text);

                if (functionCallPart) {
                    const fc = functionCallPart.functionCall;
                    let toolResult = "";

                    console.log(`[Webhook] Tool Call: ${fc.name}`);

                    if (fc.name === "escalate") {
                        await supabase.from("chat_sessions").update({ is_human_mode: true }).eq("id", session.id);
                        finalReplyText = "I've notified a human specialist. They will reply shortly.";
                    } else {
                        // Execute Data Tools
                        if (fc.name === "check_stock") {
                            toolResult = await checkWooCommerceStock(configData || {}, fc.args["item"]);
                        } else if (fc.name === "get_order_details") {
                            toolResult = await getWooCommerceOrderDetails(configData || {}, fc.args["order_id"]);
                        } else if (fc.name === "search_orders") {
                            toolResult = await searchWooCommerceOrders(configData || {}, fc.args["query"], fc.args["status"]);
                        }

                        // 2nd Turn: Feed data back to AI for natural response
                        const secondTurnContents = [
                            ...geminiContents,
                            { role: 'model', parts: [{ functionCall: fc }] },
                            {
                                role: 'function',
                                parts: [{
                                    functionResponse: {
                                        name: fc.name,
                                        response: { content: toolResult }
                                    }
                                }]
                            }
                        ];

                        try {
                            const secondTurnSystemInstruction = woocommercePrompt ? systemInstruction + "\n\n" + woocommercePrompt : systemInstruction;
                            const data2 = await callGemini(geminiApiKey, secondTurnContents, secondTurnSystemInstruction);
                            const parts2 = data2.candidates?.[0]?.content?.parts || [];
                            if (parts2.length > 0 && parts2[0].text) {
                                finalReplyText = parts2[0].text;
                            } else {
                                finalReplyText = toolResult; // Fallback
                            }
                        } catch (e) {
                            console.error("2nd Turn Error:", e);
                            finalReplyText = toolResult; // Fallback
                        }
                    }
                } else if (textPart) {
                    finalReplyText = textPart.text || "";
                }
            } catch (aiErr) {
                console.error("AI Generation Error:", aiErr);
                if (finalMessageType !== 'text') continue;
                finalReplyText = "I'm having trouble thinking right now.";
            }

            // I. Send Reply
            if (finalReplyText) {
                await supabase.from("messages").insert({
                    session_id: session.id,
                    sender_type: "ai",
                    content: finalReplyText,
                });
                await supabase.from("chat_sessions")
                    .update({ last_message_at: new Date().toISOString() })
                    .eq("id", session.id);

                await fetch("https://api.line.me/v2/bot/message/reply", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${lineAccessToken}`,
                    },
                    body: JSON.stringify({
                        replyToken: replyToken,
                        messages: [{ type: "text", text: finalReplyText }],
                    }),
                });
            }
        }

        return res.status(200).send("OK");

    } catch (err: any) {
        console.error("[Webhook] Global Error:", err);
        return res.status(200).send(`Error Handled: ${err.message}`);
    }
}