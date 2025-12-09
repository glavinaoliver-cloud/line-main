import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { Session } from '@supabase/supabase-js';
import { ChatSession, Message } from '../types';
import Sidebar from './Dashboard/Sidebar';
import ChatArea from './Dashboard/ChatArea';
import AiCopilotWidget from './Dashboard/AiCopilotWidget';
import ImageZoomModal from './Dashboard/ImageZoomModal';

interface DashboardProps {
  session: Session;
  onNavigateSettings: () => void;
  onNavigateKnowledge: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ session, onNavigateSettings, onNavigateKnowledge }) => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Image Zoom State
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Brainstorming / Copilot State
  const [brainstormInput, setBrainstormInput] = useState('');
  const [brainstormHistory, setBrainstormHistory] = useState<{ role: 'user' | 'ai', content: string }[]>([]);
  const [brainstorming, setBrainstorming] = useState(false);
  const [showCopilot, setShowCopilot] = useState(false);

  // Fetch Sessions
  useEffect(() => {
    const fetchSessions = async () => {
      setFetchError(null);
      const { data, error } = await supabase
        .from('chat_sessions')
        .select('*')
        .order('last_message_at', { ascending: false });

      if (error) {
        console.error("Error fetching sessions:", error);
        setFetchError(error.message);
      } else if (data) {
        setSessions(data);
      }
    };

    fetchSessions();

    const channel = supabase
      .channel('public:chat_sessions')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_sessions' }, (payload) => {
        if (payload.eventType === 'UPDATE') {
          setSessions(prev => prev.map(s => s.id === payload.new.id ? { ...s, ...payload.new } : s));
        } else if (payload.eventType === 'INSERT') {
          setSessions(prev => [payload.new as ChatSession, ...prev]);
        } else if (payload.eventType === 'DELETE') {
          setSessions(prev => prev.filter(s => s.id !== payload.old.id));
        } else {
          fetchSessions();
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // Fetch Messages
  useEffect(() => {
    if (!selectedSessionId) {
      setMessages([]);
      setBrainstormHistory([]); // Clear brainstorm history on session switch
      return;
    }

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('session_id', selectedSessionId)
        .order('created_at', { ascending: true });

      if (error) console.error("Error fetching messages:", error);
      if (data) setMessages(data);
    };

    fetchMessages();

    const channel = supabase
      .channel(`public:messages:session_id=eq.${selectedSessionId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `session_id=eq.${selectedSessionId}` },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => {
            if (prev.some(m => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [selectedSessionId]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectedSession = sessions.find(s => s.id === selectedSessionId);

  // --- Notes & Tags Logic ---

  const handleSaveNotes = async (notes: string) => {
    if (!selectedSessionId) return;
    try {
      await fetch('/api/update-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: selectedSessionId, summary: notes })
      });
      // Optimistic update
      setSessions(prev => prev.map(s => s.id === selectedSessionId ? { ...s, summary: notes } : s));
    } catch (e) {
      console.error("Failed to save notes", e);
      alert("Failed to save notes");
    }
  };

  const handleGenerateNotes = async (): Promise<string> => {
    if (!selectedSessionId) return "";
    setAnalyzing(true);
    try {
      const response = await fetch('/api/analyze-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: selectedSessionId })
      });
      const data = await response.json();

      // Update sentiment if returned
      if (data.sentiment) {
        setSessions(prev => prev.map(s => s.id === selectedSessionId ? { ...s, sentiment: data.sentiment } : s));
      }

      return data.notes || data.summary || "";
    } catch (e) {
      console.error("Analysis failed", e);
      return "Error generating notes.";
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddTag = async (tag: string) => {
    if (!selectedSessionId || !selectedSession) return;
    const newTags = [...(selectedSession.tags || []), tag];

    try {
      await fetch('/api/update-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: selectedSessionId, tags: newTags })
      });
      // Optimistic update
      setSessions(prev => prev.map(s => s.id === selectedSessionId ? { ...s, tags: newTags } : s));
    } catch (e) {
      console.error("Failed to add tag", e);
    }
  };

  const handleRemoveTag = async (tag: string) => {
    if (!selectedSessionId || !selectedSession) return;
    const newTags = (selectedSession.tags || []).filter(t => t !== tag);

    try {
      await fetch('/api/update-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: selectedSessionId, tags: newTags })
      });
      // Optimistic update
      setSessions(prev => prev.map(s => s.id === selectedSessionId ? { ...s, tags: newTags } : s));
    } catch (e) {
      console.error("Failed to remove tag", e);
    }
  };

  // --- End Notes & Tags Logic ---


  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSessionId || !newMessage.trim()) return;

    setSending(true);
    try {
      const response = await fetch('/api/admin-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: selectedSessionId,
          text: newMessage
        })
      });

      if (!response.ok) {
        let errorMessage = `Server Error: ${response.status} ${response.statusText}`;
        try {
          const contentType = response.headers.get("content-type");
          if (contentType && contentType.indexOf("application/json") !== -1) {
            const errData = await response.json();
            if (errData.error) errorMessage = errData.error;
          } else {
            const text = await response.text();
            console.error("Non-JSON Error Response:", text.substring(0, 200));
          }
        } catch (e) {
          console.error("Failed to parse error response", e);
        }
        throw new Error(errorMessage);
      }

      setNewMessage('');
    } catch (err: any) {
      console.error(err);
      alert(`Failed to send message:\n${err.message}`);
    } finally {
      setSending(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !selectedSessionId) return;

    const file = e.target.files[0];
    setSending(true);

    try {
      // 1. Upload to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${selectedSessionId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('chat-attachments')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // 2. Get Public URL
      const { data: { publicUrl } } = supabase.storage
        .from('chat-attachments')
        .getPublicUrl(filePath);

      // 3. Determine Type
      const isImage = file.type.startsWith('image/');
      const type = isImage ? 'image' : 'file';

      // 4. Send via API
      const response = await fetch('/api/admin-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: selectedSessionId,
          type: type,
          text: isImage ? '' : file.name,
          metadata: {
            url: publicUrl,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type
          }
        })
      });

      if (!response.ok) {
        throw new Error("Failed to send file message");
      }

    } catch (error: any) {
      console.error("File upload error:", error);
      alert("Failed to upload/send file: " + error.message);
    } finally {
      setSending(false);
    }
  };

  const handleBrainstormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSessionId || !brainstormInput.trim()) return;

    const prompt = brainstormInput;
    setBrainstormInput('');
    setBrainstormHistory(prev => [...prev, { role: 'user', content: prompt }]);
    setBrainstorming(true);

    try {
      const response = await fetch('/api/brainstorm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: selectedSessionId,
          prompt: prompt
        })
      });

      if (!response.ok) throw new Error("Failed to get suggestion");
      const data = await response.json();

      setBrainstormHistory(prev => [...prev, { role: 'ai', content: data.suggestion }]);
    } catch (error) {
      console.error("Brainstorm error:", error);
      setBrainstormHistory(prev => [...prev, { role: 'ai', content: "Sorry, I couldn't help with that right now." }]);
    } finally {
      setBrainstorming(false);
    }
  };

  const copyToInput = (text: string) => {
    setNewMessage(text);
  };

  const deleteSession = async (e: React.MouseEvent | null, id: string) => {
    if (e) e.stopPropagation();
    if (!confirm("Are you sure you want to delete this chat history? This action cannot be undone.")) return;

    const { error } = await supabase.from('chat_sessions').delete().eq('id', id);
    if (error) {
      alert("Failed to delete: " + error.message);
    } else {
      setSessions(prev => prev.filter(s => s.id !== id));
      if (selectedSessionId === id) {
        setSelectedSessionId(null);
        setMessages([]);
      }
    }
  };

  const toggleHumanMode = async (sessionId: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('chat_sessions')
      .update({ is_human_mode: !currentStatus })
      .eq('id', sessionId);

    if (error) console.error("Error toggling mode:", error);
  };

  // Zoom Handlers
  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.5, 5));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.5, 0.5));
  const handleResetZoom = () => setZoomLevel(1);
  const closeZoomModal = () => {
    setSelectedImage(null);
    setZoomLevel(1);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.deltaY < 0) {
      setZoomLevel(prev => Math.min(prev + 0.2, 5));
    } else {
      setZoomLevel(prev => Math.max(prev - 0.2, 0.5));
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-sans">
      <Sidebar
        sessions={sessions}
        selectedSessionId={selectedSessionId}
        onSelectSession={setSelectedSessionId}
        onDeleteSession={deleteSession}
        onNavigateSettings={onNavigateSettings}
        onNavigateKnowledge={onNavigateKnowledge}
        onSignOut={() => supabase.auth.signOut()}
        fetchError={fetchError}
      />

      <ChatArea
        selectedSession={selectedSession}
        messages={messages}
        analyzing={analyzing}
        onTriggerAnalysis={() => { }} // Deprecated in favor of onGenerateNotes
        onToggleHumanMode={() => selectedSessionId && toggleHumanMode(selectedSessionId, !!selectedSession?.is_human_mode)}
        onBack={() => setSelectedSessionId(null)}
        onImageClick={setSelectedImage}
        newMessage={newMessage}
        setNewMessage={setNewMessage}
        sending={sending}
        onSendMessage={handleSendMessage}
        onFileUpload={handleFileUpload}
        onNavigateSettings={onNavigateSettings}
        onNavigateKnowledge={onNavigateKnowledge}
        // New Props
        onSaveNotes={handleSaveNotes}
        onGenerateNotes={handleGenerateNotes}
        onAddTag={handleAddTag}
        onRemoveTag={handleRemoveTag}
        showCopilot={showCopilot}
        onToggleCopilot={() => setShowCopilot(!showCopilot)}
      />

      {selectedSessionId && showCopilot && (
        <AiCopilotWidget
          history={brainstormHistory}
          input={brainstormInput}
          onInputChange={setBrainstormInput}
          onSubmit={handleBrainstormSubmit}
          loading={brainstorming}
          onCopyToChat={copyToInput}
          onClose={() => setShowCopilot(false)}
        />
      )}

      <ImageZoomModal
        selectedImage={selectedImage}
        zoomLevel={zoomLevel}
        onClose={closeZoomModal}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetZoom={handleResetZoom}
        onWheel={handleWheel}
      />
    </div>
  );
};

export default Dashboard;