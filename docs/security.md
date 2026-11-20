# The Raakky Chicken — Security & Authorization Policy

## 1. Authentication & Role-Based Access Control (RBAC)

APP A is a private enterprise back-office management tool. It enforces three distinct roles:

### Roles:
1. **OWNER / ADMIN**:
   - Superuser privileges.
   - Configure products, base prices, package variants, cutting options.
   - Access financial reports, daily revenue, staff provisioning.
   - Adjust shop settings, delivery zones, order acceptance pauses, and retention policies.
2. **MANAGER**:
   - Manage incoming orders, review customer details, accept/reject orders.
   - Toggle product availability and adjust stock levels.
   - View bills, invoices, and operational reports.
3. **STAFF**:
   - View incoming orders and pending queue.
   - Advance preparation stages (`ACCEPTED` -> `PREPARING` -> `READY_FOR_PICKUP` / `OUT_FOR_DELIVERY`).
   - Confirm physical cash receipt (marking payment `PAID`).
   - Print packing slips and invoices.

## 2. Server-Side Data Integrity & Guards
- **No Trust on Client Input**:
  - Item prices, discounts, delivery fees, and order totals are calculated and verified server-side.
  - Package prices are looked up directly from `product_variants` at the moment of order placement.
- **Sequential Invoicing**:
  - `invoice_number` is generated via atomic sequence transactions (`RK-2026-XXXXXX`). Duplicate invoices for a single order are impossible due to unique database constraints.
- **Audit Trails**:
  - Every status change, cancellation, price adjustment, and payment confirmation logs the timestamp and the acting staff member's ID in `order_status_logs` or `audit_logs`.
- **Protection of Customer PII**:
  - Customer addresses and phone numbers are visible only to logged-in authorized staff.
  - Operational retention policies purge customer delivery addresses after 90 days while preserving required financial accounting records.
