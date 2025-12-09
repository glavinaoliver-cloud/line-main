import React, { useState, useEffect } from 'react';
import { FileText, Sparkles, Save, CheckCircle } from 'lucide-react';

interface CustomerNotesProps {
    initialNotes: string;
    sessionId: string;
    onSave: (notes: string) => Promise<void>;
    onGenerate: () => Promise<string>;
}

const CustomerNotes: React.FC<CustomerNotesProps> = ({ initialNotes, sessionId, onSave, onGenerate }) => {
    const [notes, setNotes] = useState(initialNotes);
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        setNotes(initialNotes || '');
    }, [initialNotes, sessionId]);

    const handleSave = async () => {
        setSaving(true);
        await onSave(notes);
        setSaving(false);
        setIsEditing(false);
        setSuccess(true);
        setTimeout(() => setSuccess(false), 2000);
    };

    const handleGenerate = async () => {
        setGenerating(true);
        try {
            const generated = await onGenerate();
            setNotes(generated);
            setIsEditing(true);
        } catch (e) {
            console.error(e);
        } finally {
            setGenerating(false);
        }
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <FileText size={16} className="text-slate-500" />
                    Customer Notes
                </h3>
                <div className="flex items-center gap-2">
                    {success && <span className="text-xs text-green-600 font-medium flex items-center gap-1"><CheckCircle size={12} /> Saved</span>}
                    <button
                        onClick={handleGenerate}
                        disabled={generating}
                        className="p-1.5 text-ai-600 hover:bg-ai-50 rounded-lg transition-colors"
                        title="Generate with AI"
                    >
                        <Sparkles size={16} className={generating ? "animate-spin" : ""} />
                    </button>
                </div>
            </div>

            <textarea
                value={notes}
                onChange={(e) => {
                    setNotes(e.target.value);
                    setIsEditing(true);
                }}
                placeholder="Add notes about this customer..."
                className="w-full text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 min-h-[300px] focus:ring-2 focus:ring-primary-100 focus:border-primary-300 transition-all resize-none"
            />

            {isEditing && (
                <div className="mt-3 flex justify-end">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center gap-2 px-3 py-1.5 bg-primary-600 text-white text-xs font-bold rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                    >
                        <Save size={14} />
                        {saving ? "Saving..." : "Save Notes"}
                    </button>
                </div>
            )}
        </div>
    );
};

export default CustomerNotes;
