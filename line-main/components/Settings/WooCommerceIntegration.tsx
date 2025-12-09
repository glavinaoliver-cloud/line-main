import React, { useState } from 'react';
import { ShoppingBag, Globe, Eye, EyeOff } from 'lucide-react';

interface WooCommerceIntegrationProps {
    wooUrl: string;
    wooKey: string;
    wooSecret: string;
    onWooUrlChange: (val: string) => void;
    onWooKeyChange: (val: string) => void;
    onWooSecretChange: (val: string) => void;
}

const WooCommerceIntegration: React.FC<WooCommerceIntegrationProps> = ({
    wooUrl,
    wooKey,
    wooSecret,
    onWooUrlChange,
    onWooKeyChange,
    onWooSecretChange
}) => {
    const [showWooSecret, setShowWooSecret] = useState(false);

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-8 flex items-center gap-4 border-b border-slate-100 pb-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-600 shadow-sm">
                    <ShoppingBag size={24} />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-800">WooCommerce Integration</h2>
                    <p className="text-sm text-slate-500">Allow AI to check orders and stock status.</p>
                </div>
            </div>

            <div className="space-y-6">

                {/* Shop URL */}
                <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">Shop URL</label>
                    <div className="relative">
                        <input
                            type="url"
                            value={wooUrl}
                            onChange={(e) => onWooUrlChange(e.target.value)}
                            placeholder="https://myshop.com"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 pl-10 focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-purple-50 transition-all"
                        />
                        <Globe className="absolute left-3 top-3.5 text-slate-400" size={18} />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">The homepage of your WordPress/WooCommerce site.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Consumer Key */}
                    <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">Consumer Key (ck_...)</label>
                        <input
                            type="text"
                            value={wooKey}
                            onChange={(e) => onWooKeyChange(e.target.value)}
                            placeholder="ck_1234..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-sm focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-purple-50 transition-all"
                        />
                    </div>

                    {/* Consumer Secret */}
                    <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">Consumer Secret (cs_...)</label>
                        <div className="relative">
                            <input
                                type={showWooSecret ? "text" : "password"}
                                value={wooSecret}
                                onChange={(e) => onWooSecretChange(e.target.value)}
                                placeholder="cs_1234..."
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 pr-10 font-mono text-sm focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-purple-50 transition-all"
                            />
                            <button
                                type="button"
                                onClick={() => setShowWooSecret(!showWooSecret)}
                                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                            >
                                {showWooSecret ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>
                </div>
                <p className="text-xs text-slate-500 bg-purple-50 p-3 rounded-lg border border-purple-100">
                    Generate these in <strong>WooCommerce &gt; Settings &gt; Advanced &gt; REST API</strong>. Give them "Read" permission.
                </p>
            </div>
        </section>
    );
};

export default WooCommerceIntegration;
