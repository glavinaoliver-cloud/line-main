import React, { useRef, useEffect } from 'react';
import { Message, ChatSession } from '../../types';
import { User as UserIcon, Bot, Headphones } from 'lucide-react';
import MessageBubble from './MessageBubble';

interface MessageListProps {
    messages: Message[];
    selectedSession: ChatSession | undefined;
    onImageClick: (url: string) => void;
}

const MessageList: React.FC<MessageListProps> = ({ messages, selectedSession, onImageClick }) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    return (
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 bg-slate-50">
            {messages.map((msg) => {
                const isUser = msg.sender_type === 'user';
                const isSystem = msg.sender_type === 'ai';
                const isAdmin = msg.sender_type === 'admin';
                return (
                    <div key={msg.id} className={`flex w-full ${isUser ? 'justify-start' : 'justify-end'}`}>
                        <div className={`flex max-w-[85%] md:max-w-[75%] gap-2 md:gap-3 ${isUser ? 'flex-row' : 'flex-row-reverse'}`}>
                            {/* Avatar */}
                            <div className={`h-8 w-8 rounded-full flex-shrink-0 flex items-center justify-center text-white text-xs shadow-sm mt-1 overflow-hidden ${isUser
                                ? (selectedSession?.picture_url ? 'bg-transparent' : 'bg-slate-400')
                                : isSystem
                                    ? 'bg-gradient-to-br from-ai-500 to-primary-600'
                                    : isAdmin
                                        ? 'bg-orange-600'
                                        : 'bg-blue-600'
                                }`}>
                                {isUser ? (
                                    selectedSession?.picture_url ? (
                                        <img src={selectedSession.picture_url} alt="User" className="h-full w-full object-cover" />
                                    ) : (
                                        <UserIcon size={14} />
                                    )
                                ) : isAdmin ? (
                                    <Headphones size={14} />
                                ) : (
                                    <Bot size={14} />
                                )}
                            </div>

                            {/* Bubble */}
                            <div className={`flex flex-col ${isUser ? 'items-start' : 'items-end'}`}>
                                <MessageBubble
                                    message={msg}
                                    isUser={isUser}
                                    isSystem={isSystem}
                                    isAdmin={isAdmin}
                                    onImageClick={onImageClick}
                                />
                                <span className="text-[10px] text-slate-400 mt-1 px-1">
                                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        </div>
                    </div>
                );
            })}
            <div ref={messagesEndRef} />
        </div>
    );
};

export default MessageList;
