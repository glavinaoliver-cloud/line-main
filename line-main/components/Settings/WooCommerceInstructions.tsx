import React from 'react';
import { ShoppingBag } from 'lucide-react';

interface WooCommerceInstructionsProps {
    woocommercePrompt: string;
    onWooCommercePromptChange: (val: string) => void;
}

const WooCommerceInstructions: React.FC<WooCommerceInstructionsProps> = ({ woocommercePrompt, onWooCommercePromptChange }) => {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-8 flex items-center gap-4 border-b border-slate-100 pb-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-sm">
                    <ShoppingBag size={24} />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-800">WooCommerce Interpreter Instructions</h2>
                    <p className="text-sm text-slate-500">Teach the AI how to interpret and present order data.</p>
                </div>
            </div>

            <div className="space-y-6">
                <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">Interpreter Prompt</label>
                    <p className="mb-3 text-xs text-slate-500">
                        Specific instructions for the AI when it receives raw WooCommerce data. Use this to explain custom fields, date formats, or how to present shipping info.
                    </p>
                    <textarea
                        value={woocommercePrompt}
                        onChange={(e) => onWooCommercePromptChange(e.target.value)}
                        rows={8}
                        placeholder="e.g. The field 'ywcdd_order_delivery_date' is the delivery date. Please format it as..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-purple-50 transition-all leading-relaxed"
                    />
                </div>
            </div>
        </section>
    );
};

export default WooCommerceInstructions;
