require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("./models/Product");

const sampleProducts = [
    {
        name: "Aura Pro Wireless ANC Headphones",
        slug: "aura-pro-wireless-anc-headphones",
        category: "Audio",
        description: "Studio-grade active noise cancellation with 40-hour battery life, ultra-plush memory foam earcups, and spatial audio with dynamic head tracking.",
        base_price: 2999,
        image_url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80",
        rating: 4.9,
        reviews_count: 148,
        variants: [
            {
                sku: "AURA-PRO-BLK",
                color: "Matte Obsidian",
                price: 2999,
                stock_qty: 25,
                image_url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80"
            },
            {
                sku: "AURA-PRO-SLV",
                color: "Platinum Silver",
                price: 3299,
                stock_qty: 15,
                image_url: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80"
            },
            {
                sku: "AURA-PRO-NVY",
                color: "Midnight Navy",
                price: 3199,
                stock_qty: 12,
                image_url: "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&q=80"
            }
        ]
    },
    {
        name: "Apex Series Titanium Smart Watch",
        slug: "apex-series-titanium-smart-watch",
        category: "Wearables",
        description: "Aerospace-grade titanium chassis with vivid Always-On Retina AMOLED display, advanced ECG heart telemetry, dual-frequency GPS, and 100m water resistance.",
        base_price: 4999,
        image_url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80",
        rating: 4.8,
        reviews_count: 96,
        variants: [
            {
                sku: "APEX-TI-BLK",
                color: "Space Black",
                price: 4999,
                stock_qty: 30,
                image_url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80"
            },
            {
                sku: "APEX-TI-SLV",
                color: "Brushed Titanium",
                price: 5299,
                stock_qty: 20,
                image_url: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&q=80"
            },
            {
                sku: "APEX-TI-GLD",
                color: "Rose Gold Edition",
                price: 5499,
                stock_qty: 8,
                image_url: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&q=80"
            }
        ]
    },
    {
        name: "Keyflow Custom Mechanical Keyboard",
        slug: "keyflow-custom-mechanical-keyboard",
        category: "Tech",
        description: "Hot-swappable gasket-mounted mechanical keyboard with south-facing RGB, CNC-milled aluminum top plate, and sound-dampening silicon layers.",
        base_price: 3499,
        image_url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&q=80",
        rating: 4.9,
        reviews_count: 215,
        variants: [
            {
                sku: "KF-MECH-WHT",
                color: "Arctic White (Red Linear)",
                price: 3499,
                stock_qty: 18,
                image_url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&q=80"
            },
            {
                sku: "KF-MECH-BLK",
                color: "Stealth Charcoal (Brown Tactile)",
                price: 3499,
                stock_qty: 24,
                image_url: "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=800&q=80"
            },
            {
                sku: "KF-MECH-BLU",
                color: "Cyber Retro (Blue Clicky)",
                price: 3799,
                stock_qty: 10,
                image_url: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800&q=80"
            }
        ]
    },
    {
        name: "Nomad Minimalist Commuter Backpack",
        slug: "nomad-minimalist-commuter-backpack",
        category: "Accessories",
        description: "Weather-resistant 900D ballistic nylon backpack with dedicated suspended 16-inch laptop compartment, hidden RFID passport pocket, and luggage pass-through.",
        base_price: 1899,
        image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80",
        rating: 4.7,
        reviews_count: 82,
        variants: [
            {
                sku: "NOMAD-BP-CHAR",
                color: "Charcoal Grey",
                price: 1899,
                stock_qty: 45,
                image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80"
            },
            {
                sku: "NOMAD-BP-OLV",
                color: "Forest Olive",
                price: 1999,
                stock_qty: 25,
                image_url: "https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?w=800&q=80"
            },
            {
                sku: "NOMAD-BP-BLK",
                color: "Deep Onyx",
                price: 1899,
                stock_qty: 35,
                image_url: "https://images.unsplash.com/photo-1546938576-6e6a64f317cc?w=800&q=80"
            }
        ]
    },
    {
        name: "Luxe 450GSM Oversized Street Hoodie",
        slug: "luxe-450gsm-oversized-street-hoodie",
        category: "Apparel",
        description: "Custom-milled 100% French Terry cotton hoodie with dropped shoulders, double-layered hood, and garment-dyed vintage aesthetic.",
        base_price: 1499,
        image_url: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&q=80",
        rating: 4.8,
        reviews_count: 173,
        variants: [
            {
                sku: "HD-LUXE-MOK",
                color: "Washed Mocha",
                price: 1499,
                stock_qty: 50,
                image_url: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&q=80"
            },
            {
                sku: "HD-LUXE-SGE",
                color: "Sage Green",
                price: 1499,
                stock_qty: 35,
                image_url: "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?w=800&q=80"
            },
            {
                sku: "HD-LUXE-VNT",
                color: "Vintage Charcoal",
                price: 1599,
                stock_qty: 40,
                image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&q=80"
            }
        ]
    },
    {
        name: "MagDock 3-in-1 Fast Wireless Stand",
        slug: "magdock-3-in-1-fast-wireless-stand",
        category: "Tech",
        description: "Precision-machined aircraft aluminum wireless stand charging your iPhone, Apple Watch, and AirPods concurrently with 15W Qi2 fast charging.",
        base_price: 2199,
        image_url: "https://images.unsplash.com/photo-1622445262464-84b1456045b6?w=800&q=80",
        rating: 4.8,
        reviews_count: 91,
        variants: [
            {
                sku: "MAG-DOCK-SLV",
                color: "Silver Metallic",
                price: 2199,
                stock_qty: 22,
                image_url: "https://images.unsplash.com/photo-1622445262464-84b1456045b6?w=800&q=80"
            },
            {
                sku: "MAG-DOCK-DRK",
                color: "Space Grey",
                price: 2299,
                stock_qty: 18,
                image_url: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&q=80"
            }
        ]
    },
    {
        name: "VoiceCraft Studio Broadcast Microphone",
        slug: "voicecraft-studio-broadcast-microphone",
        category: "Audio",
        description: "24-bit/192kHz dynamic broadcast microphone with cardioid capsule, internal shock mount, integrated pop filter, and zero-latency headphone monitoring.",
        base_price: 3999,
        image_url: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800&q=80",
        rating: 4.9,
        reviews_count: 67,
        variants: [
            {
                sku: "MIC-VC-BLK",
                color: "Broadcast Black",
                price: 3999,
                stock_qty: 16,
                image_url: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800&q=80"
            },
            {
                sku: "MIC-VC-WHT",
                color: "Studio Pearl White",
                price: 4199,
                stock_qty: 12,
                image_url: "https://images.unsplash.com/photo-1583773195254-8c81e3a15dc4?w=800&q=80"
            }
        ]
    },
    {
        name: "Solstice Handcrafted Polarized Sunglasses",
        slug: "solstice-handcrafted-polarized-sunglasses",
        category: "Accessories",
        description: "Italian cellulose acetate frames with Japanese polarized scratch-resistant TAC lenses offering 100% UV400 protection and 5-barrel custom hinges.",
        base_price: 1299,
        image_url: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80",
        rating: 4.7,
        reviews_count: 54,
        variants: [
            {
                sku: "SOL-SG-TOR",
                color: "Havana Tortoise",
                price: 1299,
                stock_qty: 32,
                image_url: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80"
            },
            {
                sku: "SOL-SG-BLK",
                color: "Gloss Obsidian",
                price: 1299,
                stock_qty: 40,
                image_url: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&q=80"
            }
        ]
    }
];

async function seedDatabase() {
    try {
        console.log("Connecting to MongoDB...");
        await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/ecommerce_db");
        console.log("Connected to MongoDB.");

        console.log("Updating products collection...");
        // Upsert each product by slug so existing carts won't break unnecessarily
        for (const item of sampleProducts) {
            await Product.findOneAndUpdate(
                { slug: item.slug },
                { $set: item },
                { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
            );
        }

        const count = await Product.countDocuments();
        console.log(`Seeding complete! Database now has ${count} products.`);
        process.exit(0);

    } catch (error) {
        console.error("Seeding failed:", error);
        process.exit(1);
    }
}

seedDatabase();
