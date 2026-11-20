# The Raakky Chicken — Shared API Contract

This document defines the unified API specification connecting **APP B** (Customer Ordering) and **APP A** (Shop Management & Order Control) via Cloudflare serverless handlers (`functions/api/[[route]].ts`).

---

## 1. Authentication & Session Endpoints

### `POST /api/admin/auth/login`
Authenticates shop employees with role-based authorization.
- **Request Body**:
  ```json
  {
    "username": "owner",
    "password": "secure_password"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1Ni...",
    "user": {
      "id": "stf_01",
      "username": "owner",
      "fullName": "Sundar (Owner)",
      "phone": "+919843599030",
      "role": "OWNER"
    }
  }
  ```

### `GET /api/admin/auth/me`
Validates current session token.
- **Headers**: `Authorization: Bearer <token>`
- **Response `200 OK`**: Returns current staff profile and permissions.

---

## 2. Dashboard Endpoints

### `GET /api/admin/dashboard?period=today`
Returns real-time operations summary and financial KPIs.
- **Query Params**: `period` = `today` | `yesterday` | `this_week` | `last_week` | `this_month` | `last_month` | `custom` (with `from` and `to`)
- **Response `200 OK`**:
  ```json
  {
    "counts": {
      "pending": 2,
      "accepted": 4,
      "preparing": 3,
      "readyForPickup": 1,
      "outForDelivery": 2,
      "completed": 18,
      "rejected": 1,
      "cancelled": 0
    },
    "finances": {
      "confirmedOrderValue": 6450.00,
      "collectedAmount": 5850.00,
      "outstandingPayment": 600.00,
      "refundedAmount": 0.00
    },
    "shopStatus": {
      "isOpen": true,
      "isPaused": false,
      "pauseReasonEn": "",
      "pauseReasonTa": ""
    },
    "recentOrders": [ /* list of latest 5 orders */ ],
    "lowStockAlerts": [ /* variants below low-stock threshold */ ]
  }
  ```

---

## 3. Order Management Endpoints

### `GET /api/admin/orders`
Lists online orders with live filtering.
- **Query Params**:
  - `status`: `PENDING` | `ACCEPTED` | `PREPARING` | `READY_FOR_PICKUP` | `OUT_FOR_DELIVERY` | `COMPLETED` | `REJECTED` | `CANCELLED`
  - `search`: Order number or customer phone
  - `date`: `YYYY-MM-DD`
- **Response `200 OK`**: Array of `Order` objects with item snapshots and status timeline.

### `POST /api/admin/orders/:id/accept`
Validates that the order is `PENDING`, verifies product/package availability, transitions status to `ACCEPTED`, automatically allocates the next unique sequential invoice number (`RK-2026-XXXXXX`), reserves inventory, and logs staff action.
- **Headers**: `Authorization: Bearer <token>`
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "order": { /* updated order object */ },
    "invoice": {
      "id": "inv_01",
      "invoiceNumber": "RK-2026-000042",
      "finalTotal": 340.00
    }
  }
  ```

### `POST /api/admin/orders/:id/reject`
Rejects a `PENDING` order with a mandatory reason. No invoice is generated.
- **Request Body**:
  ```json
  {
    "rejectionReason": "Specific cut requested is out of stock today"
  }
  ```
- **Response `200 OK`**: Returns updated order with rejection details.

### `POST /api/admin/orders/:id/status`
Advances order through valid fulfillment transitions:
- `DELIVERY`: `ACCEPTED` -> `PREPARING` -> `OUT_FOR_DELIVERY` -> `COMPLETED`
- `PICKUP`: `ACCEPTED` -> `PREPARING` -> `READY_FOR_PICKUP` -> `COMPLETED`
- **Request Body**:
  ```json
  {
    "newStatus": "PREPARING",
    "note": "Cutting initiated on prep counter 1"
  }
  ```

---

## 4. Invoice & Billing Endpoints

### `GET /api/admin/invoices`
Lists generated invoices with search and filters.
- **Query Params**: `search`, `paymentStatus`, `date`
- **Response `200 OK`**: Array of invoices with linked order and items snapshot.

### `GET /api/admin/invoices/:id`
Retrieves single invoice for viewing, printing, and PDF generation.

---

## 5. Payment Management Endpoints

### `POST /api/admin/orders/:id/record-payment`
Staff confirms manual collection of cash for Cash on Delivery or Pay at Store.
- **Request Body**:
  ```json
  {
    "amountCollected": 340.00,
    "paymentMethod": "CASH_ON_DELIVERY",
    "notes": "Collected cash by delivery staff Murugan"
  }
  ```
- **Response `200 OK`**: Marks order and invoice payment status as `PAID`, logs payment record.

---

## 6. Products & Catalog Endpoints

### `GET /api/admin/products`
Retrieves all broiler chicken products and variants including stock levels and cutting settings.

### `POST /api/admin/products`
Creates a new broiler chicken product (Owner only).

### `PUT /api/admin/products/:id`
Updates product names (English & Tamil), descriptions, category, cutting options, and `allowSkinSelection`.

### `PUT /api/admin/products/:id/variants/:variantId`
Updates package variant price and stock count. Applies to future orders only.

---

## 7. Reports & Analytics Endpoints

### `GET /api/admin/reports`
Aggregates completed online orders for selected timeframe.
- **Response `200 OK`**:
  - Net sales (genuine completed orders only)
  - Collected cash vs outstanding
  - Top products by quantity (kg/grams)
  - Fulfilment split (Delivery vs Pickup)
  - CSV export link/content
