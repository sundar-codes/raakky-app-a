// CLOUDFLARE PAGES FUNCTIONS BACKEND ROUTER
// Shop Operations & Admin API for The Raakky Chicken (APP A)
import {
  buildCorsHeaders,
  errorResponse as buildErrorResponse,
  isOriginAllowed,
  jsonResponse as buildJsonResponse,
  type AppAEnv,
} from '../_lib/cors.ts';
import {
  AdminAuthError,
  hashPasswordPbkdf2,
  signAdminJwt,
  verifyAdminRequest,
} from '../_lib/authJwt.ts';
import {
  AdminApiError,
  acceptOrderD1,
  adjustInventoryD1,
  changeStaffPasswordD1,
  createStaffSessionD1,
  getDashboardD1,
  getInvoiceByIdD1,
  getOrderByIdD1,
  getReportsD1,
  getSettingsD1,
  getStaffByIdD1,
  listCatalogD1,
  listCustomersD1,
  listInventoryLogsD1,
  listInvoicesD1,
  listOrdersD1,
  listStaffSessionsD1,
  logAuditD1,
  mapStaffRow,
  recordOrderPaymentD1,
  rejectOrderD1,
  revokeStaffSessionD1,
  sanitizeDeviceLabel,
  updateOrderStatusD1,
  updateSettingsD1,
  verifyAndTouchSessionD1,
  verifyStaffCredentialsD1,
  type D1Database,
} from '../_lib/d1Admin.ts';

type Env = AppAEnv;

async function safeJson(request: Request): Promise<any> {
  try {
    const text = await request.text();
    return text && text.trim().length > 0 ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

// Memory fallback store when D1 binding is not attached (e.g. local test or standalone dev)
const memoryStore = {
  settings: {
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
  },
  categories: [
    {
      id: 'cat_curry_fry',
      slug: 'curry-fry-cuts',
      nameEn: 'Curry & Fry Cuts',
      nameTa: 'குழம்பு & வறுவல் துண்டுகள்',
      descriptionEn: 'Everyday fresh broiler chicken cuts',
      descriptionTa: 'தினசரி புதிய பிராய்லர் சிக்கன் வெட்டுக்கள்',
      iconName: 'knife',
      displayOrder: 1,
    },
    {
      id: 'cat_special',
      slug: 'special-cuts',
      nameEn: 'Special & Boneless',
      nameTa: 'ஸ்பெஷல் & எலும்பில்லாதவை',
      descriptionEn: 'Clean trimmed fillets and boneless cuts',
      descriptionTa: 'சுத்தமான எலும்பில்லாத கறி துண்டுகள்',
      iconName: 'drumstick',
      displayOrder: 2,
    },
    {
      id: 'cat_specialty',
      slug: 'specialty-organs',
      nameEn: 'Specialty Cuts',
      nameTa: 'ஸ்பெஷாலிட்டி துண்டுகள்',
      descriptionEn: 'Fresh liver, feet and soup cuts',
      descriptionTa: 'புதிய ஈரல் மற்றும் கால் துண்டுகள்',
      iconName: 'soup',
      displayOrder: 3,
    },
  ],
  products: [
    {
      id: 'prod_breast',
      categoryId: 'cat_special',
      categoryNameEn: 'Special & Boneless',
      categoryNameTa: 'ஸ்பெஷல் & எலும்பில்லாதவை',
      slug: 'chicken-breast',
      nameEn: 'Chicken Breast',
      nameTa: 'சிக்கன் பிரஸ்ட் (மார்புக்கறி)',
      shortDescEn: 'Lean and tender broiler breast cut',
      shortDescTa: 'மென்மையான மற்றும் கொழுப்பில்லாத மார்புக்கறி',
      descriptionEn: 'Freshly trimmed broiler breast fillet. Rich in protein, tender, and ideal for quick grills, boiling, or protein diets.',
      descriptionTa: 'புதிய பிராய்லர் மார்புக்கறி. அதிக புரதச்சத்து நிறைந்தது.',
      imageUrl: '/images/products/chicken-breast-fillet.jpg',
      isAvailable: true,
      isFeatured: true,
      isPopular: true,
      allowSkinSelection: false,
      supportedCuts: ['boneless_cubes', 'fillet_whole'],
      displayOrder: 1,
      variants: [
        { id: 'var_breast_250', productId: 'prod_breast', weightGrams: 250, weightLabelEn: '250g', weightLabelTa: '250 கிராம்', price: 85, isAvailable: true, stockCount: 40, lowStockThreshold: 10 },
        { id: 'var_breast_500', productId: 'prod_breast', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 160, isAvailable: true, stockCount: 35, lowStockThreshold: 10 },
        { id: 'var_breast_1000', productId: 'prod_breast', weightGrams: 1000, weightLabelEn: '1 kg', weightLabelTa: '1 கிலோ', price: 310, isAvailable: true, stockCount: 25, lowStockThreshold: 5 },
        { id: 'var_breast_2000', productId: 'prod_breast', weightGrams: 2000, weightLabelEn: '2 kg', weightLabelTa: '2 கிலோ', price: 610, isAvailable: true, stockCount: 15, lowStockThreshold: 3 },
      ],
    },
    {
      id: 'prod_chukka',
      categoryId: 'cat_curry_fry',
      categoryNameEn: 'Curry & Fry Cuts',
      categoryNameTa: 'குழம்பு & வறுவல் துண்டுகள்',
      slug: 'chicken-chukka',
      nameEn: 'Chicken Chukka Pieces',
      nameTa: 'சிக்கன் சுக்கா துண்டுகள்',
      shortDescEn: 'Bite-sized pieces cut for fast dry roasting',
      shortDescTa: 'விரைவாக வதக்க ஏற்ற சிறிய துண்டுகள்',
      descriptionEn: 'Specially cut broiler chicken for South Indian style chukka and pepper fry. Small uniform cuts absorb spices quickly.',
      descriptionTa: 'சுக்கா மற்றும் மிளகு வறுவலுக்கு ஏற்ற சிறிய துண்டுகள்.',
      imageUrl: '/images/products/chicken-65-fry.jpg',
      isAvailable: true,
      isFeatured: false,
      isPopular: true,
      allowSkinSelection: false,
      supportedCuts: ['chukka_cut'],
      displayOrder: 2,
      variants: [
        { id: 'var_chukka_500', productId: 'prod_chukka', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 135, isAvailable: true, stockCount: 35, lowStockThreshold: 10 },
        { id: 'var_chukka_1000', productId: 'prod_chukka', weightGrams: 1000, weightLabelEn: '1 kg', weightLabelTa: '1 கிலோ', price: 260, isAvailable: true, stockCount: 30, lowStockThreshold: 8 },
      ],
    },
    {
      id: 'prod_leg',
      categoryId: 'cat_curry_fry',
      categoryNameEn: 'Curry & Fry Cuts',
      categoryNameTa: 'குழம்பு & வறுவல் துண்டுகள்',
      slug: 'chicken-leg-pieces',
      nameEn: 'Chicken Leg Pieces',
      nameTa: 'சிக்கன் லெக் பீஸ் (கால் துண்டுகள்)',
      shortDescEn: 'Juicy broiler drumsticks',
      shortDescTa: 'சுவையான பிராய்லர் முழங்கால் துண்டுகள்',
      descriptionEn: 'Fresh broiler drumsticks with natural bone-in tenderness. Perfect for roasting, biryani, or tandoori preparation.',
      descriptionTa: 'பிரியாணி மற்றும் வறுவலுக்கு ஏற்ற சுவையான பிராய்லர் லெக் பீஸ்.',
      imageUrl: '/images/products/chicken-leg-drumsticks.jpg',
      isAvailable: true,
      isFeatured: true,
      isPopular: true,
      allowSkinSelection: false,
      supportedCuts: ['drumstick_cut'],
      displayOrder: 3,
      variants: [
        { id: 'var_leg_500', productId: 'prod_leg', weightGrams: 500, weightLabelEn: '500g (Approx 4 pcs)', weightLabelTa: '500 கிராம் (சுமார் 4 துண்டுகள்)', price: 150, isAvailable: true, stockCount: 25, lowStockThreshold: 6 },
        { id: 'var_leg_1000', productId: 'prod_leg', weightGrams: 1000, weightLabelEn: '1 kg (Approx 8 pcs)', weightLabelTa: '1 கிலோ (சுமார் 8 துண்டுகள்)', price: 290, isAvailable: true, stockCount: 20, lowStockThreshold: 5 },
      ],
    },
    {
      id: 'prod_wings',
      categoryId: 'cat_curry_fry',
      categoryNameEn: 'Curry & Fry Cuts',
      categoryNameTa: 'குழம்பு & வறுவல் துண்டுகள்',
      slug: 'chicken-wings',
      nameEn: 'Chicken Wings',
      nameTa: 'சிக்கன் இறக்கைகள் (விங்க்ஸ்)',
      shortDescEn: 'Crispy and juicy chicken wing cuts',
      shortDescTa: 'மொறுமொறுப்பான மற்றும் சுவையான விங்க்ஸ்',
      descriptionEn: 'Trimmed broiler chicken wings, freshly separated and washed upon request.',
      descriptionTa: 'சுத்தப்படுத்தப்பட்ட புதிய சிக்கன் விங்க்ஸ்.',
      imageUrl: '/images/products/chicken-wings.jpg',
      isAvailable: true,
      isFeatured: false,
      isPopular: false,
      allowSkinSelection: false,
      supportedCuts: ['wings_cut'],
      displayOrder: 4,
      variants: [
        { id: 'var_wings_500', productId: 'prod_wings', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 120, isAvailable: true, stockCount: 25, lowStockThreshold: 5 },
        { id: 'var_wings_1000', productId: 'prod_wings', weightGrams: 1000, weightLabelEn: '1 kg', weightLabelTa: '1 கிலோ', price: 230, isAvailable: true, stockCount: 15, lowStockThreshold: 4 },
      ],
    },
    {
      id: 'prod_thigh',
      categoryId: 'cat_curry_fry',
      categoryNameEn: 'Curry & Fry Cuts',
      categoryNameTa: 'குழம்பு & வறுவல் துண்டுகள்',
      slug: 'chicken-thigh',
      nameEn: 'Chicken Thigh',
      nameTa: 'சிக்கன் தொடைக்கறி',
      shortDescEn: 'Tender and flavourful dark meat cuts',
      shortDescTa: 'அதிக சுவையுடைய தொடைக்கறி துண்டுகள்',
      descriptionEn: 'Juicy broiler thigh portions. Remains succulent even in slow cooked curries and gravies.',
      descriptionTa: 'குழம்புகளுக்கு ஏற்ற சுவையான தொடைக்கறி துண்டுகள்.',
      imageUrl: '/images/products/chicken-thigh-quarters.jpg',
      isAvailable: true,
      isFeatured: false,
      isPopular: false,
      allowSkinSelection: false,
      supportedCuts: ['thigh_cut'],
      displayOrder: 5,
      variants: [
        { id: 'var_thigh_500', productId: 'prod_thigh', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 140, isAvailable: true, stockCount: 20, lowStockThreshold: 5 },
        { id: 'var_thigh_1000', productId: 'prod_thigh', weightGrams: 1000, weightLabelEn: '1 kg', weightLabelTa: '1 கிலோ', price: 270, isAvailable: true, stockCount: 15, lowStockThreshold: 4 },
      ],
    },
    {
      id: 'prod_boneless',
      categoryId: 'cat_special',
      categoryNameEn: 'Special & Boneless',
      categoryNameTa: 'ஸ்பெஷல் & எலும்பில்லாதவை',
      slug: 'boneless-chicken',
      nameEn: 'Boneless Chicken',
      nameTa: 'எலும்பில்லாத சிக்கன் (போன்லெஸ்)',
      shortDescEn: '100% boneless cubes cut fresh',
      shortDescTa: '100% எலும்பு நீக்கப்பட்ட புதிய துண்டுகள்',
      descriptionEn: 'Fresh broiler boneless cubes expertly cut for gravies, 65, and stir-fries. Zero waste weight.',
      descriptionTa: 'எலும்பு நீக்கப்பட்ட புதிய சுத்தமான சிக்கன் க்யூப்ஸ்.',
      imageUrl: '/images/products/chicken-boneless-cubes.jpg',
      isAvailable: true,
      isFeatured: true,
      isPopular: true,
      allowSkinSelection: false,
      supportedCuts: ['boneless_cubes'],
      displayOrder: 6,
      variants: [
        { id: 'var_bone_250', productId: 'prod_boneless', weightGrams: 250, weightLabelEn: '250g', weightLabelTa: '250 கிராம்', price: 90, isAvailable: true, stockCount: 30, lowStockThreshold: 8 },
        { id: 'var_bone_500', productId: 'prod_boneless', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 170, isAvailable: true, stockCount: 30, lowStockThreshold: 8 },
        { id: 'var_bone_1000', productId: 'prod_boneless', weightGrams: 1000, weightLabelEn: '1 kg', weightLabelTa: '1 கிலோ', price: 330, isAvailable: true, stockCount: 20, lowStockThreshold: 5 },
        { id: 'var_bone_2000', productId: 'prod_boneless', weightGrams: 2000, weightLabelEn: '2 kg', weightLabelTa: '2 கிலோ', price: 650, isAvailable: true, stockCount: 10, lowStockThreshold: 3 },
      ],
    },
    {
      id: 'prod_with_bone',
      categoryId: 'cat_curry_fry',
      categoryNameEn: 'Curry & Fry Cuts',
      categoryNameTa: 'குழம்பு & வறுவல் துண்டுகள்',
      slug: 'chicken-with-bone',
      nameEn: 'Chicken With Bone',
      nameTa: 'எலும்புடன் கூடிய சிக்கன்',
      shortDescEn: 'Traditional bone-in pieces with skin selection',
      shortDescTa: 'பாரம்பரிய எலும்புடன் கூடிய துண்டுகள்',
      descriptionEn: 'Classic bone-in broiler chicken cuts for flavorful curries. Skin-on or skinless options configurable.',
      descriptionTa: 'சுவையான நாட்டு வகை போன்ற பாரம்பரிய எலும்புடன் கூடிய துண்டுகள்.',
      imageUrl: '/images/products/chicken-curry.jpg',
      isAvailable: true,
      isFeatured: false,
      isPopular: true,
      allowSkinSelection: true,
      supportedCuts: ['curry_medium', 'curry_small'],
      displayOrder: 7,
      variants: [
        { id: 'var_wb_500', productId: 'prod_with_bone', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 125, isAvailable: true, stockCount: 40, lowStockThreshold: 10 },
        { id: 'var_wb_1000', productId: 'prod_with_bone', weightGrams: 1000, weightLabelEn: '1 kg', weightLabelTa: '1 கிலோ', price: 240, isAvailable: true, stockCount: 30, lowStockThreshold: 8 },
        { id: 'var_wb_2000', productId: 'prod_with_bone', weightGrams: 2000, weightLabelEn: '2 kg', weightLabelTa: '2 கிலோ', price: 470, isAvailable: true, stockCount: 15, lowStockThreshold: 5 },
      ],
    },
    {
      id: 'prod_fry_pieces',
      categoryId: 'cat_curry_fry',
      categoryNameEn: 'Curry & Fry Cuts',
      categoryNameTa: 'குழம்பு & வறுவல் துண்டுகள்',
      slug: 'chicken-65-fry-pieces',
      nameEn: 'Chicken 65 Fry Pieces',
      nameTa: 'சிக்கன் 65 வறுவல் துண்டுகள் (மசாலா இல்லாதது)',
      shortDescEn: 'Fresh plain fry-cut pieces ready for home masala',
      shortDescTa: 'வீட்டு மசாலா சேர்த்து வறுக்க ஏற்ற சிறிய துண்டுகள்',
      descriptionEn: 'Fresh broiler chicken cut cleanly into bite-size pieces. Plain meat only, no seasoning or marinade added.',
      descriptionTa: 'மசாலா சேர்க்கப்படாத சுத்தமான பிராய்லர் வறுவல் துண்டுகள்.',
      imageUrl: '/images/products/chicken-65-fry.jpg',
      isAvailable: true,
      isFeatured: true,
      isPopular: true,
      allowSkinSelection: false,
      supportedCuts: ['fry_bite_size'],
      displayOrder: 8,
      variants: [
        { id: 'var_fry_500', productId: 'prod_fry_pieces', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 140, isAvailable: true, stockCount: 40, lowStockThreshold: 10 },
        { id: 'var_fry_1000', productId: 'prod_fry_pieces', weightGrams: 1000, weightLabelEn: '1 kg', weightLabelTa: '1 கிலோ', price: 270, isAvailable: true, stockCount: 30, lowStockThreshold: 8 },
      ],
    },
    {
      id: 'prod_curry_cut',
      categoryId: 'cat_curry_fry',
      categoryNameEn: 'Curry & Fry Cuts',
      categoryNameTa: 'குழம்பு & வறுவல் துண்டுகள்',
      slug: 'chicken-curry-pieces',
      nameEn: 'Chicken Curry Pieces',
      nameTa: 'சிக்கன் குழம்பு துண்டுகள்',
      shortDescEn: 'Standard medium pieces for family gravies',
      shortDescTa: 'குடும்ப குழம்புகளுக்கு ஏற்ற சரியான அளவு துண்டுகள்',
      descriptionEn: 'Freshly cut balanced mix of bone and meat pieces designed for traditional Tamil Nadu chicken kuzhambu.',
      descriptionTa: 'தமிழ்நாடு நாட்டு குழம்புகளுக்கு ஏற்ற சரியான கலவை துண்டுகள்.',
      imageUrl: '/images/products/chicken-curry-cut.jpg',
      isAvailable: true,
      isFeatured: false,
      isPopular: true,
      allowSkinSelection: false,
      supportedCuts: ['curry_medium', 'curry_small'],
      displayOrder: 9,
      variants: [
        { id: 'var_curry_500', productId: 'prod_curry_cut', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 130, isAvailable: true, stockCount: 50, lowStockThreshold: 15 },
        { id: 'var_curry_1000', productId: 'prod_curry_cut', weightGrams: 1000, weightLabelEn: '1 kg', weightLabelTa: '1 கிலோ', price: 250, isAvailable: true, stockCount: 45, lowStockThreshold: 10 },
        { id: 'var_curry_2000', productId: 'prod_curry_cut', weightGrams: 2000, weightLabelEn: '2 kg', weightLabelTa: '2 கிலோ', price: 490, isAvailable: true, stockCount: 20, lowStockThreshold: 5 },
      ],
    },
    {
      id: 'prod_liver',
      categoryId: 'cat_specialty',
      categoryNameEn: 'Specialty Cuts',
      categoryNameTa: 'ஸ்பெஷாலிட்டி துண்டுகள்',
      slug: 'chicken-liver',
      nameEn: 'Chicken Liver',
      nameTa: 'சிக்கன் ஈரல்',
      shortDescEn: 'Fresh cleaned broiler liver',
      shortDescTa: 'சுத்தமான புதிய பிராய்லர் ஈரல்',
      descriptionEn: 'Fresh broiler liver, rich in iron and nutrients. Thoroughly cleaned and prepared upon order.',
      descriptionTa: 'புதிய சுத்தமான பிராய்லர் ஈரல்.',
      imageUrl: '/images/products/chicken-liver.jpg',
      isAvailable: true,
      isFeatured: false,
      isPopular: false,
      allowSkinSelection: false,
      supportedCuts: ['standard_cut'],
      displayOrder: 10,
      variants: [
        { id: 'var_liver_250', productId: 'prod_liver', weightGrams: 250, weightLabelEn: '250g', weightLabelTa: '250 கிராம்', price: 60, isAvailable: true, stockCount: 15, lowStockThreshold: 4 },
        { id: 'var_liver_500', productId: 'prod_liver', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 110, isAvailable: true, stockCount: 15, lowStockThreshold: 4 },
      ],
    },
    {
      id: 'prod_feet',
      categoryId: 'cat_specialty',
      categoryNameEn: 'Specialty Cuts',
      categoryNameTa: 'ஸ்பெஷாலிட்டி துண்டுகள்',
      slug: 'chicken-feet',
      nameEn: 'Chicken Feet',
      nameTa: 'சிக்கன் கால் துண்டுகள் (சூப்)',
      shortDescEn: 'Cleaned and prepped for collagen soup',
      shortDescTa: 'சூப் மற்றும் ரசத்திற்கு ஏற்ற சுத்தப்படுத்திய கால்கள்',
      descriptionEn: 'Cleaned and nail-trimmed broiler chicken feet, popular for hearty collagen soups and broths.',
      descriptionTa: 'சூப் மற்றும் ரசத்திற்கு ஏற்ற நகம் நீக்கப்பட்ட சுத்தமான கால்கள்.',
      imageUrl: '/images/products/chicken-feet.jpg',
      isAvailable: true,
      isFeatured: false,
      isPopular: false,
      allowSkinSelection: false,
      supportedCuts: ['standard_cut'],
      displayOrder: 11,
      variants: [
        { id: 'var_feet_500', productId: 'prod_feet', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 80, isAvailable: true, stockCount: 10, lowStockThreshold: 3 },
      ],
    },
    {
      id: 'prod_biryani_cut',
      categoryId: 'cat_curry_fry',
      categoryNameEn: 'Curry & Fry Cuts',
      categoryNameTa: 'குழம்பு & வறுவல் துண்டுகள்',
      slug: 'chicken-biryani-cut',
      nameEn: 'Chicken Biryani Cut (Large Cuts)',
      nameTa: 'சிக்கன் பிரியாணி கட் (பெரிய துண்டுகள்)',
      shortDescEn: 'Large, succulent bone-in cuts specially portioned for authentic biryani.',
      shortDescTa: 'பிரியாணிக்கு ஏற்ற பெரிய அளவிலான எலும்புடன் கூடிய துண்டுகள்.',
      descriptionEn: 'Generously sized broiler chicken cuts on the bone. Larger piece sizes retain juices and remain tender during slow dum cooking.',
      descriptionTa: 'பிரியாணிக்கு ஏற்றவாறு பெரிய அளவில் வெட்டப்பட்ட துண்டுகள். தம் போடும்போது மென்மையாக வேகும்.',
      imageUrl: '/images/products/chicken-curry.jpg',
      isAvailable: true,
      isFeatured: true,
      isPopular: true,
      allowSkinSelection: true,
      supportedCuts: ['biryani_large'],
      displayOrder: 12,
      variants: [
        { id: 'var_biryani_500', productId: 'prod_biryani_cut', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 140, isAvailable: true, stockCount: 30, lowStockThreshold: 5 },
        { id: 'var_biryani_1000', productId: 'prod_biryani_cut', weightGrams: 1000, weightLabelEn: '1 kg', weightLabelTa: '1 கிலோ', price: 270, isAvailable: true, stockCount: 25, lowStockThreshold: 5 },
      ],
    },
    {
      id: 'prod_lollipop',
      categoryId: 'cat_special',
      categoryNameEn: 'Special & Boneless',
      categoryNameTa: 'ஸ்பெஷல் & எலும்பில்லாதவை',
      slug: 'chicken-lollipop',
      nameEn: 'Chicken Lollipop Cut',
      nameTa: 'சிக்கன் லாலிபாப் கட்',
      shortDescEn: 'Frenched chicken winglets expertly cut and pushed into clean lollipops.',
      shortDescTa: 'கைப்பிடி போன்ற எலும்புடன் கூடிய பிரெஷ் சிக்கன் லாலிபாப்.',
      descriptionEn: 'Fresh broiler chicken winglets frenched by hand into convenient lollipop shapes. Plain fresh meat, ready for battering.',
      descriptionTa: 'சுத்தமாக வடித்து வெட்டப்பட்ட பிராய்லர் லாலிபாப் துண்டுகள். மசாலா சேர்க்கப்படாத சுத்தமான கறி.',
      imageUrl: '/images/products/chicken-lollipop.jpg',
      isAvailable: true,
      isFeatured: false,
      isPopular: true,
      allowSkinSelection: false,
      supportedCuts: ['lollipop_cut'],
      displayOrder: 13,
      variants: [
        { id: 'var_lollipop_500', productId: 'prod_lollipop', weightGrams: 500, weightLabelEn: '500g (Approx 8-10 pcs)', weightLabelTa: '500 கிராம் (சுமார் 8-10 துண்டுகள்)', price: 175, isAvailable: true, stockCount: 20, lowStockThreshold: 4 },
      ],
    },
    {
      id: 'prod_keema',
      categoryId: 'cat_special',
      categoryNameEn: 'Special & Boneless',
      categoryNameTa: 'ஸ்பெஷல் & எலும்பில்லாதவை',
      slug: 'fresh-chicken-keema',
      nameEn: 'Fresh Chicken Keema (Mince)',
      nameTa: 'சிக்கன் கொத்துக்கறி (கீமா)',
      shortDescEn: '100% boneless breast and thigh mince. Zero gristle, ground fresh on order.',
      shortDescTa: '100% எலும்பில்லாத புதிய சிக்கன் கொத்துக்கறி.',
      descriptionEn: 'Fresh broiler breast and thigh meat ground clean to order. Ideal for chicken kola urundai, samosas, and keema curry.',
      descriptionTa: 'ஆர்டருக்கு ஏற்ப புதிதாக கொத்தப்படும் எலும்பில்லாத சுத்தமான சிக்கன் கீமா.',
      imageUrl: '/images/products/chicken-keema.jpg',
      isAvailable: true,
      isFeatured: false,
      isPopular: true,
      allowSkinSelection: false,
      supportedCuts: ['keema_mince'],
      displayOrder: 14,
      variants: [
        { id: 'var_keema_500', productId: 'prod_keema', weightGrams: 500, weightLabelEn: '500g', weightLabelTa: '500 கிராம்', price: 180, isAvailable: true, stockCount: 25, lowStockThreshold: 5 },
      ],
    },
  ],
  invoiceSeq: 14,
  orders: [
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
          productId: 'prod_curry_cut',
          variantId: 'var_curry_1000',
          productNameEn: 'Chicken Curry Pieces',
          productNameTa: 'சிக்கன் குழம்பு துண்டுகள்',
          imageUrl: '/images/products/chicken-curry-cut.jpg',
          weightGrams: 1000,
          weightLabelEn: '1 kg',
          weightLabelTa: '1 கிலோ',
          unitPrice: 250,
          quantity: 1,
          subtotal: 250,
          cutType: 'curry_medium',
          skinType: 'skin_off',
          specialInstructions: 'Standard curry cut for family gravy',
        },
        {
          id: 'item_101_2',
          productId: 'prod_fry_pieces',
          variantId: 'var_fry_500',
          productNameEn: 'Chicken 65 Fry Pieces',
          productNameTa: 'சிக்கன் 65 வறுவல் துண்டுகள் (மசாலா இல்லாதது)',
          imageUrl: '/images/products/chicken-65-fry.jpg',
          weightGrams: 500,
          weightLabelEn: '500g',
          weightLabelTa: '500 கிராம்',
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
          productId: 'prod_breast',
          variantId: 'var_breast_500',
          productNameEn: 'Chicken Breast',
          productNameTa: 'சிக்கன் பிரஸ்ட் (மார்புக்கறி)',
          imageUrl: '/images/products/chicken-breast-fillet.jpg',
          weightGrams: 500,
          weightLabelEn: '500g',
          weightLabelTa: '500 கிராம்',
          unitPrice: 160,
          quantity: 2,
          subtotal: 320,
          cutType: 'boneless_cubes',
          skinType: 'skin_off',
          specialInstructions: 'Trim excess fat completely please',
        },
      ],
      itemTotal: 320,
      deliveryFee: 0,
      packagingFee: 0,
      discount: 0,
      finalTotal: 320,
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
          productId: 'prod_leg',
          variantId: 'var_leg_1000',
          productNameEn: 'Chicken Leg Pieces',
          productNameTa: 'சிக்கன் லெக் பீஸ் (கால் துண்டுகள்)',
          imageUrl: '/images/products/chicken-leg-drumsticks.jpg',
          weightGrams: 1000,
          weightLabelEn: '1 kg (Approx 8 pcs)',
          weightLabelTa: '1 கிலோ (சுமார் 8 துண்டுகள்)',
          unitPrice: 290,
          quantity: 1,
          subtotal: 290,
          cutType: 'drumstick_cut',
          skinType: 'skin_off',
        },
      ],
      itemTotal: 290,
      deliveryFee: 35,
      packagingFee: 0,
      discount: 0,
      finalTotal: 325,
      paymentMethod: 'CASH_ON_DELIVERY',
      paymentStatus: 'PENDING',
      acceptedBy: 'Murugan (Staff)',
      acceptedAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
      createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
      statusTimeline: [
        { status: 'PENDING', timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(), changedBy: 'Customer (App B)' },
        { status: 'ACCEPTED', timestamp: new Date(Date.now() - 40 * 60 * 1000).toISOString(), changedBy: 'Murugan (Staff)' },
      ],
    },
  ] as any[],
  invoices: [
    {
      id: 'inv_100',
      invoiceNumber: 'RK-2026-000014',
      orderId: 'ord_100',
      orderNumber: 'RK-ORD-2026-0040',
      customerName: 'Ramesh Kumar',
      customerPhone: '+919789012345',
      orderType: 'DELIVERY',
      deliveryAddress: 'No 45, Gandhi Street, Periyanaickenpalayam 641020',
      itemTotal: 290,
      deliveryFee: 35,
      discount: 0,
      finalTotal: 325,
      paymentMethod: 'CASH_ON_DELIVERY',
      paymentStatus: 'PENDING',
      itemsSnapshot: [
        {
          id: 'item_100_1',
          productId: 'prod_leg',
          variantId: 'var_leg_1000',
          productNameEn: 'Chicken Leg Pieces',
          productNameTa: 'சிக்கன் லெக் பீஸ் (கால் துண்டுகள்)',
          imageUrl: '/images/products/chicken-leg-drumsticks.jpg',
          weightGrams: 1000,
          weightLabelEn: '1 kg (Approx 8 pcs)',
          weightLabelTa: '1 கிலோ (சுமார் 8 துண்டுகள்)',
          unitPrice: 290,
          quantity: 1,
          subtotal: 290,
          cutType: 'drumstick_cut',
          skinType: 'skin_off',
        },
      ],
      issuedBy: 'Murugan (Staff)',
      isVoid: false,
      createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    },
  ] as any[],
  staff: [
    { id: 'stf_shop_shared', username: 'raakky', phone: '+919843599030', fullName: 'Raakky Shop Counter', role: 'OWNER', isActive: true, createdAt: '2026-01-01T00:00:00Z' },
    { id: 'stf_owner', username: 'owner', phone: '+919843599030', fullName: 'Sundar (Shop Owner)', role: 'OWNER', isActive: true, createdAt: '2026-01-01T00:00:00Z' },
    { id: 'stf_manager', username: 'manager', phone: '+919843599031', fullName: 'Raakky Operations', role: 'MANAGER', isActive: true, createdAt: '2026-01-01T00:00:00Z' },
  ],
  inventoryLogs: [
    {
      id: 'invlog_1',
      variantId: 'var_leg_1000',
      productId: 'prod_leg',
      productNameEn: 'Chicken Leg Pieces',
      weightLabelEn: '1 kg (Approx 8 pcs)',
      changeType: 'ORDER_RESERVED',
      quantityChanged: -1,
      balanceAfter: 20,
      referenceOrderId: 'ord_100',
      performedBy: 'Murugan (Staff)',
      reason: 'Order RK-ORD-2026-0040 accepted',
      createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    },
  ] as any[],
  customers: [
    {
      id: 'cust_01',
      phone: '+919876543210',
      name: 'Karthik Raja',
      isPhoneVerified: true,
      totalOrdersCompleted: 4,
      totalSpent: 1650.0,
      lastOrderDate: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
      addresses: [
        {
          label: 'Home',
          recipientName: 'Karthik Raja',
          recipientPhone: '+919876543210',
          localityId: 'press-colony',
          localityName: 'Press Colony',
          flatNumber: 'Flat 3B, Sri Ram Enclave',
          streetAddress: 'Thiruvalluvar Nagar 2nd Street',
          landmark: 'Near Water Tank',
          pincode: '641019',
        },
      ],
      createdAt: '2026-02-10T10:00:00Z',
    },
    {
      id: 'cust_02',
      phone: '+919842109876',
      name: 'Anitha Selvam',
      isPhoneVerified: true,
      totalOrdersCompleted: 2,
      totalSpent: 640.0,
      lastOrderDate: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      addresses: [],
      createdAt: '2026-03-01T14:30:00Z',
    },
    {
      id: 'cust_03',
      phone: '+919789012345',
      name: 'Ramesh Kumar',
      isPhoneVerified: true,
      totalOrdersCompleted: 7,
      totalSpent: 2840.0,
      lastOrderDate: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      addresses: [
        {
          label: 'Home',
          recipientName: 'Ramesh Kumar',
          recipientPhone: '+919789012345',
          localityId: 'periyanaickenpalayam',
          localityName: 'Periyanaickenpalayam',
          flatNumber: 'No 45, Gandhi Street',
          streetAddress: 'Near Bus Stop',
          pincode: '641020',
        },
      ],
      createdAt: '2026-01-15T09:15:00Z',
    },
  ],
};

export const onRequest: any = async (context: { request: Request; env: Env; params: any }) => {
  const { request, env } = context;
  const jsonResponse = (data: unknown, status = 200) => buildJsonResponse(request, env, data, status);
  const errorResponse = (message: string, status = 400, code?: string) =>
    buildErrorResponse(request, env, message, status, code);

  const origin = request.headers.get('Origin');
  if (origin && !isOriginAllowed(origin, env)) {
    return errorResponse('Origin not allowed by Raakky CORS policy', 403, 'CORS_ORIGIN_DENIED');
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, '') || '/';
  const method = request.method.toUpperCase();
  const db = env?.DB as D1Database | undefined;

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildCorsHeaders(request, env) });
  }

  try {
    if (path === '/health' && method === 'GET') {
      if (!db && env.ENVIRONMENT === 'production') {
        return errorResponse('Production database binding unavailable', 503, 'DB_UNAVAILABLE');
      }
      let dbStatus = 'memory_fallback';
      if (db) {
        await db.prepare('SELECT 1 AS ok').first();
        dbStatus = 'd1_connected';
      }
      return jsonResponse({
        status: 'ok',
        service: 'raakky-shop-management-api',
        database: dbStatus,
        timestamp: new Date().toISOString(),
      });
    }

    // ----------------------------------------------------
    // PUBLIC AUTHENTICATION ENDPOINT
    // ----------------------------------------------------
    if (path === '/admin/auth/login' && method === 'POST') {
      if (env?.ENVIRONMENT === 'production' && !db) {
        return errorResponse('Production database binding unavailable', 503, 'DB_UNAVAILABLE');
      }

      const body = await safeJson(request);
      const { username, password, deviceId, deviceLabel } = body;
      if (!username || !password) {
        return errorResponse('Username and password are required', 400, 'MISSING_CREDENTIALS');
      }

      const cleanDeviceId =
        typeof deviceId === 'string' && deviceId.trim().length > 0
          ? deviceId.trim().slice(0, 80)
          : `dev_${crypto.randomUUID()}`;
      const cleanDeviceLabel =
        sanitizeDeviceLabel(deviceLabel) ||
        sanitizeDeviceLabel(request.headers.get('X-Operator-Label')) ||
        'Shop Device';

      if (db) {
        const staff = await verifyStaffCredentialsD1(db, username, password);
        const sessionId = await createStaffSessionD1(db, {
          staffId: staff.id,
          deviceId: cleanDeviceId,
          deviceLabel: cleanDeviceLabel,
          userAgent: request.headers.get('User-Agent'),
        });
        const token = await signAdminJwt(
          {
            ...staff,
            sid: sessionId,
            deviceId: cleanDeviceId,
            deviceLabel: cleanDeviceLabel,
          },
          env
        );
        await logAuditD1(
          db,
          {
            sub: staff.id,
            username: staff.username,
            fullName: staff.fullName,
            role: staff.role,
            sid: sessionId,
            deviceId: cleanDeviceId,
            deviceLabel: cleanDeviceLabel,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + 3600,
          },
          'STAFF_LOGIN',
          'staff_users',
          staff.id,
          { username: staff.username, deviceId: cleanDeviceId, deviceLabel: cleanDeviceLabel }
        );
        return jsonResponse({
          token,
          user: staff,
          sessionId,
          deviceId: cleanDeviceId,
          deviceLabel: cleanDeviceLabel,
        });
      }

      const matched = memoryStore.staff.find(
        (s) => s.username.toLowerCase() === String(username).trim().toLowerCase() || s.phone === username
      );
      if (!matched || !matched.isActive) {
        return errorResponse('Invalid username or password', 401, 'INVALID_CREDENTIALS');
      }
      const devPass = typeof (env as Record<string, unknown>)?.DEV_ADMIN_PASSWORD === 'string'
        ? String((env as Record<string, unknown>).DEV_ADMIN_PASSWORD)
        : '';
      if (!devPass || password !== devPass) {
        return errorResponse('Invalid username or password', 401, 'INVALID_CREDENTIALS');
      }
      const sessionId = `mem_sess_${crypto.randomUUID()}`;
      const token = await signAdminJwt(
        {
          ...(matched as any),
          sid: sessionId,
          deviceId: cleanDeviceId,
          deviceLabel: cleanDeviceLabel,
        },
        env
      );
      return jsonResponse({
        token,
        user: matched,
        sessionId,
        deviceId: cleanDeviceId,
        deviceLabel: cleanDeviceLabel,
      });
    }

    // ----------------------------------------------------
    // PROTECTED ADMIN ROUTES (Signed HMAC-SHA256 JWT REQUIRED)
    // ----------------------------------------------------
    if (path.startsWith('/admin')) {
      if (env?.ENVIRONMENT === 'production' && !db) {
        return errorResponse('Production database binding unavailable', 503, 'DB_UNAVAILABLE');
      }

      const staffClaims = await verifyAdminRequest(request, env);
      const headerOperatorLabel = sanitizeDeviceLabel(request.headers.get('X-Operator-Label'));
      if (headerOperatorLabel) {
        staffClaims.deviceLabel = headerOperatorLabel;
      }

      if (db) {
        await verifyAndTouchSessionD1(db, staffClaims, headerOperatorLabel);
      }

      if (path === '/admin/auth/me' && method === 'GET') {
        if (db) {
          const staff = await getStaffByIdD1(db, staffClaims.sub);
          return jsonResponse({
            user: staff,
            sessionId: staffClaims.sid,
            deviceId: staffClaims.deviceId,
            deviceLabel: staffClaims.deviceLabel,
          });
        }
        const matched = memoryStore.staff.find((s) => s.id === staffClaims.sub && s.isActive);
        if (!matched) {
          return errorResponse('Staff account not found', 401, 'STAFF_NOT_FOUND');
        }
        return jsonResponse({
          user: matched,
          sessionId: staffClaims.sid,
          deviceId: staffClaims.deviceId,
          deviceLabel: staffClaims.deviceLabel,
        });
      }

      if (path === '/admin/auth/logout' && method === 'POST') {
        if (db && staffClaims.sid) {
          await revokeStaffSessionD1(db, staffClaims.sub, staffClaims.sid);
        }
        return jsonResponse({ success: true });
      }

      if (path === '/admin/auth/sessions' && method === 'GET') {
        if (db) {
          return jsonResponse(await listStaffSessionsD1(db, staffClaims));
        }
        return jsonResponse([
          {
            id: staffClaims.sid || 'mem_sess_current',
            deviceId: staffClaims.deviceId || 'local',
            deviceLabel: staffClaims.deviceLabel || 'Counter Device',
            isCurrent: true,
            lastSeenAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
          },
        ]);
      }

      if (path === '/admin/auth/sessions/current' && method === 'PATCH') {
        const body = await safeJson(request);
        const nextLabel = sanitizeDeviceLabel(body?.deviceLabel) || 'Shop Device';
        if (db && staffClaims.sid) {
          await db
            .prepare('UPDATE staff_sessions SET device_label = ?, last_seen_at = CURRENT_TIMESTAMP WHERE id = ? AND staff_id = ?')
            .bind(nextLabel, staffClaims.sid, staffClaims.sub)
            .run();
        }
        return jsonResponse({ success: true, deviceLabel: nextLabel });
      }

      const revokeSessMatch = path.match(/^\/admin\/auth\/sessions\/([^\/]+)$/);
      if (revokeSessMatch && method === 'DELETE') {
        const targetSid = decodeURIComponent(revokeSessMatch[1]);
        if (db) {
          await revokeStaffSessionD1(db, staffClaims.sub, targetSid);
        }
        return jsonResponse({ success: true });
      }

      if (path === '/admin/auth/change-password' && method === 'POST') {
        const body = await safeJson(request);
        if (db) {
          return jsonResponse(
            await changeStaffPasswordD1(
              db,
              staffClaims,
              String(body.currentPassword || ''),
              String(body.newPassword || ''),
              Boolean(body.signOutOtherDevices)
            )
          );
        }
        return errorResponse(
          'Password updates require connected D1 database storage.',
          503,
          'DB_REQUIRED'
        );
      }

      // SHOP SETTINGS
      if (path === '/admin/settings' && method === 'GET') {
        return jsonResponse(db ? await getSettingsD1(db) : memoryStore.settings);
      }

      if (path === '/admin/settings' && method === 'PUT') {
        const body = await safeJson(request);
        if (db) {
          return jsonResponse(await updateSettingsD1(db, body, staffClaims));
        }
        memoryStore.settings = {
          ...memoryStore.settings,
          ...body,
          updatedAt: new Date().toISOString(),
        };
        return jsonResponse(memoryStore.settings);
      }

      if (path === '/admin/settings/pause' && method === 'POST') {
        const body = await safeJson(request);
        if (db) {
          return jsonResponse(
            await updateSettingsD1(
              db,
              {
                orderAcceptancePaused: !!body.isPaused,
                pauseReasonEn: body.reasonEn,
                pauseReasonTa: body.reasonTa,
              },
              staffClaims
            )
          );
        }
        memoryStore.settings.orderAcceptancePaused = !!body.isPaused;
        if (body.reasonEn) memoryStore.settings.pauseReasonEn = body.reasonEn;
        if (body.reasonTa) memoryStore.settings.pauseReasonTa = body.reasonTa;
        memoryStore.settings.updatedAt = new Date().toISOString();
        return jsonResponse(memoryStore.settings);
      }

      // DASHBOARD OVERVIEW
      if (path.startsWith('/admin/dashboard') && method === 'GET') {
        if (db) {
          return jsonResponse(await getDashboardD1(db));
        }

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

        for (const ord of memoryStore.orders) {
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
            if (ord.paymentStatus === 'PAID') collectedAmount += ord.finalTotal;
            else outstandingPayment += ord.finalTotal;
          }
        }

        const lowStockAlerts: any[] = [];
        for (const p of memoryStore.products) {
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

        return jsonResponse({
          counts,
          finances: {
            confirmedOrderValue,
            collectedAmount,
            outstandingPayment,
            refundedAmount: 0,
          },
          shopStatus: {
            isOpen: memoryStore.settings.isOpen,
            orderAcceptancePaused: memoryStore.settings.orderAcceptancePaused,
            pauseReasonEn: memoryStore.settings.pauseReasonEn,
            pauseReasonTa: memoryStore.settings.pauseReasonTa,
          },
          recentOrders: memoryStore.orders.slice(0, 5),
          lowStockAlerts,
        });
      }

      // ORDERS LIST
      if (path === '/admin/orders' && method === 'GET') {
        const status = url.searchParams.get('status');
        const search = url.searchParams.get('search');
        const bucket = url.searchParams.get('bucket');
        if (db) {
          return jsonResponse(await listOrdersD1(db, { status, search, bucket }));
        }

        const q = search?.toLowerCase();
        let filtered = [...memoryStore.orders];
        if (bucket === 'active') {
          filtered = filtered.filter((o) =>
            ['PENDING', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'].includes(o.status)
          );
        } else if (bucket === 'history') {
          filtered = filtered.filter((o) =>
            ['COMPLETED', 'CANCELLED', 'REJECTED'].includes(o.status)
          );
        }
        if (status && status !== 'ALL') {
          filtered = filtered.filter((o) => o.status === status);
        }
        if (q) {
          filtered = filtered.filter(
            (o) =>
              o.orderNumber.toLowerCase().includes(q) ||
              o.customerName.toLowerCase().includes(q) ||
              o.customerPhone.includes(q)
          );
        }
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return jsonResponse(filtered);
      }

      // SINGLE ORDER DETAIL
      const singleOrderMatch = path.match(/^\/admin\/orders\/([^\/]+)$/);
      if (singleOrderMatch && method === 'GET') {
        const orderId = decodeURIComponent(singleOrderMatch[1]);
        const order = db
          ? await getOrderByIdD1(db, orderId)
          : memoryStore.orders.find((o) => o.id === orderId || o.orderNumber === orderId) || null;
        if (!order) return errorResponse('Order not found', 404, 'ORDER_NOT_FOUND');
        return jsonResponse(order);
      }

      // ACCEPT ORDER
      const acceptMatch = path.match(/^\/admin\/orders\/([^\/]+)\/accept$/);
      if (acceptMatch && method === 'POST') {
        const orderId = decodeURIComponent(acceptMatch[1]);
        if (db) {
          return jsonResponse(await acceptOrderD1(db, orderId, staffClaims));
        }

        const order = memoryStore.orders.find((o) => o.id === orderId);
        if (!order) return errorResponse('Order not found', 404);
        if (order.status !== 'PENDING') {
          return errorResponse(
            `Order cannot be accepted because current status is ${order.status}`,
            409
          );
        }
        for (const item of order.items) {
          const prod = memoryStore.products.find((p) => p.id === item.productId);
          const variant = prod?.variants.find((v) => v.id === item.variantId);
          if (variant && variant.stockCount >= item.quantity) {
            variant.stockCount -= item.quantity;
          }
        }
        const now = new Date().toISOString();
        order.status = 'ACCEPTED';
        order.acceptedBy = staffClaims.fullName;
        order.acceptedAt = now;
        order.updatedAt = now;
        order.statusTimeline.unshift({
          status: 'ACCEPTED',
          timestamp: now,
          changedBy: staffClaims.fullName,
          note: 'Order reviewed, inventory reserved and invoice created',
        });
        memoryStore.invoiceSeq += 1;
        const invoiceNumber = `RK-2026-${String(memoryStore.invoiceSeq).padStart(6, '0')}`;
        const newInvoice = {
          id: `inv_${Date.now()}`,
          invoiceNumber,
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          orderType: order.orderType,
          deliveryAddress: order.deliveryAddress
            ? `${order.deliveryAddress.flatNumber}, ${order.deliveryAddress.streetAddress}`
            : undefined,
          itemTotal: order.itemTotal,
          deliveryFee: order.deliveryFee,
          discount: order.discount,
          finalTotal: order.finalTotal,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
          itemsSnapshot: JSON.parse(JSON.stringify(order.items)),
          issuedBy: staffClaims.fullName,
          isVoid: false,
          createdAt: now,
        };
        memoryStore.invoices.unshift(newInvoice);
        return jsonResponse({ success: true, order, invoice: newInvoice });
      }

      // REJECT ORDER
      const rejectMatch = path.match(/^\/admin\/orders\/([^\/]+)\/reject$/);
      if (rejectMatch && method === 'POST') {
        const orderId = decodeURIComponent(rejectMatch[1]);
        const body = await safeJson(request);
        const { rejectionReason } = body;

        if (db) {
          return jsonResponse(await rejectOrderD1(db, orderId, rejectionReason, staffClaims));
        }

        if (!rejectionReason || !String(rejectionReason).trim()) {
          return errorResponse('Rejection reason is required', 400);
        }
        const order = memoryStore.orders.find((o) => o.id === orderId);
        if (!order) return errorResponse('Order not found', 404);
        if (order.status !== 'PENDING') {
          return errorResponse(
            `Order cannot be rejected because current status is ${order.status}`,
            409
          );
        }
        const now = new Date().toISOString();
        order.status = 'REJECTED';
        order.rejectionReason = String(rejectionReason).trim();
        order.updatedAt = now;
        order.statusTimeline.unshift({
          status: 'REJECTED',
          timestamp: now,
          changedBy: staffClaims.fullName,
          note: `Order rejected: ${order.rejectionReason}`,
        });
        return jsonResponse({ success: true, order });
      }

      // UPDATE ORDER STATUS
      const statusMatch = path.match(/^\/admin\/orders\/([^\/]+)\/status$/);
      if (statusMatch && method === 'POST') {
        const orderId = decodeURIComponent(statusMatch[1]);
        const body = await safeJson(request);
        const { newStatus, note } = body;

        if (db) {
          return jsonResponse(
            await updateOrderStatusD1(db, orderId, newStatus, note, staffClaims)
          );
        }

        const order = memoryStore.orders.find((o) => o.id === orderId);
        if (!order) return errorResponse('Order not found', 404);
        const validTransitions: Record<string, string[]> = {
          ACCEPTED: ['PREPARING', 'CANCELLED'],
          PREPARING: ['READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'CANCELLED'],
          READY_FOR_PICKUP: ['COMPLETED', 'CANCELLED'],
          OUT_FOR_DELIVERY: ['COMPLETED', 'CANCELLED'],
        };
        if (!(validTransitions[order.status] || []).includes(newStatus)) {
          return errorResponse(`Invalid transition from ${order.status} to ${newStatus}`, 400);
        }
        const now = new Date().toISOString();
        order.status = newStatus;
        order.updatedAt = now;
        if (newStatus === 'COMPLETED') order.completedAt = now;
        order.statusTimeline.unshift({
          status: newStatus,
          timestamp: now,
          changedBy: staffClaims.fullName,
          note: note || `Status progressed to ${newStatus}`,
        });
        return jsonResponse({ success: true, order });
      }

      // RECORD PAYMENT
      const paymentMatch = path.match(/^\/admin\/orders\/([^\/]+)\/record-payment$/);
      if (paymentMatch && method === 'POST') {
        const orderId = decodeURIComponent(paymentMatch[1]);
        const body = await safeJson(request);

        if (db) {
          return jsonResponse(await recordOrderPaymentD1(db, orderId, body, staffClaims));
        }

        const order = memoryStore.orders.find((o) => o.id === orderId);
        if (!order) return errorResponse('Order not found', 404);
        order.paymentStatus = 'PAID';
        order.updatedAt = new Date().toISOString();
        const invoice = memoryStore.invoices.find((i) => i.orderId === orderId);
        if (invoice) invoice.paymentStatus = 'PAID';
        return jsonResponse({ success: true, order, invoice });
      }

      // INVOICES
      if (path === '/admin/invoices' && method === 'GET') {
        const search = url.searchParams.get('search');
        if (db) {
          return jsonResponse(await listInvoicesD1(db, search));
        }
        const q = search?.toLowerCase();
        let list = [...memoryStore.invoices];
        if (q) {
          list = list.filter(
            (i) =>
              i.invoiceNumber.toLowerCase().includes(q) ||
              i.orderNumber.toLowerCase().includes(q) ||
              i.customerName.toLowerCase().includes(q) ||
              i.customerPhone.includes(q)
          );
        }
        return jsonResponse(list);
      }

      const singleInvoiceMatch = path.match(/^\/admin\/invoices\/([^\/]+)$/);
      if (singleInvoiceMatch && method === 'GET') {
        const invId = decodeURIComponent(singleInvoiceMatch[1]);
        const invoice = db
          ? await getInvoiceByIdD1(db, invId)
          : memoryStore.invoices.find((i) => i.id === invId || i.invoiceNumber === invId) || null;
        if (!invoice) return errorResponse('Invoice not found', 404);
        return jsonResponse(invoice);
      }

      // CATALOGUE (PRODUCTS & CATEGORIES)
      if (path === '/admin/products' && method === 'GET') {
        if (db) {
          const catalog = await listCatalogD1(db);
          return jsonResponse(catalog.products);
        }
        return jsonResponse(memoryStore.products);
      }

      if (path === '/admin/categories' && method === 'GET') {
        if (db) {
          const catalog = await listCatalogD1(db);
          return jsonResponse(catalog.categories);
        }
        return jsonResponse(memoryStore.categories);
      }

      if (path === '/admin/products' && method === 'POST') {
        if (staffClaims.role === 'STAFF') {
          return errorResponse('Only managers or owners can create products', 403, 'FORBIDDEN_ROLE');
        }
        const body = await safeJson(request);
        if (db) {
          const prodId = `prod-${Date.now()}`;
          const slug =
            body.slug ||
            String(body.nameEn || prodId)
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-');
          await db
            .prepare(
              `INSERT INTO products (
                id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta,
                description_en, description_ta, image_url, is_available, is_featured, is_popular,
                allow_skin_selection, supported_cuts, display_order
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              prodId,
              body.categoryId || 'cat-curry',
              slug,
              body.nameEn,
              body.nameTa || body.nameEn,
              body.shortDescEn || '',
              body.shortDescTa || '',
              body.descriptionEn || '',
              body.descriptionTa || '',
              body.imageUrl || '/images/products/chicken-curry-cut.jpg',
              body.isAvailable !== false ? 1 : 0,
              body.isFeatured ? 1 : 0,
              body.isPopular ? 1 : 0,
              body.allowSkinSelection ? 1 : 0,
              JSON.stringify(body.supportedCuts || ['curry_medium', 'curry_small']),
              Number(body.displayOrder ?? 20)
            )
            .run();

          if (Array.isArray(body.variants)) {
            for (const v of body.variants) {
              await db
                .prepare(
                  `INSERT INTO product_variants (
                    id, product_id, weight_grams, weight_label_en, weight_label_ta,
                    price, original_price, is_available, stock_count, low_stock_threshold
                  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                )
                .bind(
                  v.id || `var-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  prodId,
                  Number(v.weightGrams || 500),
                  v.weightLabelEn || '500g',
                  v.weightLabelTa || '500 கிராம்',
                  Number(v.price),
                  v.originalPrice != null ? Number(v.originalPrice) : null,
                  v.isAvailable !== false ? 1 : 0,
                  Number(v.stockCount ?? 30),
                  Number(v.lowStockThreshold ?? 5)
                )
                .run();
            }
          }

          const catalog = await listCatalogD1(db);
          return jsonResponse(catalog.products.find((p) => p.id === prodId), 201);
        }

        const newProd = {
          id: `prod_${Date.now()}`,
          slug: body.slug || body.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          nameEn: body.nameEn,
          nameTa: body.nameTa,
          categoryId: body.categoryId || 'cat_curry_fry',
          categoryNameEn: body.categoryNameEn || 'Curry & Fry Cuts',
          categoryNameTa: body.categoryNameTa || 'குழம்பு & வறுவல்',
          shortDescEn: body.shortDescEn || '',
          shortDescTa: body.shortDescTa || '',
          descriptionEn: body.descriptionEn || '',
          descriptionTa: body.descriptionTa || '',
          imageUrl: body.imageUrl || '/images/products/chicken-curry-cut.jpg',
          isAvailable: body.isAvailable !== false,
          isFeatured: !!body.isFeatured,
          isPopular: !!body.isPopular,
          allowSkinSelection: !!body.allowSkinSelection,
          supportedCuts: body.supportedCuts || ['curry_medium', 'curry_small'],
          displayOrder: memoryStore.products.length + 1,
          variants: body.variants || [],
          createdAt: new Date().toISOString(),
        };
        memoryStore.products.push(newProd);
        return jsonResponse(newProd, 201);
      }

      const toggleAvailabilityMatch = path.match(/^\/admin\/products\/([^\/]+)\/availability$/);
      if (toggleAvailabilityMatch && (method === 'PATCH' || method === 'PUT')) {
        const prodId = decodeURIComponent(toggleAvailabilityMatch[1]);
        const body = await safeJson(request);
        if (db) {
          await db
            .prepare('UPDATE products SET is_available = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .bind(body.isAvailable ? 1 : 0, prodId)
            .run();
          const catalog = await listCatalogD1(db);
          const found = catalog.products.find((p) => p.id === prodId);
          if (!found) return errorResponse('Product not found', 404);
          return jsonResponse(found);
        }
        const p = memoryStore.products.find((item) => item.id === prodId);
        if (!p) return errorResponse('Product not found', 404);
        p.isAvailable = !!body.isAvailable;
        return jsonResponse(p);
      }

      const updateProdMatch = path.match(/^\/admin\/products\/([^\/]+)$/);
      if (updateProdMatch && method === 'PUT') {
        if (staffClaims.role === 'STAFF') {
          return errorResponse('Only managers or owners can update product catalog', 403, 'FORBIDDEN_ROLE');
        }
        const prodId = decodeURIComponent(updateProdMatch[1]);
        const body = await safeJson(request);
        if (db) {
          const catalogBefore = await listCatalogD1(db);
          const existingProd = catalogBefore.products.find((p) => p.id === prodId);
          if (!existingProd) return errorResponse('Product not found', 404);

          await db
            .prepare(
              `UPDATE products SET
                name_en = ?, name_ta = ?, short_desc_en = ?, short_desc_ta = ?,
                description_en = ?, description_ta = ?, is_available = ?,
                is_featured = ?, is_popular = ?, updated_at = CURRENT_TIMESTAMP
               WHERE id = ?`
            )
            .bind(
              body.nameEn ?? existingProd.nameEn,
              body.nameTa ?? existingProd.nameTa,
              body.shortDescEn ?? existingProd.shortDescEn,
              body.shortDescTa ?? existingProd.shortDescTa,
              body.descriptionEn ?? existingProd.descriptionEn,
              body.descriptionTa ?? existingProd.descriptionTa,
              (body.isAvailable !== undefined ? body.isAvailable : existingProd.isAvailable) ? 1 : 0,
              (body.isFeatured !== undefined ? body.isFeatured : existingProd.isFeatured) ? 1 : 0,
              (body.isPopular !== undefined ? body.isPopular : existingProd.isPopular) ? 1 : 0,
              prodId
            )
            .run();

          const catalogAfter = await listCatalogD1(db);
          return jsonResponse(catalogAfter.products.find((p) => p.id === prodId));
        }

        const index = memoryStore.products.findIndex((p) => p.id === prodId);
        if (index === -1) return errorResponse('Product not found', 404);
        memoryStore.products[index] = {
          ...memoryStore.products[index],
          ...body,
          updatedAt: new Date().toISOString(),
        };
        return jsonResponse(memoryStore.products[index]);
      }

      const updateVariantMatch = path.match(/^\/admin\/products\/([^\/]+)\/variants\/([^\/]+)$/);
      if (updateVariantMatch && (method === 'PUT' || method === 'PATCH')) {
        const [, rawProdId, rawVariantId] = updateVariantMatch;
        const prodId = decodeURIComponent(rawProdId);
        const variantId = decodeURIComponent(rawVariantId);
        const body = await safeJson(request);

        if (body.price !== undefined && staffClaims.role === 'STAFF') {
          return errorResponse('Staff cannot modify catalogue prices', 403, 'FORBIDDEN_ROLE');
        }

        if (db) {
          const varRow = await db
            .prepare('SELECT * FROM product_variants WHERE id = ? AND product_id = ? LIMIT 1')
            .bind(variantId, prodId)
            .first<Record<string, any>>();
          if (!varRow) return errorResponse('Variant not found', 404);

          await db
            .prepare(
              `UPDATE product_variants SET
                price = ?, stock_count = ?, is_available = ?, low_stock_threshold = ?
               WHERE id = ? AND product_id = ?`
            )
            .bind(
              body.price !== undefined ? Number(body.price) : Number(varRow.price),
              body.stockCount !== undefined ? Number(body.stockCount) : Number(varRow.stock_count),
              body.isAvailable !== undefined
                ? body.isAvailable
                  ? 1
                  : 0
                : Number(varRow.is_available),
              body.lowStockThreshold !== undefined
                ? Number(body.lowStockThreshold)
                : Number(varRow.low_stock_threshold),
              variantId,
              prodId
            )
            .run();

          await logAuditD1(db, staffClaims, 'UPDATE_VARIANT', 'product_variants', variantId, body);
          const catalogAfter = await listCatalogD1(db);
          return jsonResponse(catalogAfter.products.find((p) => p.id === prodId));
        }

        const prod = memoryStore.products.find((p) => p.id === prodId);
        if (!prod) return errorResponse('Product not found', 404);
        const v = prod.variants.find((item) => item.id === variantId);
        if (!v) return errorResponse('Variant not found', 404);
        if (body.price !== undefined) v.price = Number(body.price);
        if (body.stockCount !== undefined) v.stockCount = Number(body.stockCount);
        if (body.isAvailable !== undefined) v.isAvailable = !!body.isAvailable;
        if (body.lowStockThreshold !== undefined) v.lowStockThreshold = Number(body.lowStockThreshold);
        return jsonResponse(prod);
      }

      // INVENTORY LOGS & ADJUSTMENTS
      if (path === '/admin/inventory/logs' && method === 'GET') {
        if (db) return jsonResponse(await listInventoryLogsD1(db));
        return jsonResponse(memoryStore.inventoryLogs);
      }

      if (path === '/admin/inventory/adjust' && method === 'POST') {
        const body = await safeJson(request);
        if (db) {
          return jsonResponse(await adjustInventoryD1(db, body, staffClaims));
        }
        const { variantId, productId, newQuantity, reason } = body;
        const prod = memoryStore.products.find((p) => p.id === productId);
        const v = prod?.variants.find((item) => item.id === variantId);
        if (!v) return errorResponse('Variant not found', 404);
        const diff = newQuantity - v.stockCount;
        v.stockCount = newQuantity;
        memoryStore.inventoryLogs.unshift({
          id: `invlog_${Date.now()}`,
          variantId: v.id,
          productId: prod!.id,
          productNameEn: prod!.nameEn,
          weightLabelEn: v.weightLabelEn,
          changeType: 'MANUAL_ADJUSTMENT',
          quantityChanged: diff,
          balanceAfter: v.stockCount,
          performedBy: staffClaims.fullName,
          reason: reason || 'Manual stock reconciliation',
          createdAt: new Date().toISOString(),
        });
        return jsonResponse({ success: true, balanceAfter: v.stockCount });
      }

      // CUSTOMERS
      if (path === '/admin/customers' && method === 'GET') {
        const search = url.searchParams.get('search');
        if (db) {
          return jsonResponse(await listCustomersD1(db, search));
        }
        const q = search?.toLowerCase();
        let list = [...memoryStore.customers];
        if (q) {
          list = list.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q));
        }
        return jsonResponse(list);
      }

      // REPORTS
      if (path.startsWith('/admin/reports') && method === 'GET') {
        const period = url.searchParams.get('period') || 'today';
        if (db) {
          return jsonResponse(await getReportsD1(db, period));
        }

        const completedOrders = memoryStore.orders.filter((o) => o.status === 'COMPLETED');
        let confirmedOrderValue = 0;
        let collectedCash = 0;
        let outstandingCollections = 0;
        for (const ord of memoryStore.orders) {
          if (!['PENDING', 'REJECTED', 'CANCELLED'].includes(ord.status)) {
            confirmedOrderValue += ord.finalTotal;
            if (ord.paymentStatus === 'PAID') collectedCash += ord.finalTotal;
            else outstandingCollections += ord.finalTotal;
          }
        }
        return jsonResponse({
          period,
          dateRange: {
            from: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
            to: new Date().toISOString(),
          },
          metrics: {
            ordersReceived: memoryStore.orders.length,
            ordersAccepted: memoryStore.orders.filter(
              (o) => o.status !== 'PENDING' && o.status !== 'REJECTED'
            ).length,
            ordersRejected: memoryStore.orders.filter((o) => o.status === 'REJECTED').length,
            ordersCompleted: completedOrders.length,
            ordersCancelled: memoryStore.orders.filter((o) => o.status === 'CANCELLED').length,
            confirmedOrderValue,
            collectedCash,
            outstandingCollections,
            refundedAmount: 0,
            averageCompletedOrderValue:
              completedOrders.length > 0
                ? Math.round(
                    completedOrders.reduce((s, o) => s + o.finalTotal, 0) / completedOrders.length
                  )
                : 0,
          },
          fulfillmentSplit: {
            deliveryCount: memoryStore.orders.filter((o) => o.orderType === 'DELIVERY').length,
            pickupCount: memoryStore.orders.filter((o) => o.orderType === 'PICKUP').length,
            deliveryValue: memoryStore.orders
              .filter((o) => o.orderType === 'DELIVERY')
              .reduce((s, o) => s + o.finalTotal, 0),
            pickupValue: memoryStore.orders
              .filter((o) => o.orderType === 'PICKUP')
              .reduce((s, o) => s + o.finalTotal, 0),
          },
          paymentMethodSplit: {
            cashOnDelivery: memoryStore.orders.filter((o) => o.paymentMethod === 'CASH_ON_DELIVERY')
              .length,
            payAtStore: memoryStore.orders.filter((o) => o.paymentMethod === 'PAY_AT_STORE').length,
            onlineUPI: memoryStore.orders.filter(
              (o) => o.paymentMethod.startsWith('UPI_') || o.paymentMethod === 'PAY_ONLINE'
            ).length,
          },
          popularProducts: [],
          packageSales: [],
        });
      }

      // STAFF MANAGEMENT
      if (path === '/admin/staff' && method === 'GET') {
        if (db) {
          const res = await db
            .prepare('SELECT * FROM staff_users ORDER BY created_at ASC')
            .all<Record<string, any>>();
          return jsonResponse(res.results.map(mapStaffRow));
        }
        return jsonResponse(memoryStore.staff);
      }

      if (path === '/admin/staff' && method === 'POST') {
        if (staffClaims.role !== 'OWNER') {
          return errorResponse('Only shop owner can create staff accounts', 403, 'FORBIDDEN_ROLE');
        }
        const body = await safeJson(request);
        if (typeof body?.password !== 'string' || body.password.length < 8) {
          return errorResponse('A password of at least 8 characters is required', 400, 'WEAK_PASSWORD');
        }
        if (db) {
          const staffId = `stf_${crypto.randomUUID()}`;
          const { hash, salt } = await hashPasswordPbkdf2(body.password);
          await db
            .prepare(
              `INSERT INTO staff_users (id, username, phone, full_name, password_hash, salt, role, is_active)
               VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
            )
            .bind(
              staffId,
              body.username,
              body.phone,
              body.fullName,
              hash,
              salt,
              body.role || 'STAFF'
            )
            .run();
          const row = await db
            .prepare('SELECT * FROM staff_users WHERE id = ? LIMIT 1')
            .bind(staffId)
            .first<Record<string, any>>();
          return jsonResponse(mapStaffRow(row!), 201);
        }

        const newStaff = {
          id: `stf_${Date.now()}`,
          username: body.username,
          phone: body.phone,
          fullName: body.fullName,
          role: body.role || 'STAFF',
          isActive: true,
          createdAt: new Date().toISOString(),
        };
        memoryStore.staff.push(newStaff);
        return jsonResponse(newStaff, 201);
      }

      const toggleStaffMatch = path.match(/^\/admin\/staff\/([^\/]+)\/status$/);
      if (toggleStaffMatch && method === 'PATCH') {
        if (staffClaims.role !== 'OWNER') {
          return errorResponse('Only shop owner can change staff status', 403, 'FORBIDDEN_ROLE');
        }
        const staffId = decodeURIComponent(toggleStaffMatch[1]);
        const body = await safeJson(request);
        if (db) {
          await db
            .prepare('UPDATE staff_users SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .bind(body.isActive ? 1 : 0, staffId)
            .run();
          const row = await db
            .prepare('SELECT * FROM staff_users WHERE id = ? LIMIT 1')
            .bind(staffId)
            .first<Record<string, any>>();
          if (!row) return errorResponse('Staff not found', 404);
          return jsonResponse(mapStaffRow(row));
        }
        const s = memoryStore.staff.find((item) => item.id === staffId);
        if (!s) return errorResponse('Staff not found', 404);
        s.isActive = !!body.isActive;
        return jsonResponse(s);
      }

      // DATA RETENTION RUN
      if (path === '/admin/retention/run' && method === 'POST') {
        if (staffClaims.role === 'STAFF') {
          return errorResponse('Only managers or owners can trigger data retention', 403, 'FORBIDDEN_ROLE');
        }
        if (db) {
          const settings = await getSettingsD1(db);
          const delIdem = await db
            .prepare(
              `DELETE FROM order_idempotency_keys WHERE created_at < datetime('now', ?)`
            )
            .bind(`-${Math.max(1, settings.retentionDaysSessions)} days`)
            .run();
          const delRate = await db
            .prepare('DELETE FROM api_rate_limits WHERE window_start < ?')
            .bind(Date.now() - 24 * 60 * 60 * 1000)
            .run();

          const recordsDeleted = Number(delIdem.meta.changes || 0) + Number(delRate.meta.changes || 0);
          const ordersCountRow = await db
            .prepare('SELECT COUNT(*) AS cnt FROM orders')
            .first<{ cnt: number }>();
          const skippedCount = Number(ordersCountRow?.cnt || 0);

          await db
            .prepare(
              `INSERT INTO retention_logs (
                id, records_reviewed, records_eligible, records_deleted, records_skipped, reasons_skipped, status
              ) VALUES (?, ?, ?, ?, ?, ?, 'SUCCESS')`
            )
            .bind(
              `ret_${crypto.randomUUID()}`,
              recordsDeleted + skippedCount,
              recordsDeleted,
              recordsDeleted,
              skippedCount,
              'Invoices, accounting records, and orders within active retention window preserved.'
            )
            .run();

          return jsonResponse({
            success: true,
            recordsReviewed: recordsDeleted + skippedCount,
            recordsEligible: recordsDeleted,
            recordsDeleted,
            recordsSkipped: skippedCount,
            reasonsSkipped:
              'Invoices, accounting records, and orders within active retention window preserved.',
          });
        }

        return jsonResponse({
          success: true,
          recordsReviewed: 48,
          recordsEligible: 2,
          recordsDeleted: 2,
          recordsSkipped: 46,
          reasonsSkipped:
            'Invoices, accounting records, and orders within 90-day retention window preserved.',
        });
      }

      return errorResponse('Admin endpoint not found', 404, 'NOT_FOUND');
    }

    // ----------------------------------------------------
    // PUBLIC READ-ONLY CATALOG / SHOP SETTINGS
    // ----------------------------------------------------
    if (path === '/shop/settings' && method === 'GET') {
      return jsonResponse(db ? await getSettingsD1(db) : memoryStore.settings);
    }

    if (path === '/categories' && method === 'GET') {
      if (db) {
        const catalog = await listCatalogD1(db);
        return jsonResponse(catalog.categories);
      }
      return jsonResponse(memoryStore.categories);
    }

    if (path === '/products' && method === 'GET') {
      if (db) {
        const catalog = await listCatalogD1(db);
        return jsonResponse(catalog.products.filter((p) => p.isAvailable));
      }
      return jsonResponse(memoryStore.products.filter((p) => p.isAvailable));
    }

    // Reject unauthenticated customer order submission on Admin origin cleanly
    if (path === '/orders' && method === 'POST') {
      return errorResponse(
        'Customer order creation requires verified Firebase authentication on the Customer Ordering Portal.',
        401,
        'CUSTOMER_AUTH_REQUIRED'
      );
    }

    return errorResponse('API endpoint not found', 404, 'NOT_FOUND');
  } catch (err: any) {
    if (err instanceof AdminAuthError || err instanceof AdminApiError) {
      return errorResponse(err.message, err.status, err.code);
    }
    return errorResponse('Shop operations request could not be completed', 500, 'INTERNAL_ERROR');
  }
};
