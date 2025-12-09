import React, { useState } from 'react';
import { Tag, Plus, X } from 'lucide-react';

interface TagManagerProps {
    tags: string[];
    onAddTag: (tag: string) => Promise<void>;
    onRemoveTag: (tag: string) => Promise<void>;
}

const TagManager: React.FC<TagManagerProps> = ({ tags = [], onAddTag, onRemoveTag }) => {
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || tags.includes(input.trim())) return;

        setLoading(true);
        await onAddTag(input.trim());
        setInput('');
        setLoading(false);
    };

    const handleRemove = async (tag: string) => {
        if (!confirm(`Remove tag "${tag}"?`)) return;
        setLoading(true);
        await onRemoveTag(tag);
        setLoading(false);
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mt-4">
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Tag size={16} className="text-slate-500" />
                    Tags
                </h3>
            </div>

            <div className="flex flex-wrap gap-2 mb-3">
                {tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 group">
                        {tag}
                        <button
                            onClick={() => handleRemove(tag)}
                            disabled={loading}
                            className="text-slate-400 hover:text-red-500 transition-colors"
                        >
                            <X size={12} />
                        </button>
                    </span>
                ))}
                {tags.length === 0 && <span className="text-xs text-slate-400 italic">No tags yet</span>}
            </div>

            <form onSubmit={handleAdd} className="relative">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Add tag (e.g. VIP, Urgent)..."
                    className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-8 py-2 focus:ring-2 focus:ring-primary-100 focus:border-primary-300 transition-all"
                    disabled={loading}
                />
                <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="absolute right-2 top-2 text-slate-400 hover:text-primary-600 transition-colors"
                >
                    <Plus size={16} />
                </button>
            </form>
        </div>
    );
};

export default TagManager;
