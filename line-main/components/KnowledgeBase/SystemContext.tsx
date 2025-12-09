import React from 'react';
import { Wrench, Database } from 'lucide-react';

const SYSTEM_TOOLS = [
    {
        name: "escalate",
        description: "Escalates to a human agent. Triggered by anger, explicit requests, or unknown business queries."
    },
    {
        name: "check_stock",
        description: "Checks if a specific item is in stock in the WooCommerce store."
    },
    {
        name: "get_order_details",
        description: "Retrieves status, tracking info, and items for a specific Order ID."
    },
    {
        name: "search_orders",
        description: "Searches for orders by customer name, email, or status."
    }
];

const SystemContext: React.FC = () => {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 space-y-6">
            <div>
                <div className="flex items-center gap-2 mb-3 text-slate-800">
                    <Wrench size={20} className="text-purple-600" />
                    <h3 className="font-bold">Active Tools</h3>
                </div>
                <p className="text-xs text-slate-500 mb-4">The AI is equipped with these capabilities. It decides when to use them based on the conversation.</p>
                <div className="space-y-3">
                    {SYSTEM_TOOLS.map((tool) => (
                        <div key={tool.name} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                            <div className="font-mono text-xs font-bold text-purple-700 mb-1">{tool.name}</div>
                            <div className="text-xs text-slate-600 leading-snug">{tool.description}</div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
                <div className="flex items-center gap-2 mb-3 text-slate-800">
                    <Database size={20} className="text-blue-600" />
                    <h3 className="font-bold">Data Context</h3>
                </div>
                <p className="text-xs text-slate-500 mb-4">When the AI accesses WooCommerce data, it "sees" it in this format. You don't need to teach it this structure.</p>
                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 overflow-x-auto">
                    <pre className="font-mono text-[10px] text-slate-300 leading-relaxed">
                        {`**Order #1234** (10/25/2023)
Customer: John
Status: **PROCESSING**
Total: 150.00 $

**Items:**
- Kefir Starter Kit x1
- Glass Jar x2

**Tracking Info:**
Carrier: DHL 123456789`}
                    </pre>
                </div>
            </div>
        </div>
    );
};

export default SystemContext;
