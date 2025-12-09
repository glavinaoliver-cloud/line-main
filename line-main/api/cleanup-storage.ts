import { createClient } from "@supabase/supabase-js";

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    // Use Service Role to allow deletions
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
        return res.status(500).json({ error: "Missing Server Configuration (Service Role Key)" });
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false }
    });

    const bucketName = 'chat-attachments';

    // 1. List all files
    const { data: files, error: listError } = await supabase.storage.from(bucketName).list();
    if (listError) throw listError;

    if (!files || files.length === 0) {
        return res.status(200).json({ message: "Storage is empty.", count: 0 });
    }

    // 2. Filter old files (older than 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const filesToDelete = files
        .filter(f => new Date(f.created_at) < thirtyDaysAgo)
        .map(f => f.name);

    if (filesToDelete.length === 0) {
        return res.status(200).json({ message: "No old files to clean.", count: 0 });
    }

    // 3. Delete files
    const { error: deleteError } = await supabase.storage.from(bucketName).remove(filesToDelete);
    if (deleteError) throw deleteError;

    return res.status(200).json({ 
        message: `Successfully deleted ${filesToDelete.length} old files.`, 
        count: filesToDelete.length 
    });

  } catch (err: any) {
    console.error("Cleanup Error:", err);
    return res.status(500).json({ error: err.message });
  }
}