import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { Session } from '@supabase/supabase-js';
import { ChatSession, Message } from '../types';
import { LogOut, Send, AlertCircle, Bot, User as UserIcon, AlertTriangle, Settings, ArrowRight, PlusCircle, Trash, BookOpen, RefreshCw, Activity, Paperclip, Image as ImageIcon, FileText } from 'lucide-react';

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
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    triggerChatAnalysis(selectedSessionId);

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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectedSession = sessions.find(s => s.id === selectedSessionId);

  const triggerChatAnalysis = async (sessionId: string) => {
      setAnalyzing(true);
      try {
          const response = await fetch('/api/analyze-chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sessionId })
          });
          
          if (response.ok) {
              const data = await response.json();
              setSessions(prev => prev.map(s => 
                  s.id === sessionId 
                      ? { ...s, summary: data.summary, sentiment: data.sentiment } 
                      : s
              ));
          }
      } catch (e) {
          console.error("Analysis network error", e);
      } finally {
          setAnalyzing(false);
      }
  };

  const sendMessage = async (payload: any) => {
    if (!selectedSessionId) return;
    setSending(true);
    try {
        const response = await fetch('/api/admin-push', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                sessionId: selectedSessionId, 
                ...payload
            })
        });

        if (!response.ok) {
            throw new Error(`Server Error: ${response.status}`);
        }
    } catch (err: any) {
        alert(`Failed to send: ${err.message}`);
    } finally {
        setSending(false);
    }
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    await sendMessage({ text: newMessage, type: 'text' });
    setNewMessage('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedSessionId) return;

    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';

    const isImage = file.type.startsWith('image/');
    setSending(true);

    try {
        const fileName = `${Date.now()}_${file.name}`;
        const { data, error } = await supabase.storage
            .from('chat-attachments')
            .upload(fileName, file);

        if (error) throw error;

        const { data: { publicUrl } } = supabase.storage
            .from('chat-attachments')
            .getPublicUrl(fileName);

        await sendMessage({
            type: isImage ? 'image' : 'file',
            text: isImage ? '[Image]' : `[File] ${file.name}`,
            metadata: { url: publicUrl, fileName: file.name }
        });

    } catch (err: any) {
        alert("Upload failed: " + err.message);
    } finally {
        setSending(false);
    }
  };

  const deleteSession = async (e: React.MouseEvent | null, id: string) => {
    if (e) e.stopPropagation();
    if (!confirm("Delete chat history?")) return;
    const { error } = await supabase.from('chat_sessions').delete().eq('id', id);
    if (error) alert(error.message);
    else {
        setSessions(prev => prev.filter(s => s.id !== id));
        if (selectedSessionId === id) {
            setSelectedSessionId(null);
            setMessages([]);
        }
    }
  };

  const toggleHumanMode = async (sessionId: string, currentStatus: boolean) => {
    await supabase
        .from('chat_sessions')
        .update({ is_human_mode: !currentStatus })
        .eq('id', sessionId);
  };

  const getSentimentColor = (sentiment?: string) => {
      const s = (sentiment || '').toLowerCase();
      if (s.includes('positive')) return 'bg-green-100 text-green-700 border-green-200';
      if (s.includes('negative') || s.includes('urgent')) return 'bg-red-100 text-red-700 border-red-200';
      return 'bg-gray-100 text-gray-700 border-gray-200';
  };

  const renderMessageContent = (msg: Message, isUser: boolean) => {
      const meta = msg.metadata || {};

      if (msg.message_type === 'image') {
          if (meta.url) {
            return (
                <div className="space-y-1">
                    <a href={meta.url} target="_blank" rel="noopener noreferrer">
                        <img src={meta.url} alt="Shared Image" className="max-w-full rounded-lg max-h-60 object-cover border border-black/10 hover:opacity-95 transition-opacity" />
                    </a>
                </div>
            );
          } else {
             return (
                 <div className="flex items-center gap-2 p-2 rounded bg-gray-50 text-gray-400 text-xs italic border border-gray-100">
                     <AlertCircle size={14}/>
                     <span>Image Unavailable (Upload Failed)</span>
                 </div>
             );
          }
      }
      
      if (msg.message_type === 'sticker') {
          // Standard LINE Sticker URL pattern
          const stickerUrl = meta.stickerId 
            ? `https://stickershop.line-scdn.net/stickershop/v1/sticker/${meta.stickerId}/android/sticker.png`
            : null;
          
          if (stickerUrl) {
              return <img src={stickerUrl} alt="Sticker" className="w-24 h-24 object-contain" />;
          }
          return <span className="italic opacity-70">[Sticker]</span>;
      }

      if (msg.message_type === 'file' || msg.message_type === 'audio' || msg.message_type === 'video') {
          if (meta.url) {
            return (
                <a href={meta.url} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-2 p-2 rounded-lg ${isUser ? 'bg-gray-50 text-blue-600' : 'bg-blue-700 text-white'} hover:underline`}>
                    {msg.message_type === 'video' ? <ImageIcon size={16}/> : <FileText size={16}/>}
                    <span>{meta.fileName || `Download ${msg.message_type}`}</span>
                </a>
            );
          } else {
             return (
                 <div className="flex items-center gap-2 p-2 rounded bg-gray-50 text-gray-400 text-xs italic border border-gray-100">
                     <AlertCircle size={14}/>
                     <span>Media Unavailable</span>
                 </div>
             );
          }
      }

      return <p className="whitespace-pre-wrap text-sm">{msg.content}</p>;
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-white md:flex-row">
      {/* Sidebar */}
      <div className="w-full border-r border-gray-200 bg-gray-50 md:w-80 flex-shrink-0 flex flex-col">
        <div className="flex items-center justify-between border-b bg-white p-4">
          <h2 className="font-bold text-gray-800">Support Inbox</h2>
          <div className="flex gap-2">
            <button onClick={onNavigateKnowledge} className="text-purple-600 hover:text-purple-800" title="Knowledge Base">
                <BookOpen size={20} />
            </button>
            <button onClick={onNavigateSettings} className="text-gray-500 hover:text-blue-600" title="Settings">
                <Settings size={18} />
            </button>
            <button onClick={() => supabase.auth.signOut()} className="text-gray-500 hover:text-red-600" title="Sign Out">
                <LogOut size={18} />
            </button>
          </div>
        </div>
        
        {fetchError ? (
          <div className="p-4 text-sm text-red-600 bg-red-50 m-2 rounded-lg border border-red-200">
            <div className="flex items-center gap-2 mb-1 font-bold"><AlertTriangle size={16}/> Database Error</div>
            <p>Please update database schema in README.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {sessions.map((sess) => (
              <div
                key={sess.id}
                onClick={() => setSelectedSessionId(sess.id)}
                className={`group flex items-start justify-between cursor-pointer border-b p-4 transition-colors hover:bg-gray-100 ${
                  selectedSessionId === sess.id ? 'bg-blue-50' : ''
                } ${sess.is_human_mode ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-transparent'}`}
              >
                <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-gray-900 truncate">
                        {sess.display_name || sess.line_user_id.slice(0, 8)}
                    </span>
                    {sess.is_human_mode && <span className="flex items-center text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full"><AlertCircle size={10} className="mr-1"/> HELP</span>}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                       <span>{new Date(sess.last_message_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                       {sess.sentiment && (
                          <span className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold ${getSentimentColor(sess.sentiment)}`}>
                             {sess.sentiment}
                          </span>
                       )}
                    </div>
                </div>
                <button 
                    onClick={(e) => deleteSession(e, sess.id)} 
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-gray-200 text-red-400 shadow-sm hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all"
                >
                    <Trash size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Chat Area */}
      <div className="flex flex-1 flex-col h-full relative">
        {selectedSessionId ? (
          <>
            {/* Chat Header */}
            <div className="border-b bg-white p-4 shadow-sm z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                    <h3 className="text-lg font-bold text-gray-800">
                        {selectedSession?.display_name || 'Unknown User'}
                    </h3>
                    <div className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${getSentimentColor(selectedSession?.sentiment)}`}>
                        {analyzing ? <Activity size={10} className="animate-pulse"/> : <Activity size={12} />}
                        {analyzing ? "Analyzing..." : (selectedSession?.sentiment || "Unknown")}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => toggleHumanMode(selectedSessionId, !!selectedSession?.is_human_mode)}
                        className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                        selectedSession?.is_human_mode
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-red-100 text-red-700 hover:bg-red-200'
                        }`}
                    >
                        {selectedSession?.is_human_mode ? (
                        <> <Bot size={16} /> Restore AI </>
                        ) : (
                        <> <UserIcon size={16} /> Take Over </>
                        )}
                    </button>
                </div>
              </div>

              <div className="relative rounded-lg bg-gray-50 border border-gray-100 p-3 text-sm text-gray-600 flex items-start gap-3">
                 <div className="mt-0.5 text-blue-500 shrink-0"><Bot size={16} /></div>
                 <div className="flex-1">
                    <p className="font-semibold text-gray-800 text-xs uppercase tracking-wide mb-1">AI Summary</p>
                    <p className="italic leading-relaxed">{selectedSession?.summary || "No summary available yet."}</p>
                 </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto bg-gray-100 p-4 space-y-4">
              {messages.map((msg) => {
                const isUser = msg.sender_type === 'user';
                const isSystem = msg.sender_type === 'ai';
                return (
                  <div key={msg.id} className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-[70%] rounded-2xl px-4 py-3 shadow-sm ${
                        isUser
                          ? 'bg-white text-gray-800 rounded-tl-none'
                          : isSystem
                          ? 'bg-purple-100 text-purple-900 rounded-tr-none border border-purple-200'
                          : 'bg-blue-600 text-white rounded-tr-none'
                      }`}>
                        {isSystem && <div className="text-[10px] text-purple-600 font-bold mb-1 uppercase tracking-wider">Gemini AI</div>}
                        
                        {renderMessageContent(msg, isUser)}

                        <p className={`mt-1 text-[10px] ${isUser ? 'text-gray-400' : 'text-blue-200 opacity-70'}`}>
                          {new Date(msg.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="border-t bg-white p-4">
              <form onSubmit={handleTextSubmit} className="flex gap-2">
                
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    onChange={handleFileUpload} 
                />
                <button 
                    type="button" 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center w-10 h-10 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-blue-600 transition-colors"
                    title="Attach File/Image"
                    disabled={sending}
                >
                    <Paperclip size={20} />
                </button>

                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a reply..."
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  disabled={sending}
                />
                <button
                  type="submit"
                  disabled={sending || !newMessage.trim()}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-gray-400 bg-gray-50">
             <p>Select a chat to begin.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;