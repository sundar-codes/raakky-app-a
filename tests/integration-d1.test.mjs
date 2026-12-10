// FULL-STACK BACKEND & D1 INTEGRATION TESTS FOR RAAKKY APP A
// Executes real Pages Functions handlers (functions/api/[[route]].ts) against SQLite D1 migrations 0001..0005.

import assert from 'node:assert';
import { onRequest } from '../functions/api/[[route]].ts';
import { createTestD1Database } from './helpers/d1SqliteAdapter.mjs';

console.log('\n====================================================');
console.log('RUNNING RAAKKY APP A D1 & API INTEGRATION SUITE');
console.log('====================================================\n');

const TEST_ENV_BASE = {
  ENVIRONMENT: 'development',
  JWT_SECRET: 'raakky-integration-test-jwt-secret-key-2026',
  ALLOWED_ORIGINS: 'https://raakky-app-a.pages.dev,https://raakky-app-b.pages.dev',
};

async function apiCall(d1, path, options = {}) {
  const {
    method = 'GET',
    body,
    token,
    deviceId,
    operatorLabel,
    origin = 'https://raakky-app-a.pages.dev',
    envOverrides = {},
  } = options;

  const headers = new Headers({
    Origin: origin,
  });
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (deviceId) headers.set('X-Device-Id', deviceId);
  if (operatorLabel) headers.set('X-Operator-Label', operatorLabel);

  const request = new Request(`https://raakky-app-a.pages.dev${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const env = {
    ...TEST_ENV_BASE,
    DB: d1,
    ...envOverrides,
  };

  const response = await onRequest({ request, env });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { rawText: text };
  }

  return { status: response.status, headers: response.headers, data: json };
}

async function seedAppBOrder(sqlite, orderOverrides = {}) {
  const variant = sqlite
    .prepare(
      `SELECT p.id AS product_id, p.name_en, p.name_ta, v.id AS variant_id,
              v.weight_grams, v.weight_label_en, v.weight_label_ta, v.price, v.stock_count
       FROM products p
       JOIN product_variants v ON v.product_id = p.id
       WHERE p.is_available = 1 AND v.is_available = 1
       ORDER BY p.display_order ASC
       LIMIT 1`
    )
    .get();

  assert.ok(variant, 'Seeded canonical broiler curry product/variant must exist');

  const customerId = orderOverrides.customerId || 'cust_appb_1';
  sqlite
    .prepare(
      `INSERT OR IGNORE INTO customers (id, phone, name, email, is_phone_verified)
       VALUES (?, ?, ?, ?, 1)`
    )
    .run(
      customerId,
      orderOverrides.customerPhone || '+919944556677',
      orderOverrides.customerName || 'Karthik Subramanian',
      'karthik@example.com'
    );

  const orderId = orderOverrides.id || `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const orderNumber = orderOverrides.orderNumber || `RK-ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const qty = orderOverrides.quantity || 2;
  const itemTotal = variant.price * qty;
  const orderType = orderOverrides.orderType || 'DELIVERY';
  const deliveryFee = orderType === 'DELIVERY' ? 30 : 0;
  const finalTotal = itemTotal + deliveryFee;

  sqlite
    .prepare(
      `INSERT INTO orders (
        id, order_number, customer_id, customer_name, customer_phone,
        customer_email, firebase_uid, phone_verified, email_verified,
        source, idempotency_key,
        order_type, status, delivery_address_json, item_total, delivery_fee,
        packaging_fee, discount, final_total, payment_method, payment_status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'APP_B', ?, ?, 'PENDING', ?, ?, ?, 0, 0, ?, ?, 'PENDING', ?)`
    )
    .run(
      orderId,
      orderNumber,
      customerId,
      orderOverrides.customerName || 'Karthik Subramanian',
      orderOverrides.customerPhone || '+919944556677',
      'karthik@example.com',
      'fb_uid_karthik',
      1,
      1,
      `idem_${orderId}`,
      orderType,
      orderType === 'DELIVERY'
        ? JSON.stringify({
            recipientName: 'Karthik Subramanian',
            recipientPhone: '+919944556677',
            flatNumber: '42B',
            streetAddress: 'Thiruvalluvar Nagar, Press Colony',
            landmark: 'Near Water Tank',
            pincode: '641019',
          })
        : null,
      itemTotal,
      deliveryFee,
      finalTotal,
      orderType === 'DELIVERY' ? 'CASH_ON_DELIVERY' : 'PAY_AT_STORE',
      'App B live customer order'
    );

  sqlite
    .prepare(
      `INSERT INTO order_items (
        id, order_id, product_id, variant_id, product_name_en, product_name_ta,
        image_url, weight_grams, weight_label_en, weight_label_ta,
        unit_price, quantity, subtotal, cut_type, skin_type, special_instructions
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      `oi_${orderId}_1`,
      orderId,
      variant.product_id,
      variant.variant_id,
      variant.name_en,
      variant.name_ta,
      '/images/products/chicken-curry-pieces.jpg',
      variant.weight_grams,
      variant.weight_label_en,
      variant.weight_label_ta,
      variant.price,
      qty,
      itemTotal,
      'curry_small',
      'skin_off',
      'Clean neatly, small pieces for gravy'
    );

  sqlite
    .prepare(
      `INSERT INTO order_status_logs (id, order_id, status, changed_by, notes)
       VALUES (?, ?, 'PENDING', 'APP_B_CUSTOMER', 'Order placed by customer via App B')`
    )
    .run(`osl_${orderId}_pending`, orderId);

  return { orderId, orderNumber, variant, qty, finalTotal };
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test('Shared shop login supports 4 simultaneous devices without logging existing staff out', async () => {
  const { d1 } = createTestD1Database();

  const devices = [
    { deviceId: 'dev_phone_1', deviceLabel: 'Manager Phone' },
    { deviceId: 'dev_tablet_2', deviceLabel: 'Counter Tablet' },
    { deviceId: 'dev_pack_3', deviceLabel: 'Cutting Counter' },
    { deviceId: 'dev_bill_4', deviceLabel: 'Dispatch Desk' },
  ];

  const logins = [];
  for (const dev of devices) {
    const res = await apiCall(d1, '/api/admin/auth/login', {
      method: 'POST',
      deviceId: dev.deviceId,
      operatorLabel: dev.deviceLabel,
      body: {
        username: 'raakky',
        password: 'raakky2026',
        deviceId: dev.deviceId,
        deviceLabel: dev.deviceLabel,
      },
    });
    assert.strictEqual(res.status, 200, `Device ${dev.deviceId} must login cleanly`);
    assert.ok(res.data.token, 'JWT token must be issued');
    assert.ok(res.data.sessionId, 'Session ID must be returned');
    logins.push(res.data);
  }

  // Verify ALL 4 devices stay authenticated concurrently
  for (const session of logins) {
    const ordersRes = await apiCall(d1, '/api/admin/orders?bucket=active', {
      token: session.token,
      deviceId: session.deviceId,
    });
    assert.strictEqual(ordersRes.status, 200, `Concurrent device ${session.deviceLabel} must stay authenticated`);
  }

  // Verify updating device label updates active session in D1 immediately
  const updateLabelRes = await apiCall(d1, '/api/admin/auth/sessions/current', {
    method: 'PATCH',
    token: logins[0].token,
    body: { deviceLabel: 'Updated Desk Phone' },
  });
  assert.strictEqual(updateLabelRes.status, 200);
  assert.strictEqual(updateLabelRes.data.deviceLabel, 'Updated Desk Phone');

  // Verify sessions endpoint lists all 4 active concurrent sessions with updated label
  const sessionsListRes = await apiCall(d1, '/api/admin/auth/sessions', {
    token: logins[0].token,
    deviceId: logins[0].deviceId,
  });
  assert.strictEqual(sessionsListRes.status, 200);
  assert.strictEqual(sessionsListRes.data.length, 4, 'All 4 device sessions must be listed as active');
  assert.strictEqual(sessionsListRes.data.filter((s) => s.isCurrent).length, 1);
  assert.ok(
    sessionsListRes.data.some((s) => s.isCurrent && s.deviceLabel === 'Updated Desk Phone'),
    'Updated device label must sync to D1 staff_sessions'
  );

  // Revoke only device 4; devices 1..3 remain valid
  const revokeRes = await apiCall(d1, `/api/admin/auth/sessions/${logins[3].sessionId}`, {
    method: 'DELETE',
    token: logins[0].token,
  });
  assert.strictEqual(revokeRes.status, 200);

  const revokedAccess = await apiCall(d1, '/api/admin/orders', {
    token: logins[3].token,
  });
  assert.strictEqual(revokedAccess.status, 401, 'Revoked session must immediately fail verification');

  const stillActive = await apiCall(d1, '/api/admin/orders', {
    token: logins[1].token,
  });
  assert.strictEqual(stillActive.status, 200, 'Other concurrent devices must remain logged in');

  // Change password from Device 1 (upgrade & optionally revoke other sessions)
  const badChange = await apiCall(d1, '/api/admin/auth/change-password', {
    method: 'POST',
    token: logins[0].token,
    body: {
      currentPassword: 'wrong_password',
      newPassword: 'NewRaakkyPass#2027',
    },
  });
  assert.strictEqual(badChange.status, 401, 'Wrong current password must be rejected');

  const goodChange = await apiCall(d1, '/api/admin/auth/change-password', {
    method: 'POST',
    token: logins[0].token,
    body: {
      currentPassword: 'raakky2026',
      newPassword: 'NewRaakkyPass#2027',
      signOutOtherDevices: true,
    },
  });
  assert.strictEqual(goodChange.status, 200);

  // Caller keeps current session while other device sessions are signed out
  const callerStillOk = await apiCall(d1, '/api/admin/auth/me', { token: logins[0].token });
  assert.strictEqual(callerStillOk.status, 200);

  const otherSignedOut = await apiCall(d1, '/api/admin/auth/me', { token: logins[1].token });
  assert.strictEqual(otherSignedOut.status, 401);

  // Old password rejected, new password works
  const oldPassLogin = await apiCall(d1, '/api/admin/auth/login', {
    method: 'POST',
    body: { username: 'raakky', password: 'raakky2026', deviceId: 'dev_new' },
  });
  assert.strictEqual(oldPassLogin.status, 401);

  const newPassLogin = await apiCall(d1, '/api/admin/auth/login', {
    method: 'POST',
    body: {
      username: 'raakky',
      password: 'NewRaakkyPass#2027',
      deviceId: 'dev_new',
      deviceLabel: 'Fresh Phone',
    },
  });
  assert.strictEqual(newPassLogin.status, 200);
});

test('App B order flows cleanly through App A lifecycle, payment, invoice & history', async () => {
  const { d1, sqlite } = createTestD1Database();
  const seeded = await seedAppBOrder(sqlite, { orderType: 'DELIVERY', quantity: 3 });

  const loginRes = await apiCall(d1, '/api/admin/auth/login', {
    method: 'POST',
    body: {
      username: 'raakky',
      password: 'raakky2026',
      deviceId: 'dev_counter_1',
      deviceLabel: 'Front Counter',
    },
  });
  const token = loginRes.data.token;

  // Active bucket receives newly placed App B PENDING order with items
  const activeOrders = await apiCall(d1, '/api/admin/orders?bucket=active', { token });
  assert.strictEqual(activeOrders.status, 200);
  const found = activeOrders.data.find((o) => o.id === seeded.orderId);
  assert.ok(found, 'App B order must appear in App A active bucket');
  assert.strictEqual(found.status, 'PENDING');
  assert.strictEqual(found.items.length, 1);
  assert.strictEqual(found.items[0].cutType, 'curry_small');
  assert.strictEqual(found.items[0].specialInstructions, 'Clean neatly, small pieces for gravy');

  // Accept order -> atomically decrements stock, generates RK-YYYY-XXXXXX invoice, attributes operator label
  const acceptRes = await apiCall(d1, `/api/admin/orders/${seeded.orderId}/accept`, {
    method: 'POST',
    token,
    operatorLabel: 'Mani Desk',
    body: {},
  });
  assert.strictEqual(acceptRes.status, 200);
  assert.strictEqual(acceptRes.data.order.status, 'ACCEPTED');
  assert.match(acceptRes.data.invoice.invoiceNumber, /^RK-\d{4}-\d{6}$/);

  const variantAfterAccept = sqlite
    .prepare('SELECT stock_count FROM product_variants WHERE id = ?')
    .get(seeded.variant.variant_id);
  assert.strictEqual(variantAfterAccept.stock_count, seeded.variant.stock_count - seeded.qty);

  // Duplicate accept must fail cleanly with 409
  const dupAccept = await apiCall(d1, `/api/admin/orders/${seeded.orderId}/accept`, {
    method: 'POST',
    token,
    body: {},
  });
  assert.strictEqual(dupAccept.status, 409);

  // Invalid jump ACCEPTED -> COMPLETED must fail cleanly
  const badJump = await apiCall(d1, `/api/admin/orders/${seeded.orderId}/status`, {
    method: 'POST',
    token,
    body: { newStatus: 'COMPLETED' },
  });
  assert.ok(badJump.status >= 400 && badJump.status < 500, 'Skipping states must be rejected');

  // Valid lifecycle progression: PREPARING -> OUT_FOR_DELIVERY -> COMPLETED
  for (const next of ['PREPARING', 'OUT_FOR_DELIVERY', 'COMPLETED']) {
    const stepRes = await apiCall(d1, `/api/admin/orders/${seeded.orderId}/status`, {
      method: 'POST',
      token,
      operatorLabel: 'Mani Desk',
      body: { newStatus: next },
    });
    assert.strictEqual(stepRes.status, 200, `Transition to ${next} must succeed`);
    assert.strictEqual(stepRes.data.order.status, next);
  }

  // Record payment collection
  const payRes = await apiCall(d1, `/api/admin/orders/${seeded.orderId}/record-payment`, {
    method: 'POST',
    token,
    operatorLabel: 'Mani Desk',
    body: {
      amountCollected: seeded.finalTotal,
      paymentMethod: 'CASH_ON_DELIVERY',
      notes: 'Collected by delivery boy',
    },
  });
  assert.strictEqual(payRes.status, 200);
  assert.strictEqual(payRes.data.order.paymentStatus, 'PAID');

  // Verify history bucket contains completed order and active bucket no longer does
  const historyRes = await apiCall(d1, '/api/admin/orders?bucket=history', { token });
  assert.strictEqual(historyRes.status, 200);
  assert.ok(historyRes.data.some((o) => o.id === seeded.orderId), 'Completed order must appear in history bucket');

  const activeAfterComplete = await apiCall(d1, '/api/admin/orders?bucket=active', { token });
  assert.ok(!activeAfterComplete.data.some((o) => o.id === seeded.orderId), 'Completed order must leave active bucket');

  // Verify status timeline recorded operator label attribution cleanly + invoice retrieval
  const detailRes = await apiCall(d1, `/api/admin/orders/${seeded.orderId}`, { token });
  assert.strictEqual(detailRes.status, 200);
  assert.ok(
    Array.isArray(detailRes.data.statusTimeline) &&
      detailRes.data.statusTimeline.some((l) => String(l.changedBy).includes('Mani Desk')),
    'Operator device/label should appear in order statusTimeline audit trail'
  );
  assert.ok(detailRes.data.invoiceId, 'Order detail must expose linked invoiceId');

  const invRes = await apiCall(d1, `/api/admin/invoices/${detailRes.data.invoiceId}`, { token });
  assert.strictEqual(invRes.status, 200);
  assert.strictEqual(invRes.data.invoiceNumber, acceptRes.data.invoice.invoiceNumber);
  assert.strictEqual(invRes.data.itemsSnapshot.length, 1);
  assert.strictEqual(invRes.data.itemsSnapshot[0].unitPrice, seeded.variant.price);
});

test('Rejecting requires reason; Cancelling accepted order releases stock and voids invoice', async () => {
  const { d1, sqlite } = createTestD1Database();
  const orderToReject = await seedAppBOrder(sqlite, { orderType: 'PICKUP', quantity: 1 });
  const orderToCancel = await seedAppBOrder(sqlite, { orderType: 'PICKUP', quantity: 4 });

  const loginRes = await apiCall(d1, '/api/admin/auth/login', {
    method: 'POST',
    body: { username: 'raakky', password: 'raakky2026', deviceId: 'dev_main' },
  });
  const token = loginRes.data.token;

  // Reject without reason fails 400
  const emptyReject = await apiCall(d1, `/api/admin/orders/${orderToReject.orderId}/reject`, {
    method: 'POST',
    token,
    body: { rejectionReason: '   ' },
  });
  assert.strictEqual(emptyReject.status, 400);

  // Reject with reason succeeds and creates zero invoices
  const rejectRes = await apiCall(d1, `/api/admin/orders/${orderToReject.orderId}/reject`, {
    method: 'POST',
    token,
    body: { rejectionReason: 'Shop closing early due to power maintenance' },
  });
  assert.strictEqual(rejectRes.status, 200);
  assert.strictEqual(rejectRes.data.order.status, 'REJECTED');

  // Accept then cancel orderToCancel -> stock must restore and invoice must void
  const stockBeforeAccept = sqlite
    .prepare('SELECT stock_count FROM product_variants WHERE id = ?')
    .get(orderToCancel.variant.variant_id).stock_count;

  const acceptCancelOrder = await apiCall(d1, `/api/admin/orders/${orderToCancel.orderId}/accept`, {
    method: 'POST',
    token,
    body: {},
  });
  assert.strictEqual(acceptCancelOrder.status, 200);
  const createdInvoiceId = acceptCancelOrder.data.invoice.id;

  const cancelRes = await apiCall(d1, `/api/admin/orders/${orderToCancel.orderId}/status`, {
    method: 'POST',
    token,
    body: { newStatus: 'CANCELLED', note: 'Customer called to cancel before cutting' },
  });
  assert.strictEqual(cancelRes.status, 200);
  assert.strictEqual(cancelRes.data.order.status, 'CANCELLED');

  const stockAfterCancel = sqlite
    .prepare('SELECT stock_count FROM product_variants WHERE id = ?')
    .get(orderToCancel.variant.variant_id).stock_count;
  assert.strictEqual(stockAfterCancel, stockBeforeAccept, 'Cancelling accepted order must restore stock');

  const invoiceRow = sqlite.prepare('SELECT is_void FROM invoices WHERE id = ?').get(createdInvoiceId);
  assert.strictEqual(invoiceRow.is_void, 1, 'Cancelling accepted order must void generated invoice');
});

test('Shop settings updates persist cleanly across requests and production fails closed without DB', async () => {
  const { d1 } = createTestD1Database();
  const loginRes = await apiCall(d1, '/api/admin/auth/login', {
    method: 'POST',
    body: { username: 'raakky', password: 'raakky2026', deviceId: 'dev_settings' },
  });
  const token = loginRes.data.token;

  const pauseRes = await apiCall(d1, '/api/admin/settings/pause', {
    method: 'POST',
    token,
    body: {
      isPaused: true,
      reasonEn: 'Kitchen busy for 15 minutes',
      reasonTa: '15 நிமிடங்களுக்கு கூட்டம் அதிகம்',
    },
  });
  assert.strictEqual(pauseRes.status, 200);
  assert.strictEqual(pauseRes.data.orderAcceptancePaused, true);

  const settingsAfter = await apiCall(d1, '/api/admin/settings', { token });
  assert.strictEqual(settingsAfter.status, 200);
  assert.strictEqual(settingsAfter.data.orderAcceptancePaused, true);
  assert.strictEqual(settingsAfter.data.pauseReasonEn, 'Kitchen busy for 15 minutes');

  // Verify /api/health returns connected status cleanly and fails closed in production without DB
  const healthOk = await apiCall(d1, '/api/health');
  assert.strictEqual(healthOk.status, 200);
  assert.strictEqual(healthOk.data.status, 'ok');
  assert.strictEqual(healthOk.data.database, 'd1_connected');

  const healthNoDb = await apiCall(null, '/api/health', {
    envOverrides: {
      ENVIRONMENT: 'production',
      DB: undefined,
    },
  });
  assert.strictEqual(healthNoDb.status, 503);
  assert.strictEqual(healthNoDb.data.code, 'DB_UNAVAILABLE');

  // Verify production without DB fails closed (503), never falling back to fake data
  const noDbRes = await apiCall(null, '/api/admin/orders', {
    token,
    envOverrides: {
      ENVIRONMENT: 'production',
      DB: undefined,
    },
  });
  assert.strictEqual(noDbRes.status, 503);
  assert.strictEqual(noDbRes.data.code, 'DB_UNAVAILABLE');
});

test('Price management validates prices, blocks unauthorized/staff edits, prevents duplicates, and preserves order snapshots', async () => {
  const { d1, sqlite } = createTestD1Database();
  const seeded = await seedAppBOrder(sqlite);

  const loginRes = await apiCall(d1, '/api/admin/auth/login', {
    method: 'POST',
    body: { username: 'raakky', password: 'raakky2026', deviceId: 'dev_pricing' },
  });
  assert.strictEqual(loginRes.status, 200);
  const ownerToken = loginRes.data.token;

  // 1. Unauthenticated access must fail with 401
  const unauthRes = await apiCall(d1, `/api/admin/products/${seeded.variant.product_id}/variants/${seeded.variant.variant_id}`, {
    method: 'PATCH',
    body: { price: 999 },
  });
  assert.strictEqual(unauthRes.status, 401);

  // 2. Staff role (non-manager/owner) must be forbidden from price edits and product creation
  const { signAdminJwt } = await import('../functions/_lib/authJwt.ts');
  const staffToken = await signAdminJwt(
    { id: 'stf_helper', username: 'helper', fullName: 'Helper', role: 'STAFF' },
    TEST_ENV_BASE
  );
  const staffPriceRes = await apiCall(d1, `/api/admin/products/${seeded.variant.product_id}/variants/${seeded.variant.variant_id}`, {
    method: 'PATCH',
    token: staffToken,
    body: { price: 195 },
  });
  assert.strictEqual(staffPriceRes.status, 403);
  const staffCreateRes = await apiCall(d1, '/api/admin/products', {
    method: 'POST',
    token: staffToken,
    body: {
      nameEn: 'Unauthorized Cut',
      categoryId: 'cat-boneless',
      variants: [{ weightGrams: 500, weightLabelEn: '500g', price: 180 }],
    },
  });
  assert.strictEqual(staffCreateRes.status, 403);

  // 3. Invalid prices rejected with 400
  for (const badPrice of [0, -10, 'abc', 99999]) {
    const badRes = await apiCall(d1, `/api/admin/products/${seeded.variant.product_id}/variants/${seeded.variant.variant_id}`, {
      method: 'PATCH',
      token: ownerToken,
      body: { price: badPrice },
    });
    assert.strictEqual(badRes.status, 400);
    assert.strictEqual(badRes.data.code, 'INVALID_PRICE');
  }

  // 4. Valid price edit updates product variant, updatedAt, and public /api/products without altering prior orders
  const newPrice = seeded.variant.price + 25;
  const patchRes = await apiCall(d1, `/api/admin/products/${seeded.variant.product_id}/variants/${seeded.variant.variant_id}`, {
    method: 'PATCH',
    token: ownerToken,
    body: { price: newPrice },
  });
  assert.strictEqual(patchRes.status, 200);
  const updatedVar = patchRes.data.variants.find((v) => v.id === seeded.variant.variant_id);
  assert.strictEqual(updatedVar.price, newPrice);
  assert.ok(patchRes.data.updatedAt, 'updatedAt timestamp must be returned');

  const pastOrder = await apiCall(d1, `/api/admin/orders/${seeded.orderId}`, { token: ownerToken });
  assert.strictEqual(pastOrder.status, 200);
  assert.strictEqual(pastOrder.data.items[0].unitPrice, seeded.variant.price, 'Historical order item snapshot must stay unchanged');

  // 5. Create new product and reject duplicate product creation
  const createPayload = {
    nameEn: 'Broiler Strip Fillets',
    nameTa: 'பிராய்லர் ஸ்ட்ரிப் ஃபில்லட்',
    categoryId: 'cat-boneless',
    imageUrl: '/images/products/chicken-breast-fillet.jpg',
    supportedCuts: ['boneless_cubes', 'standard_cut'],
    variants: [
      { weightGrams: 250, weightLabelEn: '250g', weightLabelTa: '250 கிராம்', price: 95, stockCount: 20 },
      { weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 185, stockCount: 15 },
    ],
  };
  const createRes = await apiCall(d1, '/api/admin/products', {
    method: 'POST',
    token: ownerToken,
    body: createPayload,
  });
  assert.strictEqual(createRes.status, 201);
  assert.strictEqual(createRes.data.nameEn, 'Broiler Strip Fillets');
  assert.strictEqual(createRes.data.variants.length, 2);

  const dupRes = await apiCall(d1, '/api/admin/products', {
    method: 'POST',
    token: ownerToken,
    body: createPayload,
  });
  assert.strictEqual(dupRes.status, 409);
  assert.strictEqual(dupRes.data.code, 'DUPLICATE_PRODUCT');

  const publicProds = await apiCall(d1, '/api/products');
  assert.strictEqual(publicProds.status, 200);
  const matchedNew = publicProds.data.find((p) => p.id === createRes.data.id);
  assert.ok(matchedNew, 'Newly created product must appear in public /api/products');
  assert.strictEqual(matchedNew.variants[1].price, 185);
});

// ----------------------------------------------------------------
// 6. DYNAMIC UPI PAYMENT VERIFICATION & DELIVERY COMPLETION GUARD
// ----------------------------------------------------------------
test('UPI orders enforce verification_pending -> paid transition, record verifier ID/timestamp, and block unpaid delivery completion', async () => {
  const { d1, sqlite } = createTestD1Database();
  const seeded = await seedAppBOrder(sqlite, {
    orderId: 'ord_upi_test_1',
    orderNumber: 'RK-ORD-2026-0991',
  });

  // Update seeded order to UPI_QR in verification_pending state as submitted by App B
  sqlite
    .prepare(
      `UPDATE orders
       SET payment_method = 'UPI_QR',
           payment_status = 'PENDING',
           payment_verification_status = 'verification_pending',
           payment_reference = 'RK-ORD-2026-0991',
           payment_initiated_at = CURRENT_TIMESTAMP,
           payment_confirmation_requested_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    )
    .run(seeded.orderId);

  const loginRes = await apiCall(d1, '/api/admin/auth/login', {
    method: 'POST',
    deviceId: 'dev_delivery_1',
    operatorLabel: 'Rider Phone',
    body: { username: 'raakky', password: 'raakky2026', deviceId: 'dev_delivery_1', deviceLabel: 'Rider Phone' },
  });
  assert.strictEqual(loginRes.status, 200);
  const token = loginRes.data.token;

  // Accept -> Preparing -> Out for Delivery
  assert.strictEqual(
    (await apiCall(d1, `/api/admin/orders/${seeded.orderId}/accept`, { method: 'POST', token })).status,
    200
  );
  assert.strictEqual(
    (
      await apiCall(d1, `/api/admin/orders/${seeded.orderId}/status`, {
        method: 'POST',
        token,
        body: { newStatus: 'PREPARING' },
      })
    ).status,
    200
  );
  assert.strictEqual(
    (
      await apiCall(d1, `/api/admin/orders/${seeded.orderId}/status`, {
        method: 'POST',
        token,
        body: { newStatus: 'OUT_FOR_DELIVERY' },
      })
    ).status,
    200
  );

  // Unpaid UPI order CANNOT be marked COMPLETED -> 409 UPI_PAYMENT_NOT_VERIFIED
  const blockedComplete = await apiCall(d1, `/api/admin/orders/${seeded.orderId}/status`, {
    method: 'POST',
    token,
    body: { newStatus: 'COMPLETED' },
  });
  assert.strictEqual(blockedComplete.status, 409);
  assert.strictEqual(blockedComplete.data.code, 'UPI_PAYMENT_NOT_VERIFIED');

  // Payment Not Received -> can keep unpaid for retry
  const keepUnpaid = await apiCall(d1, `/api/admin/orders/${seeded.orderId}/verify-payment`, {
    method: 'POST',
    token,
    body: { decision: 'unpaid', notes: 'Waiting for customer bank transfer' },
  });
  assert.strictEqual(keepUnpaid.status, 200);
  assert.strictEqual(keepUnpaid.data.order.paymentVerificationStatus, 'unpaid');
  assert.strictEqual(keepUnpaid.data.order.paymentStatus, 'PENDING');

  // Unauthorized verify call -> 401
  const unauthVerify = await apiCall(d1, `/api/admin/orders/${seeded.orderId}/verify-payment`, {
    method: 'POST',
    body: { decision: 'paid' },
  });
  assert.strictEqual(unauthVerify.status, 401);

  // Delivery confirms incoming UPI credit -> marks paid & records verifier + timestamp
  const paidRes = await apiCall(d1, `/api/admin/orders/${seeded.orderId}/verify-payment`, {
    method: 'POST',
    token,
    operatorLabel: 'Rider Phone',
    body: { decision: 'paid', paymentReference: '411223344556' },
  });
  assert.strictEqual(paidRes.status, 200);
  assert.strictEqual(paidRes.data.order.paymentVerificationStatus, 'paid');
  assert.strictEqual(paidRes.data.order.paymentStatus, 'PAID');
  assert.ok(paidRes.data.order.paymentVerifiedAt);
  assert.ok(String(paidRes.data.order.paymentVerifiedBy).includes('stf_shop_shared'));
  assert.strictEqual(paidRes.data.order.paymentReference, '411223344556');
  assert.strictEqual(paidRes.data.invoice.paymentStatus, 'PAID');

  // Now delivery completion succeeds cleanly
  const completeOk = await apiCall(d1, `/api/admin/orders/${seeded.orderId}/status`, {
    method: 'POST',
    token,
    body: { newStatus: 'COMPLETED' },
  });
  assert.strictEqual(completeOk.status, 200);
  assert.strictEqual(completeOk.data.order.status, 'COMPLETED');
});

let passed = 0;
let failed = 0;

for (const t of tests) {
  try {
    await t.fn();
    console.log(`[PASS] ${t.name}`);
    passed++;
  } catch (err) {
    console.error(`[FAIL] ${t.name}`);
    console.error(`       Error: ${err instanceof Error ? err.stack || err.message : String(err)}`);
    failed++;
  }
}

console.log('\n====================================================');
console.log(`INTEGRATION TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('====================================================');

if (failed > 0) {
  process.exit(1);
}
