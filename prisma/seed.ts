import { PrismaClient, RequestStatus, ReturnReason, Resolution, Prisma } from "@prisma/client";

const prisma = new PrismaClient();

const CUSTOMERS = [
  { name: "Rahul Sharma", email: "rahul.sharma@example.com", phone: "+91 98765 43210" },
  { name: "Priya Patel", email: "priya.patel@example.com", phone: "+91 98765 43211" },
  { name: "Ananya Iyer", email: "ananya.iyer@example.com", phone: "+91 98765 43212" },
  { name: "Rohan Verma", email: "rohan.verma@example.com", phone: "+91 98765 43213" },
  { name: "Sneha Kulkarni", email: "sneha.k@example.com", phone: "+91 98765 43214" },
  { name: "Vikram Malhotra", email: "vikram.m@example.com", phone: "+91 98765 43215" },
  { name: "Aarav Gupta", email: "aarav.gupta@example.com", phone: "+91 98765 43216" },
  { name: "Neha Deshmukh", email: "neha.d@example.com", phone: "+91 98765 43217" },
  { name: "Karan Mehta", email: "karan.mehta@example.com", phone: "+91 98765 43218" },
  { name: "Pooja Reddy", email: "pooja.reddy@example.com", phone: "+91 98765 43219" },
  { name: "Aditya Nair", email: "aditya.nair@example.com", phone: "+91 98765 43220" },
  { name: "Tanvi Joshi", email: "tanvi.joshi@example.com", phone: "+91 98765 43221" },
  { name: "Siddharth Rao", email: "sid.rao@example.com", phone: "+91 98765 43222" },
  { name: "Meera Sen", email: "meera.sen@example.com", phone: "+91 98765 43223" },
  { name: "Arjun Kapoor", email: "arjun.k@example.com", phone: "+91 98765 43224" },
];

const ITEMS = [
  "Nike Air Max 270",
  "Sony WH-1000XM5 Headphones",
  "Levi's Denim Jacket",
  "Keychron K2 Mechanical Keyboard",
  "Patagonia Nano Puff Jacket",
  "Apple Watch Sport Band 45mm",
  "Ray-Ban Wayfarer Classic",
  "Kindle Paperwhite 16GB",
  "Logitech MX Master 3S Mouse",
  "Adidas Ultraboost Light",
  "Bose QuietComfort Earbuds II",
  "Fossil Leather Messenger Bag",
  "Stanley Quencher 40oz Tumbler",
  "Dyson Supersonic Hair Dryer",
  "Lululemon Align High-Rise Pant",
];

interface SeedRequestDef {
  custIdx: number;
  orderId: string;
  itemIdx: number;
  qty: number;
  reason: ReturnReason;
  status: RequestStatus;
  resolution?: Resolution;
  refundAmount?: number;
  description: string;
  notes?: string[];
  daysAgo: number;
}

const SEED_REQUESTS: SeedRequestDef[] = [
  // 10 OPEN Requests
  { custIdx: 0, orderId: "ORD-1001", itemIdx: 0, qty: 1, reason: ReturnReason.DAMAGED, status: RequestStatus.OPEN, description: "Sole peeling off right out of the box.", daysAgo: 1, notes: ["Customer reported issue via mobile app."] },
  { custIdx: 1, orderId: "ORD-1002", itemIdx: 1, qty: 1, reason: ReturnReason.WRONG_ITEM, status: RequestStatus.OPEN, description: "Received black color instead of silver.", daysAgo: 1 },
  { custIdx: 2, orderId: "ORD-1003", itemIdx: 2, qty: 1, reason: ReturnReason.SIZE_ISSUE, status: RequestStatus.OPEN, description: "Medium size is too tight on the shoulders.", daysAgo: 2, notes: ["Awaiting customer size measurement confirmation."] },
  { custIdx: 3, orderId: "ORD-1004", itemIdx: 3, qty: 1, reason: ReturnReason.NOT_AS_DESCRIBED, status: RequestStatus.OPEN, description: "Switches feel tactile, ordered linear red switches.", daysAgo: 2 },
  { custIdx: 4, orderId: "ORD-1005", itemIdx: 4, qty: 1, reason: ReturnReason.CHANGED_MIND, status: RequestStatus.OPEN, description: "Found a better deal locally, unopened.", daysAgo: 3 },
  { custIdx: 5, orderId: "ORD-1006", itemIdx: 5, qty: 2, reason: ReturnReason.WRONG_ITEM, status: RequestStatus.OPEN, description: "Received 41mm band instead of 45mm.", daysAgo: 3 },
  { custIdx: 6, orderId: "ORD-1007", itemIdx: 6, qty: 1, reason: ReturnReason.DAMAGED, status: RequestStatus.OPEN, description: "Frame has visible scratches near hinge.", daysAgo: 4, notes: ["Photos uploaded by customer to cloud ticket."] },
  { custIdx: 7, orderId: "ORD-1008", itemIdx: 7, qty: 1, reason: ReturnReason.NOT_AS_DESCRIBED, status: RequestStatus.OPEN, description: "Screen contrast seems defective, flickering occasionally.", daysAgo: 4 },
  { custIdx: 8, orderId: "ORD-1009", itemIdx: 8, qty: 1, reason: ReturnReason.CHANGED_MIND, status: RequestStatus.OPEN, description: "Not comfortable for my hand size.", daysAgo: 5 },
  { custIdx: 9, orderId: "ORD-1010", itemIdx: 9, qty: 1, reason: ReturnReason.SIZE_ISSUE, status: RequestStatus.OPEN, description: "Need half size larger (US 10 -> 10.5).", daysAgo: 5 },

  // 10 IN_REVIEW Requests
  { custIdx: 10, orderId: "ORD-1011", itemIdx: 10, qty: 1, reason: ReturnReason.DAMAGED, status: RequestStatus.IN_REVIEW, description: "Left earbud has static buzzing sound.", daysAgo: 6, notes: ["Initial triage complete. Passed to hardware testing team.", "Audio diagnostics requested."] },
  { custIdx: 11, orderId: "ORD-1012", itemIdx: 11, qty: 1, reason: ReturnReason.WRONG_ITEM, status: RequestStatus.IN_REVIEW, description: "Received canvas tote instead of leather bag.", daysAgo: 6, notes: ["Warehouse shipping slip requested from dispatch."] },
  { custIdx: 12, orderId: "ORD-1013", itemIdx: 12, qty: 2, reason: ReturnReason.DAMAGED, status: RequestStatus.IN_REVIEW, description: "Lids arrived cracked in transit.", daysAgo: 7, notes: ["Packaging photographs reviewed. Damage occurred in transit."] },
  { custIdx: 13, orderId: "ORD-1014", itemIdx: 13, qty: 1, reason: ReturnReason.NOT_AS_DESCRIBED, status: RequestStatus.IN_REVIEW, description: "Missing styling concentrator nozzle attachment.", daysAgo: 7, notes: ["Checking box contents checklist with supplier."] },
  { custIdx: 14, orderId: "ORD-1015", itemIdx: 14, qty: 1, reason: ReturnReason.SIZE_ISSUE, status: RequestStatus.IN_REVIEW, description: "Waistband rolls down, wrong cut.", daysAgo: 8, notes: ["Customer offered sizing guide link."] },
  { custIdx: 0, orderId: "ORD-1016", itemIdx: 1, qty: 1, reason: ReturnReason.CHANGED_MIND, status: RequestStatus.IN_REVIEW, description: "Decided to keep existing headphones.", daysAgo: 8, notes: ["Verifying return policy window (within 14 days)."] },
  { custIdx: 1, orderId: "ORD-1017", itemIdx: 2, qty: 1, reason: ReturnReason.DAMAGED, status: RequestStatus.IN_REVIEW, description: "Broken zipper slider on main front closure.", daysAgo: 9, notes: ["Sent to vendor warranty desk."] },
  { custIdx: 2, orderId: "ORD-1018", itemIdx: 3, qty: 1, reason: ReturnReason.WRONG_ITEM, status: RequestStatus.IN_REVIEW, description: "Received ISO European layout instead of ANSI US.", daysAgo: 9, notes: ["Confirming stock for ANSI US replacement."] },
  { custIdx: 3, orderId: "ORD-1019", itemIdx: 4, qty: 1, reason: ReturnReason.NOT_AS_DESCRIBED, status: RequestStatus.IN_REVIEW, description: "Color is navy blue, website showed royal blue.", daysAgo: 10, notes: ["Batch color variation confirmed by inventory team."] },
  { custIdx: 4, orderId: "ORD-1020", itemIdx: 5, qty: 1, reason: ReturnReason.SIZE_ISSUE, status: RequestStatus.IN_REVIEW, description: "Band length is too short for wrist circumference.", daysAgo: 10, notes: ["Checking if XL extension strap is available."] },

  // 8 APPROVED Requests
  { custIdx: 5, orderId: "ORD-1021", itemIdx: 0, qty: 1, reason: ReturnReason.DAMAGED, status: RequestStatus.APPROVED, resolution: Resolution.REFUND, refundAmount: 149.99, description: "Air bubble burst during delivery.", daysAgo: 11, notes: ["Damage verified from unboxing video.", "Approved for full refund to original payment method."] },
  { custIdx: 6, orderId: "ORD-1022", itemIdx: 1, qty: 1, reason: ReturnReason.WRONG_ITEM, status: RequestStatus.APPROVED, resolution: Resolution.REPLACEMENT, description: "Sent white instead of midnight black.", daysAgo: 11, notes: ["Replacement order queued with expedited courier."] },
  { custIdx: 7, orderId: "ORD-1023", itemIdx: 2, qty: 1, reason: ReturnReason.SIZE_ISSUE, status: RequestStatus.APPROVED, resolution: Resolution.STORE_CREDIT, description: "Too small, want to purchase different item in store.", daysAgo: 12, notes: ["Customer requested store credit voucher code."] },
  { custIdx: 8, orderId: "ORD-1024", itemIdx: 3, qty: 1, reason: ReturnReason.NOT_AS_DESCRIBED, status: RequestStatus.APPROVED, resolution: Resolution.REFUND, refundAmount: 89.50, description: "Bluetooth connectivity drops constantly.", daysAgo: 12, notes: ["Confirmed hardware defect. Refund approved."] },
  { custIdx: 9, orderId: "ORD-1025", itemIdx: 6, qty: 1, reason: ReturnReason.CHANGED_MIND, status: RequestStatus.APPROVED, resolution: Resolution.STORE_CREDIT, description: "Does not suit face shape.", daysAgo: 13, notes: ["Item unopened with security seal intact. Store credit granted."] },
  { custIdx: 10, orderId: "ORD-1026", itemIdx: 7, qty: 1, reason: ReturnReason.DAMAGED, status: RequestStatus.APPROVED, resolution: Resolution.REPLACEMENT, description: "Dead pixels cluster on center display.", daysAgo: 13, notes: ["Defect inspected. Direct replacement authorized."] },
  { custIdx: 11, orderId: "ORD-1027", itemIdx: 8, qty: 1, reason: ReturnReason.WRONG_ITEM, status: RequestStatus.APPROVED, resolution: Resolution.REFUND, refundAmount: 99.00, description: "Received ergonomic vertical mouse instead.", daysAgo: 14, notes: ["Dispatch mismatch acknowledged. Refund approved."] },
  { custIdx: 12, orderId: "ORD-1028", itemIdx: 9, qty: 1, reason: ReturnReason.SIZE_ISSUE, status: RequestStatus.APPROVED, resolution: Resolution.REPLACEMENT, description: "Size 8 requested, size 7 delivered.", daysAgo: 14, notes: ["Size 8 replacement dispatched."] },

  // 6 REJECTED Requests
  { custIdx: 13, orderId: "ORD-1029", itemIdx: 10, qty: 1, reason: ReturnReason.DAMAGED, status: RequestStatus.REJECTED, description: "Dropped earbud into swimming pool.", daysAgo: 15, notes: ["Inspection revealed severe liquid submersion. Excluded under accidental damage warranty clause.", "Rejection notice sent with warranty policy link."] },
  { custIdx: 14, orderId: "ORD-1030", itemIdx: 11, qty: 1, reason: ReturnReason.CHANGED_MIND, status: RequestStatus.REJECTED, description: "Return requested 75 days post purchase.", daysAgo: 15, notes: ["Exceeds standard 30-day return policy window. Request rejected."] },
  { custIdx: 0, orderId: "ORD-1031", itemIdx: 12, qty: 1, reason: ReturnReason.NOT_AS_DESCRIBED, status: RequestStatus.REJECTED, description: "Custom engraved initials don't match nickname.", daysAgo: 16, notes: ["Engraving matched order proof submitted at checkout. Custom items non-returnable."] },
  { custIdx: 1, orderId: "ORD-1032", itemIdx: 13, qty: 1, reason: ReturnReason.CHANGED_MIND, status: RequestStatus.REJECTED, description: "Packaging heavily torn and hygiene seal broken.", daysAgo: 16, notes: ["Personal care products with broken hygiene seal cannot be returned."] },
  { custIdx: 2, orderId: "ORD-1033", itemIdx: 14, qty: 1, reason: ReturnReason.DAMAGED, status: RequestStatus.REJECTED, description: "Stained with bleach during washing.", daysAgo: 17, notes: ["Customer washing error contrary to care instructions. Rejection confirmed."] },
  { custIdx: 3, orderId: "ORD-1034", itemIdx: 0, qty: 1, reason: ReturnReason.SIZE_ISSUE, status: RequestStatus.REJECTED, description: "Worn outdoors for marathon, tread worn down.", daysAgo: 17, notes: ["Shoes show extensive outdoor wear. Condition not eligible for return."] },

  // 6 COMPLETED Requests
  { custIdx: 4, orderId: "ORD-1035", itemIdx: 1, qty: 1, reason: ReturnReason.DAMAGED, status: RequestStatus.COMPLETED, resolution: Resolution.REFUND, refundAmount: 349.99, description: "Headband cracked during transit.", daysAgo: 18, notes: ["Carrier confirmed delivery damage.", "Refund processed and closed out."] },
  { custIdx: 5, orderId: "ORD-1036", itemIdx: 2, qty: 1, reason: ReturnReason.SIZE_ISSUE, status: RequestStatus.COMPLETED, resolution: Resolution.REPLACEMENT, description: "Size L exchanged for XL.", daysAgo: 19, notes: ["Item returned and inspected.", "Replacement delivered. Request marked Completed."] },
  { custIdx: 6, orderId: "ORD-1037", itemIdx: 3, qty: 1, reason: ReturnReason.WRONG_ITEM, status: RequestStatus.COMPLETED, resolution: Resolution.STORE_CREDIT, description: "Returned for gift card credit.", daysAgo: 20, notes: ["Warehouse checked item.", "Store credit issued. Ticket closed."] },
  { custIdx: 7, orderId: "ORD-1038", itemIdx: 4, qty: 1, reason: ReturnReason.NOT_AS_DESCRIBED, status: RequestStatus.COMPLETED, resolution: Resolution.REFUND, refundAmount: 199.00, description: "Thermal lining missing as per specs.", daysAgo: 21, notes: ["Manufacturer recall confirmed. Refund processed and completed."] },
  { custIdx: 8, orderId: "ORD-1039", itemIdx: 5, qty: 1, reason: ReturnReason.CHANGED_MIND, status: RequestStatus.COMPLETED, resolution: Resolution.STORE_CREDIT, description: "Gift return with receipt.", daysAgo: 22, notes: ["Gift credit processed successfully."] },
  { custIdx: 9, orderId: "ORD-1040", itemIdx: 6, qty: 1, reason: ReturnReason.DAMAGED, status: RequestStatus.COMPLETED, resolution: Resolution.REPLACEMENT, description: "Polarized coating peeling off.", daysAgo: 23, notes: ["Factory replacement sent. Tracking confirmed delivered. Closed."] },
];

async function main() {
  console.log("🌱 Starting ReturnDesk deterministic seed...");

  // Clean existing data
  await prisma.requestEvent.deleteMany({});
  await prisma.requestNote.deleteMany({});
  await prisma.returnRequest.deleteMany({});
  await prisma.customer.deleteMany({});

  console.log("✨ Cleaned existing database tables.");

  // Create Customers
  const customerRecords = [];
  for (const c of CUSTOMERS) {
    const cust = await prisma.customer.create({
      data: c,
    });
    customerRecords.push(cust);
  }
  console.log(`👤 Created ${customerRecords.length} customers.`);

  // Create 40 Return Requests
  console.log(`📦 Seeding ${SEED_REQUESTS.length} return requests...`);
  let seq = 1;
  for (const def of SEED_REQUESTS) {
    const reference = `RET-2026-${String(seq).padStart(4, "0")}`;
    const customer = customerRecords[def.custIdx % customerRecords.length];
    const itemName = ITEMS[def.itemIdx % ITEMS.length];
    const createdDate = new Date(Date.now() - def.daysAgo * 86400 * 1000);

    const reqData: Prisma.ReturnRequestCreateInput = {
      reference,
      customer: { connect: { id: customer.id } },
      orderId: def.orderId,
      itemName,
      quantity: def.qty,
      reason: def.reason,
      status: def.status,
      description: def.description,
      createdAt: createdDate,
      updatedAt: createdDate,
    };

    if (def.status === RequestStatus.APPROVED || def.status === RequestStatus.COMPLETED) {
      reqData.resolution = def.resolution;
      if (def.resolution === Resolution.REFUND && def.refundAmount) {
        reqData.refundAmount = new Prisma.Decimal(def.refundAmount);
      }
    }

    const createdReq = await prisma.returnRequest.create({
      data: reqData,
    });

    // Create Initial Audit Event
    await prisma.requestEvent.create({
      data: {
        requestId: createdReq.id,
        eventType: "REQUEST_CREATED",
        metadata: {
          reference,
          orderId: def.orderId,
          itemName,
          reason: def.reason,
        },
        createdAt: createdDate,
      },
    });

    // If transitioned, add transition event
    if (def.status !== RequestStatus.OPEN) {
      await prisma.requestEvent.create({
        data: {
          requestId: createdReq.id,
          eventType: `STATUS_TRANSITION_${def.status}`,
          metadata: {
            to: def.status,
            resolution: def.resolution ?? null,
            refundAmount: def.refundAmount ?? null,
          },
          createdAt: new Date(createdDate.getTime() + 3600 * 1000),
        },
      });
    }

    // Add Notes if any
    if (def.notes && def.notes.length > 0) {
      for (let i = 0; i < def.notes.length; i++) {
        await prisma.requestNote.create({
          data: {
            requestId: createdReq.id,
            authorName: i % 2 === 0 ? "Support Agent" : "Senior Desk Lead",
            content: def.notes[i],
            createdAt: new Date(createdDate.getTime() + (i + 1) * 7200 * 1000),
          },
        });
      }
    }

    if (seq % 10 === 0 || seq === SEED_REQUESTS.length) {
      console.log(`  ✓ Seeded ${seq}/${SEED_REQUESTS.length} (${reference} - ${def.status})`);
    }

    seq++;
  }

  console.log(`✅ Seeded ${SEED_REQUESTS.length} return requests across all statuses and reasons.`);
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
