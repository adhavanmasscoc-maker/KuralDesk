/**
 * KuralDesk AI — Static Pre-Seeded Kirana Store Database (Option 2)
 * Zero external database: every visitor gets identical initial store data cleanly stored in localStorage.
 * Bump `version` whenever you want all users' browsers to refresh to the latest pre-seeded data.
 */
(function (root) {
  const STATIC_INITIAL_DB = {
    version: "v3.0",
    inventory: {
      ponni_rice: { name: "பொன்னி அரிசி", qty: 50, maxCap: 100, unit: "கிலோ", price: 50, low: 15 },
      toor_dal:   { name: "துவரம் பருப்பு", qty: 12, maxCap: 25, unit: "கிலோ", price: 140, low: 5 },
      sugar:      { name: "சர்க்கரை", qty: 15, maxCap: 30, unit: "கிலோ", price: 42, low: 5 },
      keerai:     { name: "கீரை கட்டு", qty: 19, maxCap: 30, unit: "கட்டு", price: 15, low: 5 },
      oil:        { name: "சமையல் எண்ணெய்", qty: 4, maxCap: 20, unit: "லிட்டர்", price: 135, low: 5 }
    },
    udhaar: {
      "முருகன்": 335,
      "செல்வம்": 280
    },
    transactions: [
      {
        desc: "GPay: 50 கிலோ பொன்னி அரிசி (₹2500)",
        customer: "GPay விற்பனை",
        items: [{ itemName: "பொன்னி அரிசி", qty: 50, unit: "கிலோ", unitPrice: 50, lineTotal: 2500 }],
        amount: 2500,
        paymentMode: "GPAY",
        type: "SALE_GPAY",
        remainingStock: "பொன்னி அரிசி 50 கிலோ",
        time: "06:08 PM"
      },
      {
        desc: "அருள்நிதி ரொக்கம்: 10 கிலோ பொன்னி அரிசி (₹500)",
        customer: "அருள்நிதி",
        items: [{ itemName: "பொன்னி அரிசி", qty: 10, unit: "கிலோ", unitPrice: 50, lineTotal: 500 }],
        amount: 500,
        paymentMode: "CASH",
        type: "SALE_CASH",
        remainingStock: "பொன்னி அரிசி 100 கிலோ",
        time: "06:05 PM"
      },
      {
        desc: "முருகன் கடன்: 5 கிலோ பொன்னி அரிசி, 0.5 கிலோ துவரம் பருப்பு, 1 கட்டு கீரை (₹335)",
        customer: "முருகன்",
        items: [
          { itemName: "பொன்னி அரிசி", qty: 5, unit: "கிலோ", unitPrice: 50, lineTotal: 250 },
          { itemName: "துவரம் பருப்பு", qty: 0.5, unit: "கிலோ", unitPrice: 140, lineTotal: 70 },
          { itemName: "கீரை கட்டு", qty: 1, unit: "கட்டு", unitPrice: 15, lineTotal: 15 }
        ],
        amount: 335,
        paymentMode: "UDHAAR",
        type: "SALE_UDHAAR",
        remainingStock: "துவரம் பருப்பு 12 கிலோ",
        time: "05:24 PM"
      },
      {
        desc: "செல்வம் கடன்: 2 கிலோ துவரம் பருப்பு (₹280)",
        customer: "செல்வம்",
        items: [{ itemName: "துவரம் பருப்பு", qty: 2, unit: "கிலோ", unitPrice: 140, lineTotal: 280 }],
        amount: 280,
        paymentMode: "UDHAAR",
        type: "SALE_UDHAAR",
        remainingStock: "துவரம் பருப்பு 12.5 கிலோ",
        time: "04:50 PM"
      }
    ],
    todaySales: 3615,
    billCount: 4,
    undoStack: []
  };

  function initLocalDB(storageKey = "kuraldesk_db_v2") {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (!saved || saved.version !== STATIC_INITIAL_DB.version) {
        const seeded = structuredClone(STATIC_INITIAL_DB);
        localStorage.setItem(storageKey, JSON.stringify(seeded));
        return seeded;
      }
      return saved;
    } catch {
      return structuredClone(STATIC_INITIAL_DB);
    }
  }

  root.STATIC_INITIAL_DB = STATIC_INITIAL_DB;
  root.initLocalDB = initLocalDB;
})(typeof window !== "undefined" ? window : globalThis);
