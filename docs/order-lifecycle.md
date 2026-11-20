# The Raakky Chicken — Order Lifecycle & State Machine

## 1. Fulfillment Workflow

Orders originate from **APP B** in `PENDING` state and follow strict, irreversible transition paths:

### Delivery Workflow:
```
[CUSTOMER SUBMITS (APP B)]
           |
           v
       [PENDING]
      /         \
(Accept)       (Reject with reason)
    |             |
    v             v
[ACCEPTED]    [REJECTED] (Terminal)
(Invoice Created,
 Stock Reserved)
    |
    v
[PREPARING]
(Staff cutting & packing)
    |
    v
[OUT_FOR_DELIVERY]
(Dispatched with delivery rider)
    |
(Customer receives & pays COD)
    |
    v
[COMPLETED]
(Inventory deducted finalized,
 Payment marked PAID)
```

### Pickup Workflow:
```
[CUSTOMER SUBMITS (APP B)]
           |
           v
       [PENDING]
      /         \
(Accept)       (Reject with reason)
    |             |
    v             v
[ACCEPTED]    [REJECTED] (Terminal)
(Invoice Created,
 Stock Reserved)
    |
    v
[PREPARING]
    |
    v
[READY_FOR_PICKUP]
(Notification to customer)
    |
(Customer visits counter & pays)
    |
    v
[COMPLETED]
```

## 2. Transition Rules Matrix

| From Status | Allowed Target Statuses | Actor | Prerequisite Actions |
| :--- | :--- | :--- | :--- |
| `PENDING` | `ACCEPTED`, `REJECTED`, `CANCELLED` | Staff / Owner | Check stock, verify address |
| `ACCEPTED` | `PREPARING`, `CANCELLED` | Staff | Generates invoice `RK-2026-XXXXXX` |
| `PREPARING` | `OUT_FOR_DELIVERY` (if Delivery), `READY_FOR_PICKUP` (if Pickup), `CANCELLED` | Staff | Cutting & packaging verified |
| `OUT_FOR_DELIVERY` | `COMPLETED`, `CANCELLED` | Delivery Staff / Counter | Order handed over to customer |
| `READY_FOR_PICKUP` | `COMPLETED`, `CANCELLED` | Counter Staff | Customer picked up at counter |
| `COMPLETED` | (None - Terminal) | - | Financial & stock records immutable |
| `REJECTED` | (None - Terminal) | Staff | Mandatory reason stored |
| `CANCELLED` | (None - Terminal) | Customer / Staff | Stock reservations released |

## 3. Financial Invariants
1. Invoices are generated **only upon ACCEPTANCE**.
2. Rejected orders **never generate invoices** and **never count as sales**.
3. Payment state is independent: an order can be `COMPLETED` while payment is still awaiting physical handover verification, but it is not counted in **Collected Cash** until staff marks it `PAID`.
