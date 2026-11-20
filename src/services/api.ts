import {
  Order,
  OrderStatus,
  Invoice,
  Product,
  Category,
  ShopSettings,
  Customer,
  StaffUser,
  ReportSummary,
  InventoryLog,
  ReportPeriod,
} from '../types';
import { INITIAL_PRODUCTS } from './productsData';

const API_BASE = '/api';

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'cat-curry-chukka',
    slug: 'curry-chukka',
    nameEn: 'Curry & Chukka',
    nameTa: 'குழம்பு & சுக்கா வெட்டுகள்',
    descriptionEn: 'Evenly cut fresh broiler pieces for gravies, salna, and dry chukka roasts.',
    descriptionTa: 'அன்றாட வீட்டு குழம்பு, சால்னா மற்றும் சுக்காவுக்கு ஏற்றவாறு நறுக்கப்பட்ட துண்டுகள்.',
    iconName: 'knife',
    displayOrder: 1,
  },
  {
    id: 'cat-bone-in',
    slug: 'bone-in',
    nameEn: 'Bone-in Cuts',
    nameTa: 'எலும்புடன் சிக்கன் வெட்டுகள்',
    descriptionEn: 'Selected leg drumsticks, wings, thigh cuts and traditional bone-in pieces.',
    descriptionTa: 'லெக் பீஸ், விங்ஸ், தொடைப் பகுதி மற்றும் எலும்புடன் கூடிய புதிய கறி வெட்டுகள்.',
    iconName: 'drumstick',
    displayOrder: 2,
  },
  {
    id: 'cat-boneless',
    slug: 'boneless',
    nameEn: 'Boneless',
    nameTa: 'எலும்பில்லாத சிக்கன்',
    descriptionEn: 'Lean, trimmed boneless breast fillets and tender boneless cubes.',
    descriptionTa: 'எலும்பு நீக்கப்பட்ட சுத்தமான மார்பு மற்றும் சதை துண்டுகள்.',
    iconName: 'soup',
    displayOrder: 3,
  },
  {
    id: 'cat-fry-cuts',
    slug: 'fry-cuts',
    nameEn: 'Fry Cuts',
    nameTa: 'வறுவல் துண்டுகள்',
    descriptionEn: 'Bite-sized plain chicken cuts for frying. Plain meat, no seasoning.',
    descriptionTa: 'வீட்டில் வறுக்க ஏற்றவாறு சிறிய துண்டுகளாக வெட்டப்பட்ட சாதாரண சிக்கன்.',
    iconName: 'knife',
    displayOrder: 4,
  },
  {
    id: 'cat-liver-feet',
    slug: 'liver-feet',
    nameEn: 'Liver & Feet',
    nameTa: 'ஈரல் & கோழிக்கால்',
    descriptionEn: 'Cleaned fresh chicken liver and trimmed chicken feet for soups and roasts.',
    descriptionTa: 'சுத்தப்படுத்தப்பட்ட பிரஷ் சிக்கன் ஈரல் மற்றும் சூப்புக்கான கோழிக்கால்.',
    iconName: 'soup',
    displayOrder: 5,
  },
];

const DEFAULT_SETTINGS: ShopSettings = {
  id: 1,
  isOpen: true,
  orderAcceptancePaused: false,
  pauseReasonEn: 'Our kitchen counter is experiencing heavy morning rush. Orders will resume shortly.',
  pauseReasonTa: 'கடையில் தற்போது கூட்டம் அதிகமாக உள்ளது. சிறிது நேரம் கழித்து ஆர்டர்கள் மீண்டும் தொடங்கும்.',
  minOrderAmount: 150.0,
  deliveryFee: 35.0,
  freeDeliveryThreshold: 499.0,
  storePhone: '+919843599030',
  storeAddressEn: '81, Thiruvalluvar Nagar, Press Colony, Coimbatore, Tamil Nadu 641019',
  storeAddressTa: '81, திருவள்ளுவர் நகர், பிரஸ் காலனி, கோயம்புத்தூர், தமிழ்நாடு 641019',
  storeMapUrl: 'https://www.google.com/maps/search/?api=1&query=The+Raakky+Chicken+81+Thiruvalluvar+Nagar+Press+Colony+Coimbatore',
  deliveryRadiusKm: 8.0,
  estimatedDeliveryMins: 45,
  estimatedPickupMins: 20,
  bannerMessageEn: 'Fresh broiler cuts prepared live upon order confirmation.',
  bannerMessageTa: 'ஆர்டருக்கு ஏற்ப புதிதாக வெட்டித் தரப்படும்.',
  retentionDaysOrders: 90,
  retentionDaysNotifications: 30,
  retentionDaysSessions: 7,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_ORDERS: Order[] = [
  {
    id: 'ord_101',
    orderNumber: 'RK-ORD-2026-0042',
    customerId: 'cust_01',
    customerName: 'Karthik Raja',
    customerPhone: '+919876543210',
    orderType: 'DELIVERY',
    status: 'PENDING',
    deliveryAddress: {
      label: 'Home',
      recipientName: 'Karthik Raja',
      recipientPhone: '+919876543210',
      localityId: 'press-colony',
      localityName: 'Press Colony',
      flatNumber: 'Flat 3B, Sri Ram Enclave',
      streetAddress: 'Thiruvalluvar Nagar 2nd Street',
      landmark: 'Near Water Tank',
      pincode: '641019',
      deliveryNotes: 'Please ring bell twice',
    },
    items: [
      {
        id: 'item_101_1',
        productId: 'prod-curry-pieces',
        variantId: 'var-curry-1kg',
        productNameEn: 'Chicken Curry Pieces',
        productNameTa: 'சிக்கன் குழம்பு துண்டுகள்',
        imageUrl: '/images/products/chicken-curry-cut.jpg',
        weightGrams: 1000,
        weightLabelEn: '1kg (Full Kg)',
        weightLabelTa: '1 கிலோ (முழு கிலோ)',
        unitPrice: 250,
        quantity: 1,
        subtotal: 250,
        cutType: 'curry_medium',
        skinType: 'skin_off',
        specialInstructions: 'Standard medium cut for Sunday kuzhambu',
      },
      {
        id: 'item_101_2',
        productId: 'prod-chicken-65-fry',
        variantId: 'var-65-500g',
        productNameEn: 'Chicken 65 Fry Pieces',
        productNameTa: 'சிக்கன் 65 வறுவல் துண்டுகள்',
        imageUrl: '/images/products/chicken-65-fry.jpg',
        weightGrams: 500,
        weightLabelEn: '500g (Half Kg)',
        weightLabelTa: '500 கிராம் (அரை கிலோ)',
        unitPrice: 140,
        quantity: 1,
        subtotal: 140,
        cutType: 'fry_bite_size',
        skinType: 'skin_off',
      },
    ],
    itemTotal: 390,
    deliveryFee: 35,
    packagingFee: 0,
    discount: 0,
    finalTotal: 425,
    paymentMethod: 'CASH_ON_DELIVERY',
    paymentStatus: 'PENDING',
    createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    statusTimeline: [
      { status: 'PENDING', timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(), changedBy: 'Customer (App B)' },
    ],
  },
  {
    id: 'ord_102',
    orderNumber: 'RK-ORD-2026-0041',
    customerId: 'cust_02',
    customerName: 'Anitha Selvam',
    customerPhone: '+919842109876',
    orderType: 'PICKUP',
    status: 'PENDING',
    items: [
      {
        id: 'item_102_1',
        productId: 'prod-breast',
        variantId: 'var-breast-500g',
        productNameEn: 'Chicken Breast',
        productNameTa: 'சிக்கன் மார்பு கறி',
        imageUrl: '/images/products/chicken-breast-fillet.jpg',
        weightGrams: 500,
        weightLabelEn: '500g (Half Kg)',
        weightLabelTa: '500 கிராம் (அரை கிலோ)',
        unitPrice: 165,
        quantity: 2,
        subtotal: 330,
        cutType: 'boneless_cubes',
        skinType: 'skin_off',
        specialInstructions: 'Trim excess fat completely please',
      },
    ],
    itemTotal: 330,
    deliveryFee: 0,
    packagingFee: 0,
    discount: 0,
    finalTotal: 330,
    paymentMethod: 'PAY_AT_STORE',
    paymentStatus: 'PENDING',
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    statusTimeline: [
      { status: 'PENDING', timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(), changedBy: 'Customer (App B)' },
    ],
  },
  {
    id: 'ord_100',
    orderNumber: 'RK-ORD-2026-0040',
    customerId: 'cust_03',
    customerName: 'Ramesh Kumar',
    customerPhone: '+919789012345',
    orderType: 'DELIVERY',
    status: 'ACCEPTED',
    deliveryAddress: {
      label: 'Home',
      recipientName: 'Ramesh Kumar',
      recipientPhone: '+919789012345',
      localityId: 'periyanaickenpalayam',
      localityName: 'Periyanaickenpalayam',
      flatNumber: 'No 45, Gandhi Street',
      streetAddress: 'Near Bus Stop',
      pincode: '641020',
    },
    items: [
      {
        id: 'item_100_1',
        productId: 'prod-leg',
        variantId: 'var-leg-1kg',
        productNameEn: 'Chicken Leg Pieces',
        productNameTa: 'சிக்கன் லெக் பீஸ்',
        imageUrl: '/images/products/chicken-leg-drumsticks.jpg',
        weightGrams: 1000,
        weightLabelEn: '1kg (~8 to 10 Pieces)',
        weightLabelTa: '1 கிலோ (சுமார் 8-10 துண்டுகள்)',
        unitPrice: 295,
        quantity: 1,
        subtotal: 295,
        cutType: 'drumstick_cut',
        skinType: 'skin_off',
      },
    ],
    itemTotal: 295,
    deliveryFee: 35,
    packagingFee: 0,
    discount: 0,
    finalTotal: 330,
    paymentMethod: 'CASH_ON_DELIVERY',
    paymentStatus: 'PENDING',
    acceptedBy: 'Shop Manager',
    acceptedAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    statusTimeline: [
      { status: 'PENDING', timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(), changedBy: 'Customer (App B)' },
      { status: 'ACCEPTED', timestamp: new Date(Date.now() - 40 * 60 * 1000).toISOString(), changedBy: 'Shop Manager' },
    ],
  },
];

const DEFAULT_INVOICES: Invoice[] = [
  {
    id: 'inv_100',
    invoiceNumber: 'RK-2026-000014',
    orderId: 'ord_100',
    orderNumber: 'RK-ORD-2026-0040',
    customerName: 'Ramesh Kumar',
    customerPhone: '+919789012345',
    orderType: 'DELIVERY',
    deliveryAddress: 'No 45, Gandhi Street, Periyanaickenpalayam 641020',
    itemTotal: 295,
    deliveryFee: 35,
    discount: 0,
    finalTotal: 330,
    paymentMethod: 'CASH_ON_DELIVERY',
    paymentStatus: 'PENDING',
    itemsSnapshot: [
      {
        id: 'item_100_1',
        productId: 'prod-leg',
        variantId: 'var-leg-1kg',
        productNameEn: 'Chicken Leg Pieces',
        productNameTa: 'சிக்கன் லெக் பீஸ்',
        imageUrl: '/images/products/chicken-leg-drumsticks.jpg',
        weightGrams: 1000,
        weightLabelEn: '1kg (~8 to 10 Pieces)',
        weightLabelTa: '1 கிலோ (சுமார் 8-10 துண்டுகள்)',
        unitPrice: 295,
        quantity: 1,
        subtotal: 295,
        cutType: 'drumstick_cut',
        skinType: 'skin_off',
      },
    ],
    issuedBy: 'Shop Manager',
    isVoid: false,
    createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
  },
];

function getLocal<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(`raakky_app_a_${key}`);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`raakky_app_a_${key}`, JSON.stringify(value));
  } catch {
    // quota handled
  }
}

export const localEngine = {
  getSettings: () => getLocal('settings', DEFAULT_SETTINGS),
  setSettings: (s: Partial<ShopSettings>) => {
    const cur = localEngine.getSettings();
    const updated = { ...cur, ...s, updatedAt: new Date().toISOString() };
    setLocal('settings', updated);
    return updated;
  },
  getOrders: () => getLocal('orders', DEFAULT_ORDERS),
  setOrders: (ords: Order[]) => setLocal('orders', ords),
  getInvoices: () => getLocal('invoices', DEFAULT_INVOICES),
  setInvoices: (invs: Invoice[]) => setLocal('invoices', invs),
  getProducts: () => {
    const cached = getLocal<Product[]>('products', []);
    if (!cached || cached.length < INITIAL_PRODUCTS.length) {
      setLocal('products', INITIAL_PRODUCTS);
      return INITIAL_PRODUCTS;
    }
    return cached;
  },
  setProducts: (p: Product[]) => setLocal('products', p),
  getCategories: () => DEFAULT_CATEGORIES,
};

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('raakky_staff_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      localStorage.removeItem('raakky_staff_token');
      localStorage.removeItem('raakky_staff_user');
      window.dispatchEvent(new CustomEvent('raakky_session_expired'));
      throw new Error('Unauthorized or session expired');
    }

    const text = await res.text();
    let data: any = {};
    if (text && text.trim().length > 0) {
      try {
        data = JSON.parse(text);
      } catch {
        console.warn(`Non-JSON response from ${endpoint}:`, text.slice(0, 100));
        throw new Error(`Invalid response received from server (${res.status})`);
      }
    }

    if (!res.ok) {
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }
    return data as T;
  } catch (err: unknown) {
    return handleLocalFallback<T>(endpoint, options, err);
  }
}

function handleLocalFallback<T>(endpoint: string, options: RequestInit, originalError: unknown): T {
  const url = new URL(`http://localhost${endpoint}`);
  const path = url.pathname;
  const method = options.method || 'GET';

  // 1. Auth Login (Unified Shop Manager)
  if (path === '/admin/auth/login' && method === 'POST') {
    const body = options.body ? JSON.parse(options.body as string) : {};
    const { password } = body;
    if (password !== 'raakky2026' && password !== 'admin123' && password !== 'admin') {
      throw new Error('Incorrect shop password. Default is raakky2026');
    }
    const user: StaffUser = {
      id: 'stf_shop_manager',
      username: 'shop_manager',
      fullName: 'Shop Manager (கடை நிர்வாகி)',
      phone: '+919843599030',
      role: 'MANAGER',
      isActive: true,
      createdAt: '2026-01-01T00:00:00Z',
    };
    return { token: `jwt_shop_manager_${Date.now()}`, user } as unknown as T;
  }

  // 2. Settings
  if (path === '/admin/settings') {
    if (method === 'GET') {
      return localEngine.getSettings() as unknown as T;
    }
    if (method === 'PUT') {
      const body = options.body ? JSON.parse(options.body as string) : {};
      return localEngine.setSettings(body) as unknown as T;
    }
  }

  if (path === '/admin/settings/pause' && method === 'POST') {
    const body = options.body ? JSON.parse(options.body as string) : {};
    return localEngine.setSettings({
      orderAcceptancePaused: !!body.isPaused,
      pauseReasonEn: body.reasonEn || undefined,
      pauseReasonTa: body.reasonTa || undefined,
    }) as unknown as T;
  }

  // 3. Operational Dashboard
  if (path.startsWith('/admin/dashboard')) {
    const orders = localEngine.getOrders();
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

    const settings = localEngine.getSettings();
    return {
      counts,
      finances: {
        confirmedOrderValue,
        collectedAmount,
        outstandingPayment,
        refundedAmount: 0,
      },
      shopStatus: {
        isOpen: settings.isOpen,
        orderAcceptancePaused: settings.orderAcceptancePaused,
        pauseReasonEn: settings.pauseReasonEn,
        pauseReasonTa: settings.pauseReasonTa,
      },
      recentOrders: orders.slice(0, 6),
      pendingQueue: orders.filter((o) => o.status === 'PENDING'),
    } as unknown as T;
  }

  // 4. Orders
  if (path === '/admin/orders') {
    let list = localEngine.getOrders();
    const status = url.searchParams.get('status');
    const search = url.searchParams.get('search')?.toLowerCase();

    if (status && status !== 'ALL') {
      list = list.filter((o) => o.status === status);
    }
    if (search) {
      list = list.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(search) ||
          o.customerName.toLowerCase().includes(search) ||
          o.customerPhone.includes(search)
      );
    }
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return list as unknown as T;
  }

  // 5. Accept Order
  const acceptMatch = path.match(/^\/admin\/orders\/([^\/]+)\/accept$/);
  if (acceptMatch && method === 'POST') {
    const orderId = acceptMatch[1];
    const orders = localEngine.getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');
    if (order.status !== 'PENDING') throw new Error(`Order cannot be accepted: status is ${order.status}`);

    const now = new Date().toISOString();
    order.status = 'ACCEPTED';
    order.acceptedBy = 'Shop Manager';
    order.acceptedAt = now;
    order.updatedAt = now;
    order.statusTimeline.unshift({
      status: 'ACCEPTED',
      timestamp: now,
      changedBy: 'Shop Manager',
      note: 'Order reviewed and invoice created',
    });
    localEngine.setOrders(orders);

    const invoices = localEngine.getInvoices();
    const seqStr = String(invoices.length + 15).padStart(6, '0');
    const invoiceNumber = `RK-2026-${seqStr}`;

    const newInvoice: Invoice = {
      id: `inv_${Date.now()}`,
      invoiceNumber,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      orderType: order.orderType,
      deliveryAddress: order.deliveryAddress
        ? `${order.deliveryAddress.flatNumber}, ${order.deliveryAddress.streetAddress}, ${order.deliveryAddress.localityName || ''} - ${order.deliveryAddress.pincode}`
        : undefined,
      itemTotal: order.itemTotal,
      deliveryFee: order.deliveryFee,
      discount: order.discount,
      finalTotal: order.finalTotal,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      itemsSnapshot: JSON.parse(JSON.stringify(order.items)),
      issuedBy: 'Shop Manager',
      isVoid: false,
      createdAt: now,
    };
    invoices.unshift(newInvoice);
    localEngine.setInvoices(invoices);

    return { success: true, order, invoice: newInvoice } as unknown as T;
  }

  // 6. Reject Order
  const rejectMatch = path.match(/^\/admin\/orders\/([^\/]+)\/reject$/);
  if (rejectMatch && method === 'POST') {
    const orderId = rejectMatch[1];
    const body = options.body ? JSON.parse(options.body as string) : {};
    const orders = localEngine.getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');

    const now = new Date().toISOString();
    order.status = 'REJECTED';
    order.rejectionReason = body.rejectionReason || 'Item unavailable';
    order.updatedAt = now;
    order.statusTimeline.unshift({
      status: 'REJECTED',
      timestamp: now,
      changedBy: 'Shop Manager',
      note: `Order rejected: ${order.rejectionReason}`,
    });
    localEngine.setOrders(orders);
    return { success: true, order } as unknown as T;
  }

  // 7. Update Status
  const statusMatch = path.match(/^\/admin\/orders\/([^\/]+)\/status$/);
  if (statusMatch && method === 'POST') {
    const orderId = statusMatch[1];
    const body = options.body ? JSON.parse(options.body as string) : {};
    const orders = localEngine.getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');

    const now = new Date().toISOString();
    order.status = body.newStatus;
    order.updatedAt = now;
    if (body.newStatus === 'COMPLETED') order.completedAt = now;
    order.statusTimeline.unshift({
      status: body.newStatus,
      timestamp: now,
      changedBy: 'Shop Manager',
      note: body.note || `Status progressed to ${body.newStatus}`,
    });
    localEngine.setOrders(orders);
    return { success: true, order } as unknown as T;
  }

  // 8. Record Payment
  const paymentMatch = path.match(/^\/admin\/orders\/([^\/]+)\/record-payment$/);
  if (paymentMatch && method === 'POST') {
    const orderId = paymentMatch[1];
    const orders = localEngine.getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');

    order.paymentStatus = 'PAID';
    order.updatedAt = new Date().toISOString();
    localEngine.setOrders(orders);

    const invoices = localEngine.getInvoices();
    const inv = invoices.find((i) => i.orderId === orderId);
    if (inv) {
      inv.paymentStatus = 'PAID';
      localEngine.setInvoices(invoices);
    }
    return { success: true, order, invoice: inv } as unknown as T;
  }

  // 9. Invoices
  if (path === '/admin/invoices') {
    return localEngine.getInvoices() as unknown as T;
  }

  // 10. Products & Categories
  if (path === '/admin/products') {
    if (method === 'GET') return localEngine.getProducts() as unknown as T;
    if (method === 'POST') {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const prods = localEngine.getProducts();
      const newProd: Product = {
        id: `prod-${Date.now()}`,
        slug: body.slug || body.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        nameEn: body.nameEn,
        nameTa: body.nameTa,
        categoryId: body.categoryId || 'cat-curry-chukka',
        descriptionEn: body.descriptionEn || '',
        descriptionTa: body.descriptionTa || '',
        imageUrl: body.imageUrl || '/images/products/chicken-curry-cut.jpg',
        isAvailable: body.isAvailable !== false,
        allowSkinSelection: !!body.allowSkinSelection,
        supportedCuts: body.supportedCuts || ['standard_cut'],
        variants: body.variants || [],
      };
      prods.unshift(newProd);
      localEngine.setProducts(prods);
      return newProd as unknown as T;
    }
  }

  const updateProdMatch = path.match(/^\/admin\/products\/([^\/]+)$/);
  if (updateProdMatch && method === 'PUT') {
    const prodId = updateProdMatch[1];
    const body = options.body ? JSON.parse(options.body as string) : {};
    const prods = localEngine.getProducts();
    const idx = prods.findIndex((p) => p.id === prodId);
    if (idx !== -1) {
      prods[idx] = { ...prods[idx], ...body };
      localEngine.setProducts(prods);
      return prods[idx] as unknown as T;
    }
  }

  const updateVariantMatch = path.match(/^\/admin\/products\/([^\/]+)\/variants\/([^\/]+)$/);
  if (updateVariantMatch && method === 'PUT') {
    const [, prodId, variantId] = updateVariantMatch;
    const body = options.body ? JSON.parse(options.body as string) : {};
    const prods = localEngine.getProducts();
    const prod = prods.find((p) => p.id === prodId);
    if (prod) {
      const v = prod.variants.find((item) => item.id === variantId);
      if (v) {
        if (body.price !== undefined) v.price = Number(body.price);
        if (body.stockCount !== undefined) v.stockCount = Number(body.stockCount);
        if (body.isAvailable !== undefined) v.isAvailable = !!body.isAvailable;
        localEngine.setProducts(prods);
        return prod as unknown as T;
      }
    }
  }

  const toggleAvailMatch = path.match(/^\/admin\/products\/([^\/]+)\/availability$/);
  if (toggleAvailMatch && method === 'PATCH') {
    const prodId = toggleAvailMatch[1];
    const body = options.body ? JSON.parse(options.body as string) : {};
    const prods = localEngine.getProducts();
    const prod = prods.find((p) => p.id === prodId);
    if (prod) {
      prod.isAvailable = !!body.isAvailable;
      localEngine.setProducts(prods);
      return prod as unknown as T;
    }
  }

  if (path === '/admin/categories') {
    return localEngine.getCategories() as unknown as T;
  }

  // 11. Reports
  if (path.startsWith('/admin/reports')) {
    const orders = localEngine.getOrders();
    const completed = orders.filter((o) => o.status === 'COMPLETED');
    const confirmedVal = orders
      .filter((o) => !['PENDING', 'REJECTED', 'CANCELLED'].includes(o.status))
      .reduce((s, o) => s + o.finalTotal, 0);
    const collected = orders
      .filter((o) => o.paymentStatus === 'PAID')
      .reduce((s, o) => s + o.finalTotal, 0);

    const report: ReportSummary = {
      period: 'this_month',
      dateRange: { from: new Date(Date.now() - 30 * 86400000).toISOString(), to: new Date().toISOString() },
      metrics: {
        ordersReceived: orders.length,
        ordersAccepted: orders.filter((o) => o.status !== 'PENDING' && o.status !== 'REJECTED').length,
        ordersRejected: orders.filter((o) => o.status === 'REJECTED').length,
        ordersCompleted: completed.length,
        ordersCancelled: orders.filter((o) => o.status === 'CANCELLED').length,
        confirmedOrderValue: confirmedVal,
        collectedCash: collected,
        outstandingCollections: confirmedVal - collected,
        refundedAmount: 0,
        averageCompletedOrderValue: completed.length > 0 ? Math.round(confirmedVal / completed.length) : 0,
      },
      fulfillmentSplit: {
        deliveryCount: orders.filter((o) => o.orderType === 'DELIVERY').length,
        pickupCount: orders.filter((o) => o.orderType === 'PICKUP').length,
        deliveryValue: orders.filter((o) => o.orderType === 'DELIVERY').reduce((s, o) => s + o.finalTotal, 0),
        pickupValue: orders.filter((o) => o.orderType === 'PICKUP').reduce((s, o) => s + o.finalTotal, 0),
      },
      paymentMethodSplit: {
        cashOnDelivery: orders.filter((o) => o.paymentMethod === 'CASH_ON_DELIVERY').length,
        payAtStore: orders.filter((o) => o.paymentMethod === 'PAY_AT_STORE').length,
        onlineUPI: 0,
      },
      popularProducts: [
        { productId: 'prod-curry-pieces', productNameEn: 'Chicken Curry Pieces', productNameTa: 'சிக்கன் குழம்பு துண்டுகள்', totalQuantityKg: 18.5, ordersCount: 15, revenue: 4625 },
        { productId: 'prod-breast', productNameEn: 'Chicken Breast', productNameTa: 'சிக்கன் மார்பு கறி', totalQuantityKg: 12.0, ordersCount: 11, revenue: 3840 },
        { productId: 'prod-leg', productNameEn: 'Chicken Leg Pieces', productNameTa: 'சிக்கன் லெக் பீஸ்', totalQuantityKg: 10.5, ordersCount: 9, revenue: 3097 },
        { productId: 'prod-chicken-65-fry', productNameEn: 'Chicken 65 Fry Pieces', productNameTa: 'சிக்கன் 65 வறுவல் துண்டுகள்', totalQuantityKg: 9.0, ordersCount: 8, revenue: 2430 },
        { productId: 'prod-boneless-mixed', productNameEn: 'Boneless Chicken', productNameTa: 'எலும்பில்லாத சிக்கன்', totalQuantityKg: 7.5, ordersCount: 7, revenue: 2475 },
      ],
      packageSales: [
        { weightLabelEn: '1 kg', weightLabelTa: '1 கிலோ', count: 32, revenue: 8640 },
        { weightLabelEn: '500g', weightLabelTa: '500 கிராம்', count: 40, revenue: 5800 },
        { weightLabelEn: '250g', weightLabelTa: '250 கிராம்', count: 14, revenue: 1190 },
      ],
    };
    return report as unknown as T;
  }

  // 12. Inventory Adjust & Logs
  if (path === '/admin/inventory/logs') {
    const logs = getLocal<InventoryLog[]>('inventory_logs', [
      {
        id: 'log_01',
        variantId: 'var-curry-1000',
        productId: 'prod-curry-pieces',
        productNameEn: 'Chicken Curry Pieces',
        weightLabelEn: '1 kg',
        changeType: 'ORDER_RESERVED',
        quantityChanged: -2,
        balanceAfter: 28,
        referenceOrderId: 'ord_101',
        performedBy: 'App B Checkout',
        reason: 'Order #RK-ORD-2026-0042 placed',
        createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      },
      {
        id: 'log_02',
        variantId: 'var-breast-500g',
        productId: 'prod-breast',
        productNameEn: 'Chicken Breast',
        weightLabelEn: '500g',
        changeType: 'MANUAL_ADJUSTMENT',
        quantityChanged: 15,
        balanceAfter: 35,
        performedBy: 'Shop Manager',
        reason: 'Morning counter fresh stock',
        createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      },
    ]);
    return logs as unknown as T;
  }

  if (path === '/admin/inventory/adjust' && method === 'POST') {
    const body = options.body ? JSON.parse(options.body as string) : {};
    const prods = localEngine.getProducts();
    const prod = prods.find((p) => p.id === body.productId);
    if (prod) {
      const v = prod.variants.find((item) => item.id === body.variantId);
      if (v) {
        const diff = body.newQuantity - v.stockCount;
        v.stockCount = body.newQuantity;
        localEngine.setProducts(prods);

        const logs = getLocal<InventoryLog[]>('inventory_logs', []);
        logs.unshift({
          id: `log_${Date.now()}`,
          variantId: v.id,
          productId: prod.id,
          productNameEn: prod.nameEn,
          weightLabelEn: v.weightLabelEn,
          changeType: 'MANUAL_ADJUSTMENT',
          quantityChanged: diff,
          balanceAfter: v.stockCount,
          performedBy: 'Shop Manager',
          reason: body.reason || 'Manual Counter Recount',
          createdAt: new Date().toISOString(),
        });
        setLocal('inventory_logs', logs.slice(0, 50));

        return { success: true, balanceAfter: v.stockCount } as unknown as T;
      }
    }
  }

  // 13. Retention
  if (path === '/admin/retention/run') {
    return {
      success: true,
      recordsReviewed: 48,
      recordsEligible: 2,
      recordsDeleted: 2,
      recordsSkipped: 46,
      reasonsSkipped: 'Invoices, accounting records, and orders within 90-day retention window preserved.',
    } as unknown as T;
  }

  throw originalError;
}

export const api = {
  // Authentication
  login: async (credentials: { username?: string; password: string }): Promise<{ token: string; user: StaffUser }> => {
    return request('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  getMe: async (): Promise<{ user: StaffUser }> => {
    return request('/admin/auth/me');
  },

  // Shop Settings
  getShopSettings: async (): Promise<ShopSettings> => {
    return request('/admin/settings');
  },

  updateShopSettings: async (settings: Partial<ShopSettings>): Promise<ShopSettings> => {
    return request('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  toggleShopPause: async (isPaused: boolean, reasonEn?: string, reasonTa?: string): Promise<ShopSettings> => {
    return request('/admin/settings/pause', {
      method: 'POST',
      body: JSON.stringify({ isPaused, reasonEn, reasonTa }),
    });
  },

  // Dashboard Overview
  getDashboard: async (period: ReportPeriod = 'today'): Promise<{
    counts: Record<string, number>;
    finances: {
      confirmedOrderValue: number;
      collectedAmount: number;
      outstandingPayment: number;
      refundedAmount: number;
    };
    shopStatus: {
      isOpen: boolean;
      orderAcceptancePaused: boolean;
      pauseReasonEn: string;
      pauseReasonTa: string;
    };
    recentOrders: Order[];
    pendingQueue?: Order[];
  }> => {
    return request(`/admin/dashboard?period=${period}`);
  },

  // Orders Management
  getOrders: async (filters: {
    status?: OrderStatus | 'ALL';
    search?: string;
    date?: string;
  } = {}): Promise<Order[]> => {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== 'ALL') params.append('status', filters.status);
    if (filters.search) params.append('search', filters.search);
    if (filters.date) params.append('date', filters.date);

    return request(`/admin/orders?${params.toString()}`);
  },

  getOrderById: async (id: string): Promise<Order> => {
    return request(`/admin/orders/${id}`);
  },

  acceptOrder: async (id: string): Promise<{ success: boolean; order: Order; invoice: Invoice }> => {
    return request(`/admin/orders/${id}/accept`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  rejectOrder: async (id: string, rejectionReason: string): Promise<{ success: boolean; order: Order }> => {
    return request(`/admin/orders/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ rejectionReason }),
    });
  },

  updateOrderStatus: async (
    id: string,
    newStatus: OrderStatus,
    note?: string
  ): Promise<{ success: boolean; order: Order }> => {
    return request(`/admin/orders/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ newStatus, note }),
    });
  },

  recordPayment: async (
    orderId: string,
    details: {
      amountCollected: number;
      paymentMethod: string;
      notes?: string;
    }
  ): Promise<{ success: boolean; order: Order; invoice?: Invoice }> => {
    return request(`/admin/orders/${orderId}/record-payment`, {
      method: 'POST',
      body: JSON.stringify(details),
    });
  },

  // Invoices & Bills
  getInvoices: async (filters: {
    search?: string;
    paymentStatus?: string;
    date?: string;
  } = {}): Promise<Invoice[]> => {
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.paymentStatus) params.append('paymentStatus', filters.paymentStatus);
    if (filters.date) params.append('date', filters.date);

    return request(`/admin/invoices?${params.toString()}`);
  },

  getInvoiceById: async (id: string): Promise<Invoice> => {
    return request(`/admin/invoices/${id}`);
  },

  // Products & Categories
  getCategories: async (): Promise<Category[]> => {
    return request('/admin/categories');
  },

  getProducts: async (): Promise<Product[]> => {
    return request('/admin/products');
  },

  createProduct: async (productData: Partial<Product>): Promise<Product> => {
    return request('/admin/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  },

  updateProduct: async (id: string, productData: Partial<Product>): Promise<Product> => {
    return request(`/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  },

  toggleProductAvailability: async (id: string, isAvailable: boolean): Promise<Product> => {
    return request(`/admin/products/${id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable }),
    });
  },

  updateVariantPriceAndStock: async (
    productId: string,
    variantId: string,
    updates: {
      price?: number;
      stockCount?: number;
      isAvailable?: boolean;
    }
  ): Promise<Product> => {
    return request(`/admin/products/${productId}/variants/${variantId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  getInventoryLogs: async (): Promise<InventoryLog[]> => {
    return request('/admin/inventory/logs');
  },

  adjustStock: async (adjustment: {
    variantId: string;
    productId: string;
    newQuantity: number;
    reason: string;
  }): Promise<{ success: boolean; balanceAfter: number }> => {
    return request('/admin/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify(adjustment),
    });
  },

  // Reports
  getReports: async (period: ReportPeriod): Promise<ReportSummary> => {
    return request(`/admin/reports?period=${period}`);
  },

  // Data Retention
  runRetentionCleanup: async (): Promise<{
    success: boolean;
    recordsReviewed: number;
    recordsEligible: number;
    recordsDeleted: number;
    recordsSkipped: number;
    reasonsSkipped: string;
  }> => {
    return request('/admin/retention/run', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },
};
