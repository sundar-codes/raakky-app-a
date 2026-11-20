# The Raakky Chicken — System Architecture (APP A & APP B)

## 1. System Overview
**The Raakky Chicken** digital ecosystem comprises two coordinated frontend applications sharing a unified Cloudflare serverless backend:

1. **APP B (Customer Ordering App)**:
   - Public customer-facing Progressive Web App (PWA) / web application.
   - Allows customers in Press Colony, Periyanaickenpalayam, Veerapandi Pirivu, and Mathampalayam (Coimbatore) to browse the broiler chicken catalogue, choose package sizes (250g, 500g, 1kg, 2kg), select eligible cutting & skin preferences, and place delivery or pickup orders.
   - Payment models supported: Cash on Delivery (COD) and Pay at Store (Pickup). Online payment is prepared for future integration.

2. **APP A (Shop Management & Order Control Application)**:
   - Private operations application for shop owner, managers, and cutting/dispatch staff.
   - Receives incoming customer orders in real time.
   - Provides validation to Accept or Reject orders (with mandatory rejection reasons).
   - Manages order lifecycle stages (Accepted -> Preparing -> Ready for Pickup / Out for Delivery -> Completed).
   - Generates sequential, tamper-proof invoices (`RK-2026-XXXXXX`) atomically upon order acceptance.
   - Tracks cash collections (COD and pickup payments) before marking invoices as Paid.
   - Manages broiler chicken products, package variant prices, availability, cutting options (`allowSkinSelection`), and real-time inventory levels.
   - Aggregates operational reports (daily, weekly, monthly, payment breakdowns) and customer order histories.
   - Governs shop operational settings (open/closed/paused, pause reasons, delivery zones, fees).

```
+-------------------------------------------------------+
|                       CUSTOMERS                       |
|               (APP B: Customer PWA)                   |
+---------------------------+---------------------------+
                            |
                     HTTPS / REST API
                            |
                            v
+-------------------------------------------------------+
|             CLOUDFLARE SERVERLESS BACKEND             |
|                                                       |
|  - Cloudflare Pages Functions / API Worker           |
|  - JWT Authentication & RBAC (Admin, Manager, Staff)  |
|  - Real-time / Short Polling Notification Engine      |
|  - Atomic Order State Transitions & Stock Deductions  |
|  - Sequential Invoice Generator                       |
|  - Scheduled Worker (Operational Data Retention)      |
+---------------------------+---------------------------+
                            |
                 Cloudflare D1 (raakky-db)
                 Cloudflare R2 (Static Assets)
                            |
                            ^
                     HTTPS / REST API
                            |
+---------------------------+---------------------------+
|                   SHOP STAFF & OWNER                  |
|          (APP A: Shop Management & Control)           |
+-------------------------------------------------------+
```

## 2. Core Architectural Principles
1. **Single Source of Truth**: APP A and APP B share the exact same Cloudflare D1 database (`raakky-db`). No redundant or conflicting production databases exist.
2. **Strict Server-Side Validation**:
   - Order totals, package prices, delivery fees, and discounts are calculated and verified server-side.
   - Staff roles, permissions, invoice number sequences, and inventory counts are never trusted from the client.
3. **Immutable Historical Snapshots**:
   - When an order is placed and accepted, item prices, package sizes, and cutting preferences are snapshotted permanently into `order_items` and `invoices`. Future product price changes or package modifications never alter historical orders.
4. **No Post-Submission Order Customization**:
   - Once submitted by a customer, individual order lines cannot be altered by staff. If an item is unavailable or cannot be fulfilled, the staff must reject the order with an explicit reason, allowing the customer to reorder.
5. **Separation of Fulfilment and Payment**:
   - Order acceptance does not equate to payment collection. Payment status (`UNPAID` / `PENDING` vs `PAID`) is independently tracked and confirmed only upon actual cash collection by staff or future verified gateway callbacks.
