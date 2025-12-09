import React, { useState } from 'react';
import { MessageSquare, Copy, AlertTriangle, Eye, EyeOff } from 'lucide-react';

interface LineIntegrationProps {
    webhookUrl: string;
    accessToken: string;
    channelSecret: string;
    onAccessTokenChange: (val: string) => void;
    onChannelSecretChange: (val: string) => void;
    copyToClipboard: (text: string) => void;
}

const LineIntegration: React.FC<LineIntegrationProps> = ({
    webhookUrl,
    accessToken,
    channelSecret,
    onAccessTokenChange,
    onChannelSecretChange,
    copyToClipboard
}) => {
    const [showSecret, setShowSecret] = useState(false);

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-8 flex items-center gap-4 border-b border-slate-100 pb-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-600 shadow-sm">
                    <MessageSquare size={24} />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-800">LINE Integration</h2>
                    <p className="text-sm text-slate-500">Connect your bot to the LINE Messaging API.</p>
                </div>
            </div>

            <div className="space-y-6">
                {/* Webhook URL Display */}
                <div className="rounded-xl bg-slate-50 p-5 border border-slate-200">
                    <label className="mb-2 block text-xs font-bold text-slate-500 uppercase tracking-wider">Your Webhook URL</label>
                    <div className="flex items-center gap-2">
                        <code className="flex-1 overflow-x-auto rounded-lg bg-white p-3 text-sm font-mono border border-slate-200 text-slate-700 shadow-sm">
                            {webhookUrl}
                        </code>
                        <button
                            onClick={() => copyToClipboard(webhookUrl)}
                            className="rounded-lg p-3 text-slate-500 hover:bg-white hover:text-primary-600 hover:shadow-sm border border-transparent hover:border-slate-200 transition-all"
                            title="Copy URL"
                        >
                            <Copy size={18} />
                        </button>
                    </div>
                    <p className="mt-3 text-xs text-slate-400 flex items-center gap-1">
                        <AlertTriangle size={12} />
                        Paste this into the <strong>Messaging API</strong> settings in the LINE Developers Console.
                    </p>
                </div>

                {/* Access Token Input */}
                <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">Channel Access Token (Long-lived)</label>
                    <textarea
                        value={accessToken}
                        onChange={(e) => onAccessTokenChange(e.target.value)}
                        rows={3}
                        placeholder="ey..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-sm focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary-50 transition-all"
                    />
                </div>

                {/* Secret Input */}
                <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">Channel Secret</label>
                    <div className="relative">
                        <input
                            type={showSecret ? "text" : "password"}
                            value={channelSecret}
                            onChange={(e) => onChannelSecretChange(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 pr-10 font-mono text-sm focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary-50 transition-all"
                        />
                        <button
                            type="button"
                            onClick={() => setShowSecret(!showSecret)}
                            className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                        >
                            {showSecret ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default LineIntegration;
