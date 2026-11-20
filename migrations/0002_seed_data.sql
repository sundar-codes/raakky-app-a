-- RAAKKY CHICKEN - SEED DATA
-- Migration: 0002_seed_data.sql

-- 1. Initial Shop Settings
INSERT OR IGNORE INTO shop_settings (
  id, is_open, order_acceptance_paused,
  pause_reason_en, pause_reason_ta,
  min_order_amount, delivery_fee, free_delivery_threshold,
  store_phone, store_address_en, store_address_ta,
  store_map_url, delivery_radius_km, estimated_delivery_mins, estimated_pickup_mins,
  banner_message_en, banner_message_ta
) VALUES (
  1, 1, 0,
  'Our kitchen counter is experiencing heavy rush. Orders will resume shortly.',
  'கடையில் தற்போது கூட்டம் அதிகமாக உள்ளது. சிறிது நேரம் கழித்து ஆர்டர்கள் மீண்டும் தொடங்கும்.',
  150.0, 35.0, 499.0,
  '+919843599030',
  '81, Thiruvalluvar Nagar, Press Colony, Coimbatore, Tamil Nadu 641019',
  '81, திருவள்ளுவர் நகர், பிரஸ் காலனி, கோயம்புத்தூர், தமிழ்நாடு 641019',
  'https://www.google.com/maps/search/?api=1&query=The+Raakky+Chicken+81+Thiruvalluvar+Nagar+Press+Colony+Coimbatore',
  8.0, 45, 20,
  'Fresh broiler cuts prepared live upon order confirmation.',
  'ஆர்டருக்கு ஏற்ப புதிதாக வெட்டித் தரப்படும்.'
);

-- 2. Categories
INSERT OR IGNORE INTO categories (id, slug, name_en, name_ta, description_en, description_ta, icon_name, display_order)
VALUES
  ('cat_curry_fry', 'curry-fry-cuts', 'Curry & Fry Cuts', 'குழம்பு & வறுவல் துண்டுகள்', 'Everyday fresh broiler chicken cuts', 'தினசரி புதிய பிராய்லர் சிக்கன் வெட்டுக்கள்', 'knife', 1),
  ('cat_special', 'special-cuts', 'Special & Boneless', 'ஸ்பெஷல் & எலும்பில்லாதவை', 'Clean trimmed fillets and boneless cuts', 'சுத்தமான எலும்பில்லாத கறி துண்டுகள்', 'drumstick', 2),
  ('cat_specialty', 'specialty-organs', 'Specialty Cuts', 'ஸ்பெஷாலிட்டி துண்டுகள்', 'Fresh liver, feet and soup cuts', 'புதிய ஈரல் மற்றும் கால் துண்டுகள்', 'soup', 3);

-- 3. Initial Products (Broiler Only, Authentic Catalogue)
-- Chicken Breast
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_breast', 'cat_special', 'chicken-breast', 'Chicken Breast', 'சிக்கன் பிரஸ்ட் (மார்புக்கறி)', 'Lean and tender broiler breast cut', 'மென்மையான மற்றும் கொழுப்பில்லாத மார்புக்கறி', 'Freshly trimmed broiler breast fillet. Rich in protein, tender, and ideal for quick grills, boiling, or protein diets.', '/images/products/chicken-breast-fillet.jpg', 1, 1, 1, 0, 'boneless_cubes,fillet_whole', 1);

-- Chicken Chukka Pieces
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_chukka', 'cat_curry_fry', 'chicken-chukka', 'Chicken Chukka Pieces', 'சிக்கன் சுக்கா துண்டுகள்', 'Bite-sized pieces cut for fast dry roasting', 'விரைவாக வதக்க ஏற்ற சிறிய துண்டுகள்', 'Specially cut broiler chicken for South Indian style chukka and pepper fry. Small uniform cuts absorb spices quickly.', '/images/products/chicken-65-fry.jpg', 1, 0, 1, 0, 'chukka_cut', 2);

-- Chicken Leg Pieces
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_leg', 'cat_curry_fry', 'chicken-leg-pieces', 'Chicken Leg Pieces', 'சிக்கன் லெக் பீஸ் (கால் துண்டுகள்)', 'Juicy broiler drumsticks', 'சுவையான பிராய்லர் முழங்கால் துண்டுகள்', 'Fresh broiler drumsticks with natural bone-in tenderness. Perfect for roasting, biryani, or tandoori preparation.', '/images/products/chicken-leg-drumsticks.jpg', 1, 1, 1, 0, 'drumstick_cut', 3);

-- Chicken Wings
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_wings', 'cat_curry_fry', 'chicken-wings', 'Chicken Wings', 'சிக்கன் இறக்கைகள் (விங்க்ஸ்)', 'Crispy and juicy chicken wing cuts', 'மொறுமொறுப்பான மற்றும் சுவையான விங்க்ஸ்', 'Trimmed broiler chicken wings, freshly separated and washed upon request.', '/images/products/chicken-wings.jpg', 1, 0, 0, 0, 'wings_cut', 4);

-- Chicken Thigh
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_thigh', 'cat_curry_fry', 'chicken-thigh', 'Chicken Thigh', 'சிக்கன் தொடைக்கறி', 'Tender and flavourful dark meat cuts', 'அதிக சுவையுடைய தொடைக்கறி துண்டுகள்', 'Juicy broiler thigh portions. Remains succulent even in slow cooked curries and gravies.', '/images/products/chicken-thigh-quarters.jpg', 1, 0, 0, 0, 'thigh_cut', 5);

-- Boneless Chicken
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_boneless', 'cat_special', 'boneless-chicken', 'Boneless Chicken', 'எலும்பில்லாத சிக்கன் (போன்லெஸ்)', '100% boneless cubes cut fresh', '100% எலும்பு நீக்கப்பட்ட புதிய துண்டுகள்', 'Fresh broiler boneless cubes expertly cut for gravies, 65, and stir-fries. Zero waste weight.', '/images/products/chicken-boneless-cubes.jpg', 1, 1, 1, 0, 'boneless_cubes', 6);

-- Chicken With Bone
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_with_bone', 'cat_curry_fry', 'chicken-with-bone', 'Chicken With Bone', 'எலும்புடன் கூடிய சிக்கன்', 'Traditional bone-in pieces with skin selection', 'பாரம்பரிய எலும்புடன் கூடிய துண்டுகள்', 'Classic bone-in broiler chicken cuts for flavorful curries. Skin-on or skinless options configurable.', '/images/products/chicken-curry.jpg', 1, 0, 1, 1, 'curry_medium,curry_small', 7);

-- Chicken 65 Fry Pieces (Plain fresh cut, unseasoned)
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_fry_pieces', 'cat_curry_fry', 'chicken-65-fry-pieces', 'Chicken 65 Fry Pieces', 'சிக்கன் 65 வறுவல் துண்டுகள் (மசாலா இல்லாதது)', 'Fresh plain fry-cut pieces ready for home masala', 'வீட்டு மசாலா சேர்த்து வறுக்க ஏற்ற சிறிய துண்டுகள்', 'Fresh broiler chicken cut cleanly into bite-size pieces. Plain fresh meat only.', '/images/products/chicken-65-fry.jpg', 1, 1, 1, 0, 'fry_bite_size', 8);

-- Chicken Curry Pieces
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_curry_cut', 'cat_curry_fry', 'chicken-curry-pieces', 'Chicken Curry Pieces', 'சிக்கன் குழம்பு துண்டுகள்', 'Standard medium pieces for family gravies', 'குடும்ப குழம்புகளுக்கு ஏற்ற சரியான அளவு துண்டுகள்', 'Freshly cut balanced mix of bone and meat pieces designed for traditional Tamil Nadu chicken kuzhambu.', '/images/products/chicken-curry-cut.jpg', 1, 0, 1, 0, 'curry_medium,curry_small', 9);

-- Chicken Liver
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_liver', 'cat_specialty', 'chicken-liver', 'Chicken Liver', 'சிக்கன் ஈரல்', 'Fresh cleaned broiler liver', 'சுத்தமான புதிய பிராய்லர் ஈரல்', 'Fresh broiler liver, rich in iron and nutrients. Thoroughly cleaned and prepared upon order.', '/images/products/chicken-liver.jpg', 1, 0, 0, 0, 'standard_cut', 10);

-- Chicken Feet
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_feet', 'cat_specialty', 'chicken-feet', 'Chicken Feet', 'சிக்கன் கால் துண்டுகள் (சூப்)', 'Cleaned and prepped for collagen soup', 'சூப் மற்றும் ரசத்திற்கு ஏற்ற சுத்தப்படுத்திய கால்கள்', 'Cleaned and nail-trimmed broiler chicken feet, popular for hearty collagen soups and broths.', '/images/products/chicken-feet.jpg', 1, 0, 0, 0, 'standard_cut', 11);

-- Chicken Biryani Cut
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_biryani_cut', 'cat_curry_fry', 'chicken-biryani-cut', 'Chicken Biryani Cut (Large Cuts)', 'சிக்கன் பிரியாணி கட் (பெரிய துண்டுகள்)', 'Large, succulent bone-in cuts specially portioned for authentic biryani', 'பிரியாணிக்கு ஏற்ற பெரிய அளவிலான எலும்புடன் கூடிய துண்டுகள்', 'Generously sized broiler chicken cuts on the bone. Larger piece sizes retain juices and remain tender during slow dum cooking.', '/images/products/chicken-curry.jpg', 1, 1, 1, 1, 'biryani_large', 12);

-- Chicken Lollipop Cut
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_lollipop', 'cat_special', 'chicken-lollipop', 'Chicken Lollipop Cut', 'சிக்கன் லாலிபாப் கட்', 'Frenched chicken winglets expertly cut and pushed into clean lollipops', 'கைப்பிடி போன்ற எலும்புடன் கூடிய பிரெஷ் சிக்கன் லாலிபாப்', 'Fresh broiler chicken winglets frenched by hand into convenient lollipop shapes. Plain fresh meat, ready for battering.', '/images/products/chicken-lollipop.jpg', 1, 0, 1, 0, 'lollipop_cut', 13);

-- Fresh Chicken Keema (Mince)
INSERT OR IGNORE INTO products (id, category_id, slug, name_en, name_ta, short_desc_en, short_desc_ta, description_en, description_ta, image_url, is_available, is_featured, is_popular, allow_skin_selection, supported_cuts, display_order)
VALUES ('prod_keema', 'cat_special', 'fresh-chicken-keema', 'Fresh Chicken Keema (Mince)', 'சிக்கன் கொத்துக்கறி (கீமா)', '100% boneless breast and thigh mince. Zero gristle, ground fresh on order', '100% எலும்பில்லாத புதிய சிக்கன் கொத்துக்கறி', 'Fresh broiler breast and thigh meat ground clean to order. Ideal for chicken kola urundai, samosas, and keema curry.', '/images/products/chicken-keema.jpg', 1, 0, 1, 0, 'keema_mince', 14);

-- 4. Initial Package Sizes & Independent Prices
-- Chicken Breast Variants
INSERT OR IGNORE INTO product_variants (id, product_id, weight_grams, weight_label_en, weight_label_ta, price, original_price, is_available, stock_count, low_stock_threshold)
VALUES
  ('var_breast_250', 'prod_breast', 250, '250g', '250 கிராம்', 85.0, NULL, 1, 40, 10),
  ('var_breast_500', 'prod_breast', 500, '500g', '500 கிராம்', 160.0, NULL, 1, 35, 10),
  ('var_breast_1000', 'prod_breast', 1000, '1 kg', '1 கிலோ', 310.0, NULL, 1, 25, 5),
  ('var_breast_2000', 'prod_breast', 2000, '2 kg', '2 கிலோ', 610.0, NULL, 1, 15, 3);

-- Chicken Curry Pieces Variants
INSERT OR IGNORE INTO product_variants (id, product_id, weight_grams, weight_label_en, weight_label_ta, price, original_price, is_available, stock_count, low_stock_threshold)
VALUES
  ('var_curry_500', 'prod_curry_cut', 500, '500g', '500 கிராம்', 130.0, NULL, 1, 50, 15),
  ('var_curry_1000', 'prod_curry_cut', 1000, '1 kg', '1 கிலோ', 250.0, NULL, 1, 45, 10),
  ('var_curry_2000', 'prod_curry_cut', 2000, '2 kg', '2 கிலோ', 490.0, NULL, 1, 20, 5);

-- Boneless Chicken Variants
INSERT OR IGNORE INTO product_variants (id, product_id, weight_grams, weight_label_en, weight_label_ta, price, original_price, is_available, stock_count, low_stock_threshold)
VALUES
  ('var_bone_250', 'prod_boneless', 250, '250g', '250 கிராம்', 90.0, NULL, 1, 30, 8),
  ('var_bone_500', 'prod_boneless', 500, '500g', '500 கிராம்', 170.0, NULL, 1, 30, 8),
  ('var_bone_1000', 'prod_boneless', 1000, '1 kg', '1 கிலோ', 330.0, NULL, 1, 20, 5),
  ('var_bone_2000', 'prod_boneless', 2000, '2 kg', '2 கிலோ', 650.0, NULL, 1, 10, 3);

-- Chicken 65 Fry Pieces Variants
INSERT OR IGNORE INTO product_variants (id, product_id, weight_grams, weight_label_en, weight_label_ta, price, original_price, is_available, stock_count, low_stock_threshold)
VALUES
  ('var_fry_500', 'prod_fry_pieces', 500, '500g', '500 கிராம்', 140.0, NULL, 1, 40, 10),
  ('var_fry_1000', 'prod_fry_pieces', 1000, '1 kg', '1 கிலோ', 270.0, NULL, 1, 30, 8);

-- Chicken Leg Pieces Variants
INSERT OR IGNORE INTO product_variants (id, product_id, weight_grams, weight_label_en, weight_label_ta, price, original_price, is_available, stock_count, low_stock_threshold)
VALUES
  ('var_leg_500', 'prod_leg', 500, '500g (Approx 4 pcs)', '500 கிராம் (சுமார் 4 துண்டுகள்)', 150.0, NULL, 1, 25, 6),
  ('var_leg_1000', 'prod_leg', 1000, '1 kg (Approx 8 pcs)', '1 கிலோ (சுமார் 8 துண்டுகள்)', 290.0, NULL, 1, 20, 5);

-- Chicken Biryani Cut Variants
INSERT OR IGNORE INTO product_variants (id, product_id, weight_grams, weight_label_en, weight_label_ta, price, original_price, is_available, stock_count, low_stock_threshold)
VALUES
  ('var_biryani_500', 'prod_biryani_cut', 500, '500g', '500 கிராம்', 140.0, NULL, 1, 30, 5),
  ('var_biryani_1000', 'prod_biryani_cut', 1000, '1 kg', '1 கிலோ', 270.0, NULL, 1, 25, 5);

-- Chicken Lollipop Variants
INSERT OR IGNORE INTO product_variants (id, product_id, weight_grams, weight_label_en, weight_label_ta, price, original_price, is_available, stock_count, low_stock_threshold)
VALUES
  ('var_lollipop_500', 'prod_lollipop', 500, '500g (Approx 8-10 pcs)', '500 கிராம் (சுமார் 8-10 துண்டுகள்)', 175.0, NULL, 1, 20, 4);

-- Fresh Chicken Keema Variants
INSERT OR IGNORE INTO product_variants (id, product_id, weight_grams, weight_label_en, weight_label_ta, price, original_price, is_available, stock_count, low_stock_threshold)
VALUES
  ('var_keema_500', 'prod_keema', 500, '500g', '500 கிராம்', 180.0, NULL, 1, 25, 5);

-- 5. Default Staff Accounts (Owner, Manager, Staff)
-- In production, passwords are salt-hashed. Initial setup accounts:
INSERT OR IGNORE INTO staff_users (id, username, phone, full_name, password_hash, salt, role, is_active)
VALUES
  ('stf_owner', 'owner', '+919843599030', 'Sundar (Shop Owner)', 'raakky2026', 'salt_01', 'OWNER', 1),
  ('stf_manager', 'manager', '+919843599031', 'Kavitha (Operations Manager)', 'raakky2026', 'salt_02', 'MANAGER', 1),
  ('stf_cutting', 'staff', '+919843599032', 'Murugan (Cutting & Dispatch Staff)', 'raakky2026', 'salt_03', 'STAFF', 1);

-- 6. Initialize Invoice Sequence for 2026
INSERT OR IGNORE INTO invoice_sequences (year, last_seq) VALUES (2026, 0);
