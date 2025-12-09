import React from 'react';
import { HardDrive, Activity, Trash2, AlertTriangle, CheckCircle } from 'lucide-react';

interface StorageManagementProps {
    cleaning: boolean;
    cleanupResult: string | null;
    onCleanup: () => void;
}

const StorageManagement: React.FC<StorageManagementProps> = ({ cleaning, cleanupResult, onCleanup }) => {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-8 flex items-center gap-4 border-b border-slate-100 pb-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600 shadow-sm">
                    <HardDrive size={24} />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-800">Storage Management</h2>
                    <p className="text-sm text-slate-500">Manage file storage usage (images, videos).</p>
                </div>
            </div>

            <div className="flex items-center justify-between bg-slate-50 p-5 rounded-xl border border-slate-200">
                <div>
                    <h3 className="text-sm font-bold text-slate-700">Auto-Cleanup</h3>
                    <p className="text-xs text-slate-500 mt-1">
                        Delete files older than 30 days to free up space (Supabase Free Tier Limit: 500MB).
                    </p>
                </div>
                <button
                    onClick={onCleanup}
                    disabled={cleaning}
                    className="flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 hover:border-red-200 hover:shadow-sm transition-all disabled:opacity-50"
                >
                    {cleaning ? <Activity size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    {cleaning ? "Cleaning..." : "Run Cleanup"}
                </button>
            </div>

            {cleanupResult && (
                <div className={`mt-4 p-4 rounded-xl text-sm flex items-center gap-2 font-medium animate-in fade-in ${cleanupResult.includes("Error") ? "bg-red-50 text-red-600 border border-red-100" : "bg-green-50 text-green-700 border border-green-100"}`}>
                    {cleanupResult.includes("Error") ? <AlertTriangle size={18} /> : <CheckCircle size={18} />}
                    {cleanupResult}
                </div>
            )}
        </section>
    );
};

export default StorageManagement;
