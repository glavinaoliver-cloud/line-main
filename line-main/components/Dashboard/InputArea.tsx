import React, { useRef } from 'react';
import { Send, Paperclip } from 'lucide-react';

interface InputAreaProps {
    value: string;
    onChange: (value: string) => void;
    onSendMessage: (e: React.FormEvent) => void;
    onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    sending: boolean;
}

const InputArea: React.FC<InputAreaProps> = ({ value, onChange, onSendMessage, onFileUpload, sending }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Auto-resize textarea
    React.useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
        }
    }, [value]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onSendMessage(e as any);
        }
    };

    return (
        <div className="p-3 md:p-4 bg-white border-t border-slate-200">
            <form onSubmit={onSendMessage} className="max-w-4xl mx-auto relative flex items-end gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 focus-within:border-primary-300 focus-within:ring-4 focus-within:ring-primary-50 transition-all">
                <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={onFileUpload}
                />
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={sending}
                    className="p-2 md:p-3 rounded-xl text-slate-400 hover:text-primary-600 hover:bg-primary-50 transition-colors flex-shrink-0 mb-0.5"
                    title="Attach File"
                >
                    <Paperclip size={18} />
                </button>
                <textarea
                    ref={textareaRef}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type your reply..."
                    rows={1}
                    className="flex-1 bg-transparent border-none px-3 py-3 md:px-4 text-slate-800 placeholder-slate-400 focus:ring-0 text-sm max-h-32 overflow-y-auto resize-none min-h-[44px]"
                    disabled={sending}
                />
                <button
                    type="submit"
                    disabled={sending || !value.trim()}
                    className="p-2 md:p-3 rounded-xl bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 disabled:hover:bg-primary-600 transition-colors shadow-sm flex-shrink-0 mb-0.5"
                >
                    <Send size={18} />
                </button>
            </form>
        </div>
    );
};

export default InputArea;
