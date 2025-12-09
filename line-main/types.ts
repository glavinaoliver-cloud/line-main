export interface ChatSession {
  id: string;
  line_user_id: string;
  display_name: string | null;
  picture_url?: string | null;
  status_message?: string | null;
  language?: string | null;
  is_human_mode: boolean;
  last_message_at: string;
  summary?: string;
  sentiment?: string;
  tags?: string[];
}

export interface Message {
  id: string;
  session_id: string;
  sender_type: 'user' | 'ai' | 'admin';
  content: string;
  message_type?: 'text' | 'image' | 'video' | 'audio' | 'file' | 'sticker';
  metadata?: any; // Stores URLs, sticker IDs, file names, etc.
  created_at: string;
}