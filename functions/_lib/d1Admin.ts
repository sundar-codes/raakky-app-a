import {
  hashPasswordPbkdf2,
  verifyPasswordAgainstRecord,
  type VerifiedStaffClaims,
} from './authJwt.ts';

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: { changes: number; last_row_id?: number } }>;
  all<T = Record<string, unknown>>(): Promise<{ success: boolean; results: T[] }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<{ success: boolean; results?: T[] }[]>;
}

export class AdminApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.code = code;
  }
}

export function mapStaffRow(row: Record<string, any>) {
  return {
    id: String(row.id),
    username: String(row.username),
    phone: String(row.phone),
    fullName: String(row.full_name),
    role: String(row.role) as 'OWNER' | 'MANAGER' | 'STAFF',
    isActive: Boolean(row.is_active),
    lastLogin: row.last_login ? String(row.last_login) : undefined,
    createdAt: String(row.created_at),
  };
}

export function mapSettingsRow(row: Record<string, any>) {
  return {
    id: Number(row.id ?? 1),
    isOpen: Boolean(row.is_open),
    orderAcceptancePaused: Boolean(row.order_acceptance_paused),
    pauseReasonEn: String(row.pause_reason_en || ''),
    pauseReasonTa: String(row.pause_reason_ta || ''),
    minOrderAmount: Number(row.min_order_amount ?? 120),
    deliveryFee: Number(row.delivery_fee ?? 30),
    freeDeliveryThreshold: Number(row.free_delivery_threshold ?? 499),
    storePhone: String(row.store_phone || '+919843599030'),
    storeAddressEn: String(row.store_address_en || ''),
    storeAddressTa: String(row.store_address_ta || ''),
    storeMapUrl: String(row.store_map_url || ''),
    deliveryRadiusKm: Number(row.delivery_radius_km ?? 8),
    estimatedDeliveryMins: Number(row.estimated_delivery_mins ?? 35),
    estimatedPickupMins: Number(row.estimated_pickup_mins ?? 15),
    bannerMessageEn: String(row.banner_message_en || ''),
    bannerMessageTa: String(row.banner_message_ta || ''),
    retentionDaysOrders: Number(row.retention_days_orders ?? 90),
    retentionDaysNotifications: Number(row.retention_days_notifications ?? 30),
    retentionDaysSessions: Number(row.retention_days_sessions ?? 7),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export function sanitizeDeviceLabel(raw?: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const clean = raw.replace(/[^a-zA-Z0-9 ._\-()/]/g, '').trim().slice(0, 40);
  return clean.length > 0 ? clean : undefined;
}

export function getActorDisplayName(staff: VerifiedStaffClaims): string {
  const label = sanitizeDeviceLabel(staff.deviceLabel);
  return label ? `${staff.fullName} (${label})` : staff.fullName;
}

export function isUpiPaymentMethod(method: unknown): boolean {
  const m = typeof method === 'string' ? method.trim().toUpperCase() : '';
  return (
    m === 'UPI_QR' ||
    m === 'UPI_ID' ||
    m === 'UPI_GPAY' ||
    m === 'UPI_PHONEPE' ||
    m === 'UPI_PAYTM' ||
    m === 'UPI' ||
    m === 'UPI_PAYMENT'
  );
}

export function resolvePaymentVerificationStatus(row: Record<string, any>): 'unpaid' | 'verification_pending' | 'paid' | 'failed' {
  const raw = row.payment_verification_status ? String(row.payment_verification_status) : '';
  if (raw === 'unpaid' || raw === 'verification_pending' || raw === 'paid' || raw === 'failed') {
    return raw;
  }
  const ps = String(row.payment_status || '').toUpperCase();
  if (ps === 'PAID') return 'paid';
  if (ps === 'FAILED') return 'failed';
  return 'unpaid';
}

const verifiedUpiSchemaDbs = new WeakSet<object>();

export async function ensureUpiSchemaReady(db: D1Database): Promise<void> {
  if (!db || typeof db !== 'object' || verifiedUpiSchemaDbs.has(db)) {
    return;
  }

  try {
    const info = await db.prepare('PRAGMA table_info(orders)').all<{ name: string }>();
    const existingCols = new Set((info.results || []).map((col) => String(col.name)));

    const additiveColumns: Array<[string, string]> = [
      ['payment_reference', 'TEXT'],
      ['payment_initiated_at', 'DATETIME'],
      ['payment_confirmation_requested_at', 'DATETIME'],
      ['payment_verified_at', 'DATETIME'],
      ['payment_verified_by', 'TEXT'],
      [
        'payment_verification_status',
        "TEXT CHECK(payment_verification_status IN ('unpaid', 'verification_pending', 'paid', 'failed')) DEFAULT 'unpaid'",
      ],
    ];

    for (const [colName, colDef] of additiveColumns) {
      if (!existingCols.has(colName)) {
        try {
          await db.prepare(`ALTER TABLE orders ADD COLUMN ${colName} ${colDef}`).run();
        } catch (alterErr: any) {
          if (!/duplicate column/i.test(String(alterErr?.message || ''))) {
            throw alterErr;
          }
        }
      }
    }

    verifiedUpiSchemaDbs.add(db);
  } catch {
    // Allow explicit migration or normal SQL handling
  }
}

async function hasStaffSessionsTableD1(db: D1Database): Promise<boolean> {
  try {
    const row = await db
      .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'staff_sessions' LIMIT 1")
      .first<{ ok: number }>();
    return Boolean(row?.ok);
  } catch {
    return false;
  }
}

export async function verifyStaffCredentialsD1(
  db: D1Database,
  username: string,
  password: string
) {
  const cleanIdentifier = String(username || '').trim();
  const row = await db
    .prepare('SELECT * FROM staff_users WHERE LOWER(username) = LOWER(?) OR phone = ? LIMIT 1')
    .bind(cleanIdentifier, cleanIdentifier)
    .first<Record<string, any>>();

  if (!row || !row.is_active) {
    throw new AdminApiError('Invalid username or password', 401, 'INVALID_CREDENTIALS');
  }

  const storedHash = String(row.password_hash || '');
  const salt = row.salt ? String(row.salt) : '';
  const { valid, needsUpgrade } = await verifyPasswordAgainstRecord(password, storedHash, salt);

  if (!valid) {
    throw new AdminApiError('Invalid username or password', 401, 'INVALID_CREDENTIALS');
  }

  if (needsUpgrade) {
    const upgraded = await hashPasswordPbkdf2(password);
    await db
      .prepare(
        'UPDATE staff_users SET password_hash = ?, salt = ?, last_login = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
      )
      .bind(upgraded.hash, upgraded.salt, row.id)
      .run();
  } else {
    await db
      .prepare('UPDATE staff_users SET last_login = CURRENT_TIMESTAMP WHERE id = ?')
      .bind(row.id)
      .run();
  }

  return mapStaffRow(row);
}

export async function createStaffSessionD1(
  db: D1Database,
  params: {
    staffId: string;
    deviceId: string;
    deviceLabel?: string;
    userAgent?: string | null;
    ttlSeconds?: number;
  }
): Promise<string | undefined> {
  const enabled = await hasStaffSessionsTableD1(db);
  if (!enabled) return undefined;

  const sessionId = `sess_${crypto.randomUUID()}`;
  const ttl = params.ttlSeconds ?? 7 * 24 * 60 * 60;
  const expiresAt = new Date(Date.now() + ttl * 1000).toISOString();
  const label = sanitizeDeviceLabel(params.deviceLabel) || 'Shop Device';
  const ua = typeof params.userAgent === 'string' ? params.userAgent.slice(0, 180) : null;

  // Prune only genuinely expired sessions cleanly without affecting active devices
  await db
    .prepare("DELETE FROM staff_sessions WHERE staff_id = ? AND expires_at < datetime('now')")
    .bind(params.staffId)
    .run()
    .catch(() => {});

  await db
    .prepare(
      `INSERT INTO staff_sessions (id, staff_id, device_id, device_label, user_agent, is_active, last_seen_at, expires_at)
       VALUES (?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP, ?)`
    )
    .bind(sessionId, params.staffId, params.deviceId.slice(0, 80), label, ua, expiresAt)
    .run();

  return sessionId;
}

export async function verifyAndTouchSessionD1(
  db: D1Database,
  claims: VerifiedStaffClaims,
  overrideLabel?: string
): Promise<void> {
  if (!claims.sid) return;
  const enabled = await hasStaffSessionsTableD1(db);
  if (!enabled) return;

  const row = await db
    .prepare('SELECT id, is_active, expires_at, device_label FROM staff_sessions WHERE id = ? LIMIT 1')
    .bind(claims.sid)
    .first<Record<string, any>>();

  if (!row || !row.is_active) {
    throw new AdminApiError('This device session was signed out. Please log in again.', 401, 'SESSION_REVOKED');
  }

  if (row.expires_at && new Date(String(row.expires_at)).getTime() <= Date.now()) {
    throw new AdminApiError('Session expired. Please sign in again.', 401, 'SESSION_EXPIRED');
  }

  const nextLabel = sanitizeDeviceLabel(overrideLabel);
  if (nextLabel && nextLabel !== row.device_label) {
    await db
      .prepare('UPDATE staff_sessions SET device_label = ?, last_seen_at = CURRENT_TIMESTAMP WHERE id = ?')
      .bind(nextLabel, claims.sid)
      .run()
      .catch(() => {});
  } else {
    await db
      .prepare('UPDATE staff_sessions SET last_seen_at = CURRENT_TIMESTAMP WHERE id = ?')
      .bind(claims.sid)
      .run()
      .catch(() => {});
  }
}

export async function listStaffSessionsD1(db: D1Database, claims: VerifiedStaffClaims) {
  const enabled = await hasStaffSessionsTableD1(db);
  if (!enabled) return [];

  const res = await db
    .prepare(
      `SELECT id, device_id, device_label, user_agent, last_seen_at, created_at, expires_at
       FROM staff_sessions
       WHERE staff_id = ? AND is_active = 1 AND expires_at > datetime('now')
       ORDER BY last_seen_at DESC LIMIT 20`
    )
    .bind(claims.sub)
    .all<Record<string, any>>();

  return res.results.map((r) => ({
    id: String(r.id),
    deviceId: String(r.device_id),
    deviceLabel: String(r.device_label || 'Shop Device'),
    userAgent: r.user_agent ? String(r.user_agent) : undefined,
    isCurrent: claims.sid ? String(r.id) === claims.sid : false,
    lastSeenAt: String(r.last_seen_at),
    createdAt: String(r.created_at),
    expiresAt: String(r.expires_at),
  }));
}

export async function revokeStaffSessionD1(
  db: D1Database,
  staffId: string,
  sessionId: string
): Promise<void> {
  const enabled = await hasStaffSessionsTableD1(db);
  if (!enabled) return;

  await db
    .prepare('UPDATE staff_sessions SET is_active = 0 WHERE id = ? AND staff_id = ?')
    .bind(sessionId, staffId)
    .run();
}

export async function changeStaffPasswordD1(
  db: D1Database,
  staff: VerifiedStaffClaims,
  currentPassword: string,
  newPassword: string,
  signOutOtherDevices = false
) {
  if (!currentPassword || !newPassword) {
    throw new AdminApiError('Current password and new password are required', 400, 'MISSING_PASSWORDS');
  }
  if (newPassword.length < 8) {
    throw new AdminApiError('New password must be at least 8 characters long', 400, 'WEAK_PASSWORD');
  }

  const row = await db
    .prepare('SELECT * FROM staff_users WHERE id = ? AND is_active = 1 LIMIT 1')
    .bind(staff.sub)
    .first<Record<string, any>>();

  if (!row) {
    throw new AdminApiError('Account not found', 404, 'STAFF_NOT_FOUND');
  }

  const { valid } = await verifyPasswordAgainstRecord(
    currentPassword,
    String(row.password_hash || ''),
    row.salt ? String(row.salt) : ''
  );

  if (!valid) {
    throw new AdminApiError('Current password is incorrect', 401, 'INVALID_CURRENT_PASSWORD');
  }

  const nextCreds = await hashPasswordPbkdf2(newPassword);
  await db
    .prepare(
      'UPDATE staff_users SET password_hash = ?, salt = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    )
    .bind(nextCreds.hash, nextCreds.salt, row.id)
    .run();

  if (signOutOtherDevices && staff.sid && (await hasStaffSessionsTableD1(db))) {
    await db
      .prepare('UPDATE staff_sessions SET is_active = 0 WHERE staff_id = ? AND id != ?')
      .bind(row.id, staff.sid)
      .run();
  }

  await logAuditD1(db, staff, 'CHANGE_SHARED_PASSWORD', 'staff_users', row.id, {
    signOutOtherDevices: Boolean(signOutOtherDevices),
  });

  return { success: true };
}

export async function getStaffByIdD1(db: D1Database, staffId: string) {
  const row = await db
    .prepare('SELECT * FROM staff_users WHERE id = ? AND is_active = 1 LIMIT 1')
    .bind(staffId)
    .first<Record<string, any>>();
  if (!row) {
    throw new AdminApiError('Staff account inactive or not found', 401, 'STAFF_NOT_FOUND');
  }
  return mapStaffRow(row);
}

export async function getSettingsD1(db: D1Database) {
  const row = await db
    .prepare('SELECT * FROM shop_settings WHERE id = 1 LIMIT 1')
    .first<Record<string, any>>();
  if (!row) {
    throw new AdminApiError('Shop settings not initialized in database', 500, 'SETTINGS_MISSING');
  }
  return mapSettingsRow(row);
}

export async function updateSettingsD1(db: D1Database, body: Record<string, any>, staff: VerifiedStaffClaims) {
  const current = await getSettingsD1(db);
  const next = {
    isOpen: body.isOpen !== undefined ? Boolean(body.isOpen) : current.isOpen,
    orderAcceptancePaused:
      body.orderAcceptancePaused !== undefined
        ? Boolean(body.orderAcceptancePaused)
        : current.orderAcceptancePaused,
    pauseReasonEn:
      typeof body.pauseReasonEn === 'string' ? body.pauseReasonEn : current.pauseReasonEn,
    pauseReasonTa:
      typeof body.pauseReasonTa === 'string' ? body.pauseReasonTa : current.pauseReasonTa,
    minOrderAmount:
      body.minOrderAmount !== undefined ? Number(body.minOrderAmount) : current.minOrderAmount,
    deliveryFee: body.deliveryFee !== undefined ? Number(body.deliveryFee) : current.deliveryFee,
    freeDeliveryThreshold:
      body.freeDeliveryThreshold !== undefined
        ? Number(body.freeDeliveryThreshold)
        : current.freeDeliveryThreshold,
    storePhone: typeof body.storePhone === 'string' ? body.storePhone : current.storePhone,
    storeAddressEn:
      typeof body.storeAddressEn === 'string' ? body.storeAddressEn : current.storeAddressEn,
    storeAddressTa:
      typeof body.storeAddressTa === 'string' ? body.storeAddressTa : current.storeAddressTa,
    storeMapUrl: typeof body.storeMapUrl === 'string' ? body.storeMapUrl : current.storeMapUrl,
    deliveryRadiusKm:
      body.deliveryRadiusKm !== undefined ? Number(body.deliveryRadiusKm) : current.deliveryRadiusKm,
    estimatedDeliveryMins:
      body.estimatedDeliveryMins !== undefined
        ? Number(body.estimatedDeliveryMins)
        : current.estimatedDeliveryMins,
    estimatedPickupMins:
      body.estimatedPickupMins !== undefined
        ? Number(body.estimatedPickupMins)
        : current.estimatedPickupMins,
    bannerMessageEn:
      typeof body.bannerMessageEn === 'string' ? body.bannerMessageEn : current.bannerMessageEn,
    bannerMessageTa:
      typeof body.bannerMessageTa === 'string' ? body.bannerMessageTa : current.bannerMessageTa,
    retentionDaysOrders:
      body.retentionDaysOrders !== undefined
        ? Number(body.retentionDaysOrders)
        : current.retentionDaysOrders,
    retentionDaysNotifications:
      body.retentionDaysNotifications !== undefined
        ? Number(body.retentionDaysNotifications)
        : current.retentionDaysNotifications,
    retentionDaysSessions:
      body.retentionDaysSessions !== undefined
        ? Number(body.retentionDaysSessions)
        : current.retentionDaysSessions,
  };

  await db
    .prepare(
      `UPDATE shop_settings SET
        is_open = ?,
        order_acceptance_paused = ?,
        pause_reason_en = ?,
        pause_reason_ta = ?,
        min_order_amount = ?,
        delivery_fee = ?,
        free_delivery_threshold = ?,
        store_phone = ?,
        store_address_en = ?,
        store_address_ta = ?,
        store_map_url = ?,
        delivery_radius_km = ?,
        estimated_delivery_mins = ?,
        estimated_pickup_mins = ?,
        banner_message_en = ?,
        banner_message_ta = ?,
        retention_days_orders = ?,
        retention_days_notifications = ?,
        retention_days_sessions = ?,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = 1`
    )
    .bind(
      next.isOpen ? 1 : 0,
      next.orderAcceptancePaused ? 1 : 0,
      next.pauseReasonEn,
      next.pauseReasonTa,
      next.minOrderAmount,
      next.deliveryFee,
      next.freeDeliveryThreshold,
      next.storePhone,
      next.storeAddressEn,
      next.storeAddressTa,
      next.storeMapUrl,
      next.deliveryRadiusKm,
      next.estimatedDeliveryMins,
      next.estimatedPickupMins,
      next.bannerMessageEn,
      next.bannerMessageTa,
      next.retentionDaysOrders,
      next.retentionDaysNotifications,
      next.retentionDaysSessions
    )
    .run();

  await logAuditD1(db, staff, 'UPDATE_SETTINGS', 'shop_settings', '1', body);
  return getSettingsD1(db);
}

export async function logAuditD1(
  db: D1Database,
  staff: VerifiedStaffClaims,
  actionType: string,
  targetResource: string,
  targetId: string,
  details: unknown
) {
  await db
    .prepare(
      `INSERT INTO audit_logs (
        id, actor_id, actor_name, actor_role, action_type, target_resource, target_id, details_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      `aud_${crypto.randomUUID()}`,
      staff.sub,
      getActorDisplayName(staff),
      staff.role,
      actionType,
      targetResource,
      targetId,
      JSON.stringify(details ?? {})
    )
    .run();
}

function mapAdminOrderRows(
  orderRows: Record<string, any>[],
  itemsByOrder: Map<string, any[]>,
  logsByOrder: Map<string, any[]>,
  invoiceByOrder: Map<string, Record<string, any>>
) {
  return orderRows.map((row) => {
    let deliveryAddress: any;
    if (row.delivery_address_json) {
      try {
        deliveryAddress = JSON.parse(String(row.delivery_address_json));
      } catch {
        deliveryAddress = undefined;
      }
    }

    const itemRows = itemsByOrder.get(String(row.id)) || [];
    const logRows = logsByOrder.get(String(row.id)) || [];
    const invRow = invoiceByOrder.get(String(row.id));

    return {
      id: String(row.id),
      orderNumber: String(row.order_number),
      invoiceNumber: invRow ? String(invRow.invoice_number) : undefined,
      invoiceId: invRow ? String(invRow.id) : undefined,
      customerId: String(row.customer_id),
      firebaseUid: row.firebase_uid ? String(row.firebase_uid) : undefined,
      customerName: String(row.customer_name),
      customerPhone: String(row.customer_phone),
      customerEmail: row.customer_email ? String(row.customer_email) : undefined,
      emailVerified: Boolean(row.email_verified),
      phoneVerified: Boolean(row.phone_verified),
      source: row.source ? String(row.source) : 'ONLINE',
      orderType: String(row.order_type) as 'DELIVERY' | 'PICKUP',
      status: String(row.status),
      rejectionReason: row.rejection_reason ? String(row.rejection_reason) : undefined,
      cancellationReason: row.cancellation_reason ? String(row.cancellation_reason) : undefined,
      deliveryAddress,
      items: itemRows.map((it) => ({
        id: String(it.id),
        productId: String(it.product_id),
        variantId: String(it.variant_id),
        productNameEn: String(it.product_name_en),
        productNameTa: String(it.product_name_ta),
        imageUrl: it.image_url ? String(it.image_url) : undefined,
        weightGrams: Number(it.weight_grams),
        weightLabelEn: String(it.weight_label_en),
        weightLabelTa: String(it.weight_label_ta),
        unitPrice: Number(it.unit_price),
        quantity: Number(it.quantity),
        subtotal: Number(it.subtotal),
        cutType: String(it.cut_type),
        skinType: it.skin_type ? String(it.skin_type) : undefined,
        specialInstructions: it.special_instructions ? String(it.special_instructions) : undefined,
      })),
      itemTotal: Number(row.item_total),
      deliveryFee: Number(row.delivery_fee),
      packagingFee: Number(row.packaging_fee ?? 0),
      discount: Number(row.discount ?? 0),
      finalTotal: Number(row.final_total),
      paymentMethod: String(row.payment_method),
      paymentStatus: String(row.payment_status),
      paymentVerificationStatus: resolvePaymentVerificationStatus(row),
      paymentReference: row.payment_reference ? String(row.payment_reference) : undefined,
      paymentInitiatedAt: row.payment_initiated_at ? String(row.payment_initiated_at) : undefined,
      paymentConfirmationRequestedAt: row.payment_confirmation_requested_at
        ? String(row.payment_confirmation_requested_at)
        : undefined,
      paymentVerifiedAt: row.payment_verified_at ? String(row.payment_verified_at) : undefined,
      paymentVerifiedBy: row.payment_verified_by ? String(row.payment_verified_by) : undefined,
      upiTransactionId: row.upi_transaction_id ? String(row.upi_transaction_id) : undefined,
      upiApp: row.upi_app ? String(row.upi_app) : undefined,
      estimatedTime: row.estimated_time ? String(row.estimated_time) : undefined,
      notes: row.notes ? String(row.notes) : undefined,
      acceptedBy: row.accepted_by ? String(row.accepted_by) : undefined,
      acceptedAt: row.accepted_at ? String(row.accepted_at) : undefined,
      completedAt: row.completed_at ? String(row.completed_at) : undefined,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      statusTimeline: logRows.map((log) => ({
        status: String(log.status),
        timestamp: String(log.created_at),
        changedBy: log.changed_by ? String(log.changed_by) : undefined,
        note: log.notes ? String(log.notes) : undefined,
      })),
    };
  });
}

export async function hydrateOrdersD1(db: D1Database, orderRows: Record<string, any>[]) {
  if (orderRows.length === 0) return [];
  const ids = orderRows.map((o) => String(o.id));
  const placeholders = ids.map(() => '?').join(',');

  const [itemsRes, logsRes, invoicesRes] = await Promise.all([
    db
      .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY created_at ASC`)
      .bind(...ids)
      .all<Record<string, any>>(),
    db
      .prepare(`SELECT * FROM order_status_logs WHERE order_id IN (${placeholders}) ORDER BY created_at DESC`)
      .bind(...ids)
      .all<Record<string, any>>(),
    db
      .prepare(`SELECT id, order_id, invoice_number FROM invoices WHERE order_id IN (${placeholders})`)
      .bind(...ids)
      .all<Record<string, any>>(),
  ]);

  const itemsByOrder = new Map<string, any[]>();
  for (const item of itemsRes.results) {
    const key = String(item.order_id);
    if (!itemsByOrder.has(key)) itemsByOrder.set(key, []);
    itemsByOrder.get(key)!.push(item);
  }

  const logsByOrder = new Map<string, any[]>();
  for (const log of logsRes.results) {
    const key = String(log.order_id);
    if (!logsByOrder.has(key)) logsByOrder.set(key, []);
    logsByOrder.get(key)!.push(log);
  }

  const invoiceByOrder = new Map<string, Record<string, any>>();
  for (const inv of invoicesRes.results) {
    invoiceByOrder.set(String(inv.order_id), inv);
  }

  return mapAdminOrderRows(orderRows, itemsByOrder, logsByOrder, invoiceByOrder);
}

export async function listOrdersD1(
  db: D1Database,
  filters?: { status?: string | null; search?: string | null; bucket?: string | null }
) {
  const status = filters?.status;
  const search = filters?.search?.trim();
  const bucket = filters?.bucket;
  const whereClauses: string[] = [];
  const params: unknown[] = [];

  if (bucket === 'active') {
    whereClauses.push("status IN ('PENDING', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY')");
  } else if (bucket === 'history') {
    whereClauses.push("status IN ('COMPLETED', 'CANCELLED', 'REJECTED')");
  }

  if (status && status !== 'ALL') {
    whereClauses.push('status = ?');
    params.push(status);
  }

  if (search) {
    whereClauses.push(
      '(LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR customer_phone LIKE ? OR LOWER(COALESCE(customer_email, \'\')) LIKE ?)'
    );
    const pattern = `%${search.toLowerCase()}%`;
    params.push(pattern, pattern, `%${search}%`, pattern);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
  const ordersRes = await db
    .prepare(`SELECT * FROM orders ${whereSql} ORDER BY created_at DESC LIMIT 250`)
    .bind(...params)
    .all<Record<string, any>>();

  return hydrateOrdersD1(db, ordersRes.results);
}

export async function getOrderByIdD1(db: D1Database, orderId: string) {
  const row = await db
    .prepare('SELECT * FROM orders WHERE id = ? OR order_number = ? LIMIT 1')
    .bind(orderId, orderId)
    .first<Record<string, any>>();
  if (!row) return null;
  const hydrated = await hydrateOrdersD1(db, [row]);
  return hydrated[0] || null;
}

export async function listCatalogD1(db: D1Database) {
  const [catRes, prodRes, varRes] = await Promise.all([
    db
      .prepare("SELECT * FROM categories WHERE slug NOT LIKE '%-legacy' ORDER BY display_order ASC")
      .all<Record<string, any>>(),
    db
      .prepare("SELECT * FROM products WHERE slug NOT LIKE '%-legacy' ORDER BY display_order ASC")
      .all<Record<string, any>>(),
    db.prepare('SELECT * FROM product_variants ORDER BY weight_grams ASC').all<Record<string, any>>(),
  ]);

  const variantsByProduct = new Map<string, any[]>();
  for (const v of varRes.results) {
    const pid = String(v.product_id);
    if (!variantsByProduct.has(pid)) variantsByProduct.set(pid, []);
    variantsByProduct.get(pid)!.push({
      id: String(v.id),
      productId: pid,
      weightGrams: Number(v.weight_grams),
      weightLabelEn: String(v.weight_label_en),
      weightLabelTa: String(v.weight_label_ta),
      price: Number(v.price),
      originalPrice: v.original_price != null ? Number(v.original_price) : undefined,
      isAvailable: Boolean(v.is_available),
      stockCount: Number(v.stock_count ?? 0),
      lowStockThreshold: Number(v.low_stock_threshold ?? 5),
    });
  }

  const categoriesById = new Map<string, { nameEn: string; nameTa: string }>();
  const categories = catRes.results.map((c) => {
    const mapped = {
      id: String(c.id),
      slug: String(c.slug),
      nameEn: String(c.name_en),
      nameTa: String(c.name_ta),
      descriptionEn: String(c.description_en || ''),
      descriptionTa: String(c.description_ta || ''),
      iconName: c.icon_name ? String(c.icon_name) : undefined,
      displayOrder: Number(c.display_order ?? 0),
    };
    categoriesById.set(mapped.id, { nameEn: mapped.nameEn, nameTa: mapped.nameTa });
    return mapped;
  });

  const products = prodRes.results.map((p) => {
    let supportedCuts: string[] = ['curry_medium', 'curry_small'];
    if (p.supported_cuts) {
      const rawCuts = String(p.supported_cuts).trim();
      if (rawCuts.startsWith('[')) {
        try {
          supportedCuts = JSON.parse(rawCuts);
        } catch {
          // ignore parse fallback
        }
      } else if (rawCuts.length > 0) {
        supportedCuts = rawCuts
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);
      }
    }
    const catInfo = categoriesById.get(String(p.category_id));
    return {
      id: String(p.id),
      slug: String(p.slug),
      nameEn: String(p.name_en),
      nameTa: String(p.name_ta),
      categoryId: String(p.category_id),
      categoryNameEn: catInfo?.nameEn || '',
      categoryNameTa: catInfo?.nameTa || '',
      shortDescEn: String(p.short_desc_en || ''),
      shortDescTa: String(p.short_desc_ta || ''),
      descriptionEn: String(p.description_en || ''),
      descriptionTa: String(p.description_ta || ''),
      imageUrl: String(p.image_url || '/images/products/chicken-curry-cut.jpg'),
      isAvailable: Boolean(p.is_available),
      isFeatured: Boolean(p.is_featured),
      isPopular: Boolean(p.is_popular),
      allowSkinSelection: Boolean(p.allow_skin_selection),
      defaultSkinType: p.default_skin_type ? String(p.default_skin_type) : undefined,
      supportedCuts,
      displayOrder: Number(p.display_order ?? 0),
      variants: variantsByProduct.get(String(p.id)) || [],
      createdAt: String(p.created_at),
      updatedAt: p.updated_at ? String(p.updated_at) : String(p.created_at),
    };
  });

  return { categories, products };
}

function mapInvoiceRow(row: Record<string, any>) {
  let itemsSnapshot: any[] = [];
  if (row.items_snapshot_json) {
    try {
      itemsSnapshot = JSON.parse(String(row.items_snapshot_json));
    } catch {
      itemsSnapshot = [];
    }
  }
  return {
    id: String(row.id),
    invoiceNumber: String(row.invoice_number),
    orderId: String(row.order_id),
    orderNumber: String(row.order_number),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    orderType: String(row.order_type) as 'DELIVERY' | 'PICKUP',
    deliveryAddress: row.delivery_address ? String(row.delivery_address) : undefined,
    itemTotal: Number(row.item_total),
    deliveryFee: Number(row.delivery_fee),
    discount: Number(row.discount ?? 0),
    finalTotal: Number(row.final_total),
    paymentMethod: String(row.payment_method),
    paymentStatus: String(row.payment_status),
    itemsSnapshot,
    issuedBy: row.issued_by ? String(row.issued_by) : 'Shop Staff',
    isVoid: Boolean(row.is_void),
    voidReason: row.void_reason ? String(row.void_reason) : undefined,
    createdAt: String(row.created_at),
  };
}

async function nextInvoiceNumberD1(db: D1Database, year: number): Promise<string> {
  await db
    .prepare('INSERT INTO invoice_sequences (year, last_seq) VALUES (?, 0) ON CONFLICT(year) DO NOTHING')
    .bind(year)
    .run();

  const updated = await db
    .prepare('UPDATE invoice_sequences SET last_seq = last_seq + 1 WHERE year = ? RETURNING last_seq')
    .bind(year)
    .first<{ last_seq: number }>();

  const seq = Number(updated?.last_seq || 1);
  return `RK-${year}-${String(seq).padStart(6, '0')}`;
}

export async function acceptOrderD1(db: D1Database, orderId: string, staff: VerifiedStaffClaims) {
  const existing = await getOrderByIdD1(db, orderId);
  if (!existing) {
    throw new AdminApiError('Order not found', 404, 'ORDER_NOT_FOUND');
  }
  if (existing.status !== 'PENDING') {
    throw new AdminApiError(
      `Order cannot be accepted because current status is ${existing.status}`,
      409,
      'INVALID_ORDER_STATE'
    );
  }

  // Validate stock availability before claiming PENDING -> ACCEPTED lock
  const nowIso = new Date().toISOString();
  const stockReservations: Array<{
    variantId: string;
    productId: string;
    quantity: number;
    balanceAfter: number;
    productNameEn: string;
  }> = [];

  for (const item of existing.items) {
    const varRow = await db
      .prepare('SELECT id, stock_count FROM product_variants WHERE id = ? LIMIT 1')
      .bind(item.variantId)
      .first<{ id: string; stock_count: number }>();

    if (varRow) {
      if (Number(varRow.stock_count) < Number(item.quantity)) {
        throw new AdminApiError(
          `Insufficient stock for ${item.productNameEn} (${item.weightLabelEn})`,
          409,
          'INSUFFICIENT_STOCK'
        );
      }

      stockReservations.push({
        variantId: varRow.id,
        productId: item.productId,
        quantity: Number(item.quantity),
        balanceAfter: Number(varRow.stock_count) - Number(item.quantity),
        productNameEn: item.productNameEn,
      });
    }
  }

  const actorName = getActorDisplayName(staff);

  // Acquire atomic PENDING -> ACCEPTED transition before mutating inventory or issuing invoice
  const acceptRes = await db
    .prepare(
      `UPDATE orders
       SET status = 'ACCEPTED',
           accepted_by = ?,
           accepted_at = ?,
           updated_at = ?
       WHERE id = ? AND status = 'PENDING'`
    )
    .bind(actorName, nowIso, nowIso, existing.id)
    .run();

  if (acceptRes.meta.changes === 0) {
    throw new AdminApiError('Order has already been accepted or updated', 409, 'ORDER_ALREADY_HANDLED');
  }

  const invLogsToInsert: Array<{
    id: string;
    variantId: string;
    productId: string;
    quantity: number;
    balanceAfter: number;
    reason: string;
  }> = [];

  for (const resv of stockReservations) {
    await db
      .prepare('UPDATE product_variants SET stock_count = MAX(0, stock_count - ?) WHERE id = ?')
      .bind(resv.quantity, resv.variantId)
      .run();

    invLogsToInsert.push({
      id: `invlog_${crypto.randomUUID()}`,
      variantId: resv.variantId,
      productId: resv.productId,
      quantity: -resv.quantity,
      balanceAfter: resv.balanceAfter,
      reason: `Order ${existing.orderNumber} accepted`,
    });
  }

  const year = new Date().getUTCFullYear();
  const invoiceNumber = await nextInvoiceNumberD1(db, year);
  const invoiceId = `inv_${crypto.randomUUID()}`;
  const deliveryAddressStr = existing.deliveryAddress
    ? `${existing.deliveryAddress.flatNumber}, ${existing.deliveryAddress.streetAddress}, ${existing.deliveryAddress.localityName || ''} - ${existing.deliveryAddress.pincode}`
    : null;

  const statements = [
    db
      .prepare(
        `INSERT INTO order_status_logs (id, order_id, status, changed_by, notes, created_at)
         VALUES (?, ?, 'ACCEPTED', ?, ?, ?)`
      )
      .bind(
        `slog_${crypto.randomUUID()}`,
        existing.id,
        actorName,
        'Order accepted, stock reserved and invoice generated',
        nowIso
      ),
    db
      .prepare(
        `INSERT INTO invoices (
          id, invoice_number, order_id, order_number, customer_name, customer_phone,
          order_type, delivery_address, item_total, delivery_fee, discount, final_total,
          payment_method, payment_status, items_snapshot_json, issued_by, is_void, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      )
      .bind(
        invoiceId,
        invoiceNumber,
        existing.id,
        existing.orderNumber,
        existing.customerName,
        existing.customerPhone,
        existing.orderType,
        deliveryAddressStr,
        existing.itemTotal,
        existing.deliveryFee,
        existing.discount,
        existing.finalTotal,
        existing.paymentMethod,
        existing.paymentStatus,
        JSON.stringify(existing.items),
        actorName,
        nowIso
      ),
    ...invLogsToInsert.map((l) =>
      db
        .prepare(
          `INSERT INTO inventory_logs (
            id, variant_id, product_id, change_type, quantity_changed,
            balance_after, reference_order_id, performed_by, reason, created_at
          ) VALUES (?, ?, ?, 'ORDER_RESERVED', ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          l.id,
          l.variantId,
          l.productId,
          l.quantity,
          l.balanceAfter,
          existing.id,
          actorName,
          l.reason,
          nowIso
        )
    ),
  ];

  await db.batch(statements);
  await logAuditD1(db, staff, 'ACCEPT_ORDER', 'orders', existing.id, { invoiceNumber });

  const [updatedOrder, invoiceRow] = await Promise.all([
    getOrderByIdD1(db, existing.id),
    db.prepare('SELECT * FROM invoices WHERE id = ? LIMIT 1').bind(invoiceId).first<Record<string, any>>(),
  ]);

  return {
    success: true,
    order: updatedOrder,
    invoice: invoiceRow ? mapInvoiceRow(invoiceRow) : null,
  };
}

export async function rejectOrderD1(
  db: D1Database,
  orderId: string,
  rejectionReason: string,
  staff: VerifiedStaffClaims
) {
  const cleanReason = String(rejectionReason || '').trim();
  if (!cleanReason) {
    throw new AdminApiError('Rejection reason is required', 400, 'REJECTION_REASON_REQUIRED');
  }

  const existing = await getOrderByIdD1(db, orderId);
  if (!existing) {
    throw new AdminApiError('Order not found', 404, 'ORDER_NOT_FOUND');
  }
  if (existing.status !== 'PENDING') {
    throw new AdminApiError(
      `Order cannot be rejected because current status is ${existing.status}`,
      409,
      'INVALID_ORDER_STATE'
    );
  }

  const actorName = getActorDisplayName(staff);
  const nowIso = new Date().toISOString();
  const res = await db
    .prepare(
      `UPDATE orders
       SET status = 'REJECTED', rejection_reason = ?, updated_at = ?
       WHERE id = ? AND status = 'PENDING'`
    )
    .bind(cleanReason, nowIso, existing.id)
    .run();

  if (res.meta.changes === 0) {
    throw new AdminApiError('Order status changed concurrently', 409, 'ORDER_ALREADY_HANDLED');
  }

  await db
    .prepare(
      `INSERT INTO order_status_logs (id, order_id, status, changed_by, notes, created_at)
       VALUES (?, ?, 'REJECTED', ?, ?, ?)`
    )
    .bind(
      `slog_${crypto.randomUUID()}`,
      existing.id,
      actorName,
      `Order rejected: ${cleanReason}`,
      nowIso
    )
    .run();

  await logAuditD1(db, staff, 'REJECT_ORDER', 'orders', existing.id, { reason: cleanReason });

  return {
    success: true,
    order: await getOrderByIdD1(db, existing.id),
  };
}

const VALID_ADMIN_TRANSITIONS: Record<string, string[]> = {
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'CANCELLED'],
  READY_FOR_PICKUP: ['COMPLETED', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['COMPLETED', 'CANCELLED'],
};

export async function updateOrderStatusD1(
  db: D1Database,
  orderId: string,
  newStatus: string,
  note: string | undefined,
  staff: VerifiedStaffClaims
) {
  const existing = await getOrderByIdD1(db, orderId);
  if (!existing) {
    throw new AdminApiError('Order not found', 404, 'ORDER_NOT_FOUND');
  }

  const allowed = VALID_ADMIN_TRANSITIONS[existing.status] || [];
  if (!allowed.includes(newStatus)) {
    throw new AdminApiError(
      `Invalid transition from ${existing.status} to ${newStatus}`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  // Prevent marking UPI orders COMPLETED/delivered while UPI payment is still unpaid or unverified
  if (
    newStatus === 'COMPLETED' &&
    isUpiPaymentMethod(existing.paymentMethod) &&
    existing.paymentStatus !== 'PAID' &&
    existing.paymentVerificationStatus !== 'paid'
  ) {
    throw new AdminApiError(
      'Cannot complete delivery while UPI payment is unpaid or awaiting verification. Verify incoming UPI credit first.',
      409,
      'UPI_PAYMENT_NOT_VERIFIED'
    );
  }

  const actorName = getActorDisplayName(staff);
  const nowIso = new Date().toISOString();
  const completedAt = newStatus === 'COMPLETED' ? nowIso : null;
  const cancellationReason =
    newStatus === 'CANCELLED' ? (note?.trim() || 'Cancelled by shop staff') : null;

  const updateRes = await db
    .prepare(
      `UPDATE orders
       SET status = ?,
           completed_at = COALESCE(?, completed_at),
           cancellation_reason = COALESCE(?, cancellation_reason),
           updated_at = ?
       WHERE id = ? AND status = ?`
    )
    .bind(newStatus, completedAt, cancellationReason, nowIso, existing.id, existing.status)
    .run();

  if (updateRes.meta.changes === 0) {
    throw new AdminApiError('Order was already updated on another device', 409, 'ORDER_ALREADY_HANDLED');
  }

  const statements = [
    db
      .prepare(
        `INSERT INTO order_status_logs (id, order_id, status, changed_by, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .bind(
        `slog_${crypto.randomUUID()}`,
        existing.id,
        newStatus,
        actorName,
        note || `Status updated to ${newStatus}`,
        nowIso
      ),
  ];

  if (newStatus === 'COMPLETED') {
    statements.push(
      db
        .prepare(
          `UPDATE customers
           SET total_orders_completed = total_orders_completed + 1,
               total_spent = total_spent + ?,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`
        )
        .bind(existing.finalTotal, existing.customerId)
    );
  }

  // Release reserved variant stock cleanly if cancelling after acceptance
  if (newStatus === 'CANCELLED') {
    for (const item of existing.items) {
      const vRow = await db
        .prepare('SELECT stock_count FROM product_variants WHERE id = ? LIMIT 1')
        .bind(item.variantId)
        .first<{ stock_count: number }>();
      if (vRow) {
        const nextStock = Number(vRow.stock_count) + Number(item.quantity);
        statements.push(
          db
            .prepare('UPDATE product_variants SET stock_count = stock_count + ? WHERE id = ?')
            .bind(Number(item.quantity), item.variantId),
          db
            .prepare(
              `INSERT INTO inventory_logs (
                id, variant_id, product_id, change_type, quantity_changed,
                balance_after, reference_order_id, performed_by, reason, created_at
              ) VALUES (?, ?, ?, 'ORDER_RELEASED', ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              `invlog_${crypto.randomUUID()}`,
              item.variantId,
              item.productId,
              Number(item.quantity),
              nextStock,
              existing.id,
              actorName,
              `Released stock after cancelling ${existing.orderNumber}`,
              nowIso
            )
        );
      }
    }
    statements.push(
      db
        .prepare("UPDATE invoices SET is_void = 1, void_reason = ? WHERE order_id = ?")
        .bind(cancellationReason || 'Order cancelled', existing.id)
    );
  }

  await db.batch(statements);
  await logAuditD1(db, staff, 'UPDATE_ORDER_STATUS', 'orders', existing.id, { newStatus, note });

  return {
    success: true,
    order: await getOrderByIdD1(db, existing.id),
  };
}

export async function recordOrderPaymentD1(
  db: D1Database,
  orderId: string,
  body: { amountCollected?: number; paymentMethod?: string; notes?: string },
  staff: VerifiedStaffClaims
) {
  await ensureUpiSchemaReady(db);
  const existing = await getOrderByIdD1(db, orderId);
  if (!existing) {
    throw new AdminApiError('Order not found', 404, 'ORDER_NOT_FOUND');
  }
  if (existing.status === 'REJECTED' || existing.status === 'CANCELLED') {
    throw new AdminApiError(
      'Cannot record payment on a rejected or cancelled order',
      409,
      'INVALID_ORDER_STATE'
    );
  }

  const actorName = getActorDisplayName(staff);
  const verifiedByIdentity = `${actorName} (${staff.sub})`;
  const nowIso = new Date().toISOString();
  const invoiceRow = await db
    .prepare('SELECT id FROM invoices WHERE order_id = ? LIMIT 1')
    .bind(existing.id)
    .first<{ id: string }>();

  const statements = [
    db
      .prepare(
        `UPDATE orders
         SET payment_status = 'PAID',
             payment_verification_status = 'paid',
             payment_verified_at = COALESCE(payment_verified_at, ?),
             payment_verified_by = COALESCE(payment_verified_by, ?),
             payment_method = COALESCE(?, payment_method),
             updated_at = ?
         WHERE id = ?`
      )
      .bind(nowIso, verifiedByIdentity, body.paymentMethod || null, nowIso, existing.id),
    db
      .prepare(`UPDATE invoices SET payment_status = 'PAID' WHERE order_id = ?`)
      .bind(existing.id),
    db
      .prepare(
        `INSERT INTO payments (
          id, order_id, invoice_id, amount, currency, status, payment_method, collected_by, collected_at, notes, created_at
        ) VALUES (?, ?, ?, ?, 'INR', 'PAID', ?, ?, ?, ?, ?)`
      )
      .bind(
        `pay_${crypto.randomUUID()}`,
        existing.id,
        invoiceRow?.id || null,
        Number(body.amountCollected ?? existing.finalTotal),
        body.paymentMethod || existing.paymentMethod,
        actorName,
        nowIso,
        body.notes || 'Payment verified at counter/delivery',
        nowIso
      ),
  ];

  await db.batch(statements);
  await logAuditD1(db, staff, 'RECORD_PAYMENT', 'orders', existing.id, body);

  const [updatedOrder, updatedInvoiceRow] = await Promise.all([
    getOrderByIdD1(db, existing.id),
    db.prepare('SELECT * FROM invoices WHERE order_id = ? LIMIT 1').bind(existing.id).first<Record<string, any>>(),
  ]);

  return {
    success: true,
    order: updatedOrder,
    invoice: updatedInvoiceRow ? mapInvoiceRow(updatedInvoiceRow) : null,
  };
}

export async function verifyUpiPaymentD1(
  db: D1Database,
  orderId: string,
  body: {
    decision?: 'paid' | 'unpaid' | 'failed';
    paymentReference?: string;
    notes?: string;
  },
  staff: VerifiedStaffClaims
) {
  await ensureUpiSchemaReady(db);
  const existing = await getOrderByIdD1(db, orderId);
  if (!existing) {
    throw new AdminApiError('Order not found', 404, 'ORDER_NOT_FOUND');
  }
  if (existing.status === 'REJECTED' || existing.status === 'CANCELLED') {
    throw new AdminApiError(
      'Cannot update payment verification for a rejected or cancelled order.',
      409,
      'INVALID_ORDER_STATE'
    );
  }
  if (!isUpiPaymentMethod(existing.paymentMethod)) {
    throw new AdminApiError(
      'UPI payment verification is only applicable to UPI orders.',
      400,
      'NOT_UPI_ORDER'
    );
  }

  const decision = body?.decision;
  if (decision !== 'paid' && decision !== 'unpaid' && decision !== 'failed') {
    throw new AdminApiError(
      'Invalid decision. Must be paid, unpaid, or failed.',
      400,
      'INVALID_PAYMENT_DECISION'
    );
  }

  if (existing.paymentStatus === 'PAID' || existing.paymentVerificationStatus === 'paid') {
    throw new AdminApiError(
      'Payment for this order has already been verified and marked paid.',
      409,
      'PAYMENT_ALREADY_VERIFIED'
    );
  }

  const actorName = getActorDisplayName(staff);
  const verifiedByIdentity = `${actorName} (${staff.sub})`;
  const nowIso = new Date().toISOString();
  const cleanRef =
    typeof body?.paymentReference === 'string' && body.paymentReference.trim().length > 0
      ? body.paymentReference.trim().slice(0, 80)
      : null;
  const cleanNotes =
    typeof body?.notes === 'string' && body.notes.trim().length > 0
      ? body.notes.trim().slice(0, 240)
      : null;

  const invoiceRow = await db
    .prepare('SELECT id FROM invoices WHERE order_id = ? LIMIT 1')
    .bind(existing.id)
    .first<{ id: string }>();

  if (decision === 'paid') {
    const updateRes = await db
      .prepare(
        `UPDATE orders
         SET payment_status = 'PAID',
             payment_verification_status = 'paid',
             payment_verified_at = ?,
             payment_verified_by = ?,
             payment_reference = COALESCE(?, payment_reference, order_number),
             updated_at = ?
         WHERE id = ? AND payment_status != 'PAID'`
      )
      .bind(nowIso, verifiedByIdentity, cleanRef, nowIso, existing.id)
      .run();

    if (updateRes.meta.changes === 0) {
      throw new AdminApiError(
        'Payment was already confirmed on another device.',
        409,
        'PAYMENT_ALREADY_VERIFIED'
      );
    }

    await db.batch([
      db.prepare(`UPDATE invoices SET payment_status = 'PAID' WHERE order_id = ?`).bind(existing.id),
      db
        .prepare(
          `INSERT INTO payments (
            id, order_id, invoice_id, amount, currency, status, payment_method, collected_by, collected_at, notes, created_at
          ) VALUES (?, ?, ?, ?, 'INR', 'PAID', ?, ?, ?, ?, ?)`
        )
        .bind(
          `pay_${crypto.randomUUID()}`,
          existing.id,
          invoiceRow?.id || null,
          existing.finalTotal,
          existing.paymentMethod,
          verifiedByIdentity,
          nowIso,
          cleanNotes || 'UPI credit verified via bank/merchant UPI app by delivery partner or shop counter',
          nowIso
        ),
      db
        .prepare(
          `INSERT INTO order_status_logs (id, order_id, status, changed_by, notes, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(
          `slog_${crypto.randomUUID()}`,
          existing.id,
          existing.status,
          actorName,
          cleanNotes || 'UPI payment manually verified as received (paid)',
          nowIso
        ),
    ]);

    await logAuditD1(db, staff, 'VERIFY_UPI_PAYMENT_PAID', 'orders', existing.id, {
      decision: 'paid',
      verifiedBy: verifiedByIdentity,
      paymentReference: cleanRef || existing.paymentReference,
      notes: cleanNotes,
    });
  } else {
    const mappedDbStatus = decision === 'failed' ? 'FAILED' : 'PENDING';
    await db.batch([
      db
        .prepare(
          `UPDATE orders
           SET payment_status = ?,
               payment_verification_status = ?,
               payment_verified_at = NULL,
               payment_verified_by = NULL,
               updated_at = ?
           WHERE id = ? AND payment_status != 'PAID'`
        )
        .bind(mappedDbStatus, decision, nowIso, existing.id),
      db
        .prepare(`UPDATE invoices SET payment_status = ? WHERE order_id = ? AND payment_status != 'PAID'`)
        .bind(mappedDbStatus, existing.id),
      db
        .prepare(
          `INSERT INTO order_status_logs (id, order_id, status, changed_by, notes, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(
          `slog_${crypto.randomUUID()}`,
          existing.id,
          existing.status,
          actorName,
          cleanNotes ||
            (decision === 'failed'
              ? 'Delivery/counter check: UPI payment not received (marked failed; customer can retry)'
              : 'Delivery/counter check: UPI payment not received yet (kept unpaid for retry)'),
          nowIso
        ),
    ]);

    await logAuditD1(db, staff, 'VERIFY_UPI_PAYMENT_NOT_RECEIVED', 'orders', existing.id, {
      decision,
      checkedBy: verifiedByIdentity,
      notes: cleanNotes,
    });
  }

  const [updatedOrder, updatedInvoiceRow] = await Promise.all([
    getOrderByIdD1(db, existing.id),
    db.prepare('SELECT * FROM invoices WHERE order_id = ? LIMIT 1').bind(existing.id).first<Record<string, any>>(),
  ]);

  return {
    success: true,
    order: updatedOrder,
    invoice: updatedInvoiceRow ? mapInvoiceRow(updatedInvoiceRow) : null,
  };
}

export async function getDashboardD1(db: D1Database) {
  const [settings, orders, catalog] = await Promise.all([
    getSettingsD1(db),
    listOrdersD1(db),
    listCatalogD1(db),
  ]);

  const counts = {
    pending: 0,
    accepted: 0,
    preparing: 0,
    readyForPickup: 0,
    outForDelivery: 0,
    completed: 0,
    rejected: 0,
    cancelled: 0,
  };

  let confirmedOrderValue = 0;
  let collectedAmount = 0;
  let outstandingPayment = 0;
  const refundedAmount = 0;

  for (const ord of orders) {
    const s = ord.status.toLowerCase();
    if (s === 'pending') counts.pending++;
    else if (s === 'accepted') counts.accepted++;
    else if (s === 'preparing') counts.preparing++;
    else if (s === 'ready_for_pickup') counts.readyForPickup++;
    else if (s === 'out_for_delivery') counts.outForDelivery++;
    else if (s === 'completed') counts.completed++;
    else if (s === 'rejected') counts.rejected++;
    else if (s === 'cancelled') counts.cancelled++;

    if (!['pending', 'rejected', 'cancelled'].includes(s)) {
      confirmedOrderValue += ord.finalTotal;
      if (ord.paymentStatus === 'PAID') {
        collectedAmount += ord.finalTotal;
      } else {
        outstandingPayment += ord.finalTotal;
      }
    }
  }

  const lowStockAlerts: any[] = [];
  for (const p of catalog.products) {
    for (const v of p.variants) {
      if (v.stockCount <= v.lowStockThreshold) {
        lowStockAlerts.push({
          productId: p.id,
          productNameEn: p.nameEn,
          productNameTa: p.nameTa,
          weightLabelEn: v.weightLabelEn,
          stockCount: v.stockCount,
          lowStockThreshold: v.lowStockThreshold,
        });
      }
    }
  }

  return {
    counts,
    finances: {
      confirmedOrderValue,
      collectedAmount,
      outstandingPayment,
      refundedAmount,
    },
    shopStatus: {
      isOpen: settings.isOpen,
      orderAcceptancePaused: settings.orderAcceptancePaused,
      pauseReasonEn: settings.pauseReasonEn,
      pauseReasonTa: settings.pauseReasonTa,
    },
    recentOrders: orders.slice(0, 5),
    lowStockAlerts,
  };
}

export async function listInvoicesD1(db: D1Database, search?: string | null) {
  const cleanSearch = search?.trim().toLowerCase();
  const res = cleanSearch
    ? await db
        .prepare(
          `SELECT * FROM invoices
           WHERE LOWER(invoice_number) LIKE ?
              OR LOWER(order_number) LIKE ?
              OR LOWER(customer_name) LIKE ?
              OR customer_phone LIKE ?
           ORDER BY created_at DESC LIMIT 200`
        )
        .bind(`%${cleanSearch}%`, `%${cleanSearch}%`, `%${cleanSearch}%`, `%${cleanSearch}%`)
        .all<Record<string, any>>()
    : await db
        .prepare('SELECT * FROM invoices ORDER BY created_at DESC LIMIT 200')
        .all<Record<string, any>>();

  return res.results.map(mapInvoiceRow);
}

export async function getInvoiceByIdD1(db: D1Database, invId: string) {
  const row = await db
    .prepare('SELECT * FROM invoices WHERE id = ? OR invoice_number = ? LIMIT 1')
    .bind(invId, invId)
    .first<Record<string, any>>();
  return row ? mapInvoiceRow(row) : null;
}

export async function adjustInventoryD1(
  db: D1Database,
  body: { variantId: string; productId: string; newQuantity: number; reason?: string },
  staff: VerifiedStaffClaims
) {
  const vRow = await db
    .prepare('SELECT id, stock_count FROM product_variants WHERE id = ? AND product_id = ? LIMIT 1')
    .bind(body.variantId, body.productId)
    .first<{ id: string; stock_count: number }>();

  if (!vRow) {
    throw new AdminApiError('Variant not found', 404, 'VARIANT_NOT_FOUND');
  }

  const nextQty = Math.max(0, Math.floor(Number(body.newQuantity)));
  const diff = nextQty - Number(vRow.stock_count);

  await db.batch([
    db
      .prepare('UPDATE product_variants SET stock_count = ? WHERE id = ?')
      .bind(nextQty, vRow.id),
    db
      .prepare(
        `INSERT INTO inventory_logs (
          id, variant_id, product_id, change_type, quantity_changed, balance_after, performed_by, reason
        ) VALUES (?, ?, ?, 'MANUAL_ADJUSTMENT', ?, ?, ?, ?)`
      )
      .bind(
        `invlog_${crypto.randomUUID()}`,
        vRow.id,
        body.productId,
        diff,
        nextQty,
        staff.fullName,
        body.reason || 'Manual stock reconciliation'
      ),
  ]);

  await logAuditD1(db, staff, 'ADJUST_INVENTORY', 'product_variants', vRow.id, {
    newQuantity: nextQty,
    diff,
    reason: body.reason,
  });

  return { success: true, balanceAfter: nextQty };
}

export async function listInventoryLogsD1(db: D1Database) {
  const res = await db
    .prepare(
      `SELECT l.*, p.name_en AS product_name_en, v.weight_label_en AS weight_label_en
       FROM inventory_logs l
       LEFT JOIN products p ON p.id = l.product_id
       LEFT JOIN product_variants v ON v.id = l.variant_id
       ORDER BY l.created_at DESC LIMIT 100`
    )
    .all<Record<string, any>>();

  return res.results.map((r) => ({
    id: String(r.id),
    variantId: String(r.variant_id),
    productId: String(r.product_id),
    productNameEn: r.product_name_en ? String(r.product_name_en) : String(r.product_id),
    weightLabelEn: r.weight_label_en ? String(r.weight_label_en) : '',
    changeType: String(r.change_type),
    quantityChanged: Number(r.quantity_changed),
    balanceAfter: Number(r.balance_after),
    referenceOrderId: r.reference_order_id ? String(r.reference_order_id) : undefined,
    performedBy: String(r.performed_by || 'Shop Staff'),
    reason: r.reason ? String(r.reason) : undefined,
    createdAt: String(r.created_at),
  }));
}

export async function listCustomersD1(db: D1Database, search?: string | null) {
  const cleanSearch = search?.trim().toLowerCase();
  const res = cleanSearch
    ? await db
        .prepare(
          `SELECT * FROM customers
           WHERE LOWER(name) LIKE ? OR phone LIKE ? OR LOWER(COALESCE(email, '')) LIKE ?
           ORDER BY updated_at DESC LIMIT 200`
        )
        .bind(`%${cleanSearch}%`, `%${cleanSearch}%`, `%${cleanSearch}%`)
        .all<Record<string, any>>()
    : await db
        .prepare('SELECT * FROM customers ORDER BY updated_at DESC LIMIT 200')
        .all<Record<string, any>>();

  return res.results.map((c) => ({
    id: String(c.id),
    firebaseUid: c.firebase_uid ? String(c.firebase_uid) : undefined,
    name: String(c.name || 'Customer'),
    phone: String(c.phone),
    email: c.email ? String(c.email) : undefined,
    emailVerified: Boolean(c.email_verified),
    phoneVerified: Boolean(c.phone_verified ?? c.is_phone_verified),
    isPhoneVerified: Boolean(c.phone_verified ?? c.is_phone_verified),
    totalOrdersCompleted: Number(c.total_orders_completed ?? 0),
    totalSpent: Number(c.total_spent ?? 0),
    createdAt: String(c.created_at),
  }));
}

export async function getReportsD1(db: D1Database, period: string) {
  const orders = await listOrdersD1(db);
  const completedOrders = orders.filter((o) => o.status === 'COMPLETED');

  let confirmedOrderValue = 0;
  let collectedCash = 0;
  let outstandingCollections = 0;

  for (const ord of orders) {
    if (!['PENDING', 'REJECTED', 'CANCELLED'].includes(ord.status)) {
      confirmedOrderValue += ord.finalTotal;
      if (ord.paymentStatus === 'PAID') {
        collectedCash += ord.finalTotal;
      } else {
        outstandingCollections += ord.finalTotal;
      }
    }
  }

  const totalCompletedOrders = completedOrders.length;
  const completedTotalValue = completedOrders.reduce((sum, o) => sum + o.finalTotal, 0);
  const averageCompletedOrderValue =
    totalCompletedOrders > 0 ? Math.round(completedTotalValue / totalCompletedOrders) : 0;

  const [popularRes, packageRes] = await Promise.all([
    db
      .prepare(
        `SELECT oi.product_id, oi.product_name_en, oi.product_name_ta,
                SUM((oi.weight_grams * oi.quantity) / 1000.0) AS total_kg,
                COUNT(DISTINCT oi.order_id) AS orders_count,
                SUM(oi.subtotal) AS revenue
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE o.status NOT IN ('REJECTED', 'CANCELLED')
         GROUP BY oi.product_id, oi.product_name_en, oi.product_name_ta
         ORDER BY revenue DESC LIMIT 10`
      )
      .all<Record<string, any>>(),
    db
      .prepare(
        `SELECT oi.weight_label_en, oi.weight_label_ta,
                SUM(oi.quantity) AS pkg_count,
                SUM(oi.subtotal) AS revenue
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE o.status NOT IN ('REJECTED', 'CANCELLED')
         GROUP BY oi.weight_label_en, oi.weight_label_ta
         ORDER BY revenue DESC LIMIT 10`
      )
      .all<Record<string, any>>(),
  ]);

  return {
    period,
    dateRange: {
      from: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      to: new Date().toISOString(),
    },
    metrics: {
      ordersReceived: orders.length,
      ordersAccepted: orders.filter((o) => !['PENDING', 'REJECTED', 'CANCELLED'].includes(o.status)).length,
      ordersRejected: orders.filter((o) => o.status === 'REJECTED').length,
      ordersCompleted: totalCompletedOrders,
      ordersCancelled: orders.filter((o) => o.status === 'CANCELLED').length,
      confirmedOrderValue,
      collectedCash,
      outstandingCollections,
      refundedAmount: 0,
      averageCompletedOrderValue,
    },
    fulfillmentSplit: {
      deliveryCount: orders.filter((o) => o.orderType === 'DELIVERY').length,
      pickupCount: orders.filter((o) => o.orderType === 'PICKUP').length,
      deliveryValue: orders
        .filter((o) => o.orderType === 'DELIVERY')
        .reduce((s, o) => s + o.finalTotal, 0),
      pickupValue: orders
        .filter((o) => o.orderType === 'PICKUP')
        .reduce((s, o) => s + o.finalTotal, 0),
    },
    paymentMethodSplit: {
      cashOnDelivery: orders.filter((o) => o.paymentMethod === 'CASH_ON_DELIVERY').length,
      payAtStore: orders.filter((o) => o.paymentMethod === 'PAY_AT_STORE').length,
      onlineUPI: orders.filter(
        (o) => o.paymentMethod.startsWith('UPI_') || o.paymentMethod === 'PAY_ONLINE'
      ).length,
    },
    popularProducts: popularRes.results.map((r) => ({
      productId: String(r.product_id),
      productNameEn: String(r.product_name_en),
      productNameTa: String(r.product_name_ta),
      totalQuantityKg: Number(Number(r.total_kg || 0).toFixed(2)),
      ordersCount: Number(r.orders_count || 0),
      revenue: Number(r.revenue || 0),
    })),
    packageSales: packageRes.results.map((r) => ({
      weightLabelEn: String(r.weight_label_en),
      weightLabelTa: String(r.weight_label_ta),
      count: Number(r.pkg_count || 0),
      revenue: Number(r.revenue || 0),
    })),
  };
}
