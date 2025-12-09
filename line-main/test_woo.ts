
// Mock function to test logic
async function testGetOrderDetails() {
    const mockOrder = {
        id: 1234,
        status: "completed",
        total: "100.00",
        currency_symbol: "$",
        date_created: "2023-10-27T10:00:00",
        billing: { first_name: "John", last_name: "Doe" },
        line_items: [
            { name: "Product A", quantity: 1 },
            { name: "Product B", quantity: 2 }
        ],
        meta_data: [
            {
                key: "_wc_shipment_tracking_items",
                value: [
                    {
                        tracking_provider: "FedEx",
                        tracking_number: "1234567890",
                        tracking_link: "http://fedex.com/track/1234567890"
                    }
                ]
            }
        ]
    };

    const dateCreated = new Date(mockOrder.date_created).toLocaleDateString();
    const firstName = mockOrder.billing?.first_name || "Customer";
    const status = mockOrder.status.toUpperCase();
    const total = mockOrder.total;
    const currency = mockOrder.currency_symbol || "$";

    let trackingInfo = "No tracking information available yet.";
    const metaData = mockOrder.meta_data || [];
    const trackingMeta = metaData.find((m: any) => m.key === '_wc_shipment_tracking_items');

    if (trackingMeta && trackingMeta.value) {
        let trackingData = trackingMeta.value;
        if (typeof trackingData === 'string') {
            trackingInfo = `Tracking Number: ${trackingData}`;
        } else if (Array.isArray(trackingData)) {
            const tracks = trackingData.map((t: any) => {
                const provider = t.tracking_provider || t.custom_tracking_provider || "Carrier";
                const number = t.tracking_number || "N/A";
                const link = t.tracking_link || "";
                return `${provider}: ${number} ${link ? `(${link})` : ''}`;
            }).join("\n");
            if (tracks) trackingInfo = tracks;
        }
    }

    const items = mockOrder.line_items.map((item: any) => `- ${item.name} x${item.quantity}`).join("\n");

    let msg = `**Order #${mockOrder.id}** (${dateCreated})\n`;
    msg += `Customer: ${firstName}\n`;
    msg += `Status: **${status}**\n`;
    msg += `Total: ${total} ${currency}\n\n`;
    msg += `**Items:**\n${items}\n\n`;
    msg += `**Tracking Info:**\n${trackingInfo}`;

    console.log(msg);
}

testGetOrderDetails();
