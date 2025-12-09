import React from 'react';
import { Message } from '../../types';
import { ZoomIn, BookOpen } from 'lucide-react';

interface MessageBubbleProps {
    message: Message;
    isUser: boolean;
    isSystem: boolean;
    isAdmin: boolean;
    onImageClick: (url: string) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isUser, isSystem, isAdmin, onImageClick }) => {
    const { message_type, metadata, content } = message;

    const renderContent = () => {
        if (message_type === 'image' && metadata?.url) {
            return (
                <div className="space-y-1 group relative">
                    <img
                        src={metadata.url}
                        alt="Sent Image"
                        className="rounded-xl max-w-full max-h-80 object-cover border border-slate-200 shadow-sm cursor-pointer hover:opacity-90 transition-opacity"
                        loading="lazy"
                        onClick={() => onImageClick(metadata.url)}
                    />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
                        <div className="bg-black/50 p-2 rounded-full backdrop-blur-sm">
                            <ZoomIn className="text-white w-6 h-6" />
                        </div>
                    </div>
                </div>
            );
        }

        if (message_type === 'video' && metadata?.url) {
            return (
                <div className="space-y-1">
                    <video
                        src={metadata.url}
                        controls
                        className="rounded-xl max-w-full max-h-80 border border-slate-200 shadow-sm"
                    />
                </div>
            );
        }

        if (message_type === 'audio' && metadata?.url) {
            return (
                <div className="flex items-center gap-2 p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                    <audio src={metadata.url} controls className="h-8 w-64" />
                </div>
            );
        }

        if (message_type === 'file' && metadata?.url) {
            return (
                <a
                    href={metadata.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 bg-white/90 rounded-xl border border-slate-200 hover:bg-white transition-colors group text-left shadow-sm"
                >
                    <div className="p-2 bg-primary-50 text-primary-600 rounded-lg group-hover:bg-primary-100 transition-colors">
                        <BookOpen size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{metadata.fileName || content}</p>
                        <p className="text-xs text-slate-500">{metadata.fileSize ? `${Math.round(metadata.fileSize / 1024)} KB` : 'File'}</p>
                    </div>
                </a>
            );
        }

        if (message_type === 'sticker' && metadata?.url) {
            return (
                <img
                    src={metadata.url}
                    alt="Sticker"
                    className="w-28 h-28 object-contain drop-shadow-sm"
                />
            );
        }

        return <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{content}</p>;
    };

    return (
        <div className={`relative px-4 py-3 md:px-5 md:py-3.5 shadow-sm ${isUser
            ? 'bg-white text-slate-800 rounded-2xl rounded-tl-none border border-slate-100'
            : isSystem
                ? 'bg-gradient-to-br from-ai-500 to-primary-600 text-white rounded-2xl rounded-tr-none'
                : 'bg-blue-600 text-white rounded-2xl rounded-tr-none'
            }`}>
            {renderContent()}
        </div>
    );
};

export default MessageBubble;
