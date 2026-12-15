import { BusinessType, ProductCategory } from '../types/sukipay';

export interface PresetProductItem {
  name: string;
  category: ProductCategory;
  unit: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  sku: string;
}

export const BUSINESS_SAMPLE_CATALOGS: Record<BusinessType, PresetProductItem[]> = {
  'Sari-Sari Store': [
    { name: 'Lucky Me Pancit Canton', category: 'Noodles at Kape', unit: 'pack', price: 16, cost: 12.5, stock: 24, minStock: 10, sku: 'SS-CANTON' },
    { name: 'Coca-Cola Mismo 295ml', category: 'Inumin', unit: 'bote', price: 20, cost: 15.5, stock: 18, minStock: 8, sku: 'SS-COKE' },
    { name: 'Ligo Sardines 155g', category: 'De-lata', unit: 'lata', price: 26, cost: 21, stock: 15, minStock: 6, sku: 'SS-LIGO' },
    { name: 'Nescafe 3-in-1 Twin Pack', category: 'Noodles at Kape', unit: 'sachet', price: 15, cost: 11.75, stock: 20, minStock: 8, sku: 'SS-KAPE' },
  ],
  'Mini Grocery': [
    { name: 'Bigas Sinandomeng 1kg', category: 'Iba pa', unit: 'kilo', price: 56, cost: 48, stock: 40, minStock: 15, sku: 'MG-BIGAS-1K' },
    { name: 'Alaska Evaporated Milk 370ml', category: 'De-lata', unit: 'lata', price: 42, cost: 35, stock: 24, minStock: 8, sku: 'MG-EVAP' },
    { name: 'Mantika Palm Oil 1 Liter', category: 'Iba pa', unit: 'bote', price: 95, cost: 80, stock: 16, minStock: 6, sku: 'MG-OIL-1L' },
    { name: 'Tide Powder Sachet 80g', category: 'Pansarili', unit: 'sachet', price: 18, cost: 14, stock: 30, minStock: 10, sku: 'MG-TIDE' },
  ],
  'Bakery / Panaderya': [
    { name: 'Mainit na Pandesal (10 pcs)', category: 'Tinapay at Pastry', unit: 'supot', price: 30, cost: 16, stock: 45, minStock: 10, sku: 'BK-PANDESAL' },
    { name: 'Spanish Bread', category: 'Tinapay at Pastry', unit: 'piraso', price: 10, cost: 5.5, stock: 50, minStock: 15, sku: 'BK-SPANISH' },
    { name: 'Ensaymada Special', category: 'Tinapay at Pastry', unit: 'piraso', price: 25, cost: 14, stock: 24, minStock: 8, sku: 'BK-ENSAY' },
    { name: 'Monay / Tasty Loaf', category: 'Tinapay at Pastry', unit: 'pack', price: 55, cost: 34, stock: 20, minStock: 6, sku: 'BK-LOAF' },
    { name: 'Kapeng Barako Cup', category: 'Inumin', unit: 'cup', price: 25, cost: 10, stock: 40, minStock: 10, sku: 'BK-KAPE' },
  ],
  'Barbeque / Ihaw-Ihaw': [
    { name: 'Pork Barbeque Stick', category: 'Lutong Ulam at BBQ', unit: 'stick', price: 25, cost: 14, stock: 60, minStock: 15, sku: 'BBQ-PORK' },
    { name: 'Isaw Baboy / Manok', category: 'Lutong Ulam at BBQ', unit: 'stick', price: 15, cost: 7, stock: 50, minStock: 15, sku: 'BBQ-ISAW' },
    { name: 'Betamax / Adidas', category: 'Lutong Ulam at BBQ', unit: 'stick', price: 15, cost: 7, stock: 40, minStock: 10, sku: 'BBQ-BETA' },
    { name: 'Inihaw na Liempo', category: 'Lutong Ulam at BBQ', unit: 'order', price: 135, cost: 85, stock: 18, minStock: 5, sku: 'BBQ-LIEMPO' },
    { name: 'Kanin / Puso', category: 'Lutong Ulam at BBQ', unit: 'order', price: 15, cost: 8, stock: 50, minStock: 12, sku: 'BBQ-KANIN' },
  ],
  'Restaurant / Kainan': [
    { name: 'Fried Chicken / Inasal Meal', category: 'Lutong Ulam at BBQ', unit: 'order', price: 165, cost: 95, stock: 30, minStock: 8, sku: 'RS-CHICK' },
    { name: 'Crispy Pork Sisig Platter', category: 'Lutong Ulam at BBQ', unit: 'order', price: 220, cost: 130, stock: 20, minStock: 5, sku: 'RS-SISIG' },
    { name: 'Bulalo / Sinigang Bowl', category: 'Lutong Ulam at BBQ', unit: 'bowl', price: 320, cost: 185, stock: 15, minStock: 4, sku: 'RS-SOUP' },
    { name: 'Garlic Rice / Steamed Rice', category: 'Lutong Ulam at BBQ', unit: 'order', price: 35, cost: 14, stock: 60, minStock: 15, sku: 'RS-RICE' },
    { name: 'Iced Tea / Calamansi Pitcher', category: 'Inumin', unit: 'pitcher', price: 120, cost: 45, stock: 20, minStock: 5, sku: 'RS-DRINK' },
  ],
  'Carenderia / Turo-Turo': [
    { name: 'Adobong Baboy / Manok', category: 'Lutong Ulam at BBQ', unit: 'order', price: 75, cost: 42, stock: 25, minStock: 6, sku: 'CR-ADOBO' },
    { name: 'Sinigang na Baboy', category: 'Lutong Ulam at BBQ', unit: 'order', price: 85, cost: 48, stock: 20, minStock: 5, sku: 'CR-SINIGANG' },
    { name: 'Ginisang Monggo / Gulay', category: 'Lutong Ulam at BBQ', unit: 'order', price: 45, cost: 22, stock: 25, minStock: 6, sku: 'CR-GULAY' },
    { name: 'Kanin (1 Cup)', category: 'Lutong Ulam at BBQ', unit: 'cup', price: 15, cost: 8, stock: 60, minStock: 15, sku: 'CR-KANIN' },
    { name: 'Sago’t Gulaman / Iced Tea', category: 'Inumin', unit: 'baso', price: 20, cost: 8, stock: 35, minStock: 10, sku: 'CR-DRINK' },
  ],
  'Coffee Shop / Milk Tea': [
    { name: 'Iced Spanish Latte 16oz', category: 'Inumin', unit: 'cup', price: 95, cost: 38, stock: 40, minStock: 10, sku: 'CF-SPANISH' },
    { name: 'Okinawa Milk Tea w/ Pearls', category: 'Inumin', unit: 'cup', price: 85, cost: 32, stock: 40, minStock: 10, sku: 'CF-OKINAWA' },
    { name: 'Americano (Hot / Iced)', category: 'Inumin', unit: 'cup', price: 75, cost: 25, stock: 50, minStock: 10, sku: 'CF-AMER' },
    { name: 'Blueberry Cheesecake Slice', category: 'Tinapay at Pastry', unit: 'slice', price: 110, cost: 58, stock: 12, minStock: 4, sku: 'CF-CAKE' },
  ],
  'Bookshop / School Supplies': [
    { name: 'Composition Notebook (80 Leaves)', category: 'Gamit sa Eskwela', unit: 'piraso', price: 28, cost: 19, stock: 60, minStock: 15, sku: 'BS-NB80' },
    { name: 'Ballpen Black / Blue', category: 'Gamit sa Eskwela', unit: 'piraso', price: 12, cost: 7.5, stock: 80, minStock: 20, sku: 'BS-PEN' },
    { name: 'Bond Paper A4 (20 Sheets)', category: 'Gamit sa Eskwela', unit: 'pack', price: 25, cost: 14, stock: 45, minStock: 10, sku: 'BS-A4' },
    { name: 'Yellow Pad Paper', category: 'Gamit sa Eskwela', unit: 'pad', price: 45, cost: 30, stock: 30, minStock: 8, sku: 'BS-YPAD' },
  ],
  'Baratilyo / General Merchandise': [
    { name: 'Plastic Basin / Timba', category: 'Hardware at Gamit', unit: 'piraso', price: 85, cost: 55, stock: 25, minStock: 6, sku: 'BR-TIMBA' },
    { name: 'Hanger Set (10 pcs)', category: 'Pansarili', unit: 'pack', price: 60, cost: 38, stock: 35, minStock: 10, sku: 'BR-HANG' },
    { name: 'Stainless Sandok / Kutsara Set', category: 'Iba pa', unit: 'set', price: 95, cost: 60, stock: 20, minStock: 5, sku: 'BR-SANDOK' },
    { name: 'Doormat / Basahan Bundle', category: 'Pansarili', unit: 'pack', price: 50, cost: 30, stock: 40, minStock: 10, sku: 'BR-MAT' },
    { name: 'Tsinelas Pang-bahay', category: 'Damit at Ukay-Ukay', unit: 'pares', price: 75, cost: 45, stock: 30, minStock: 8, sku: 'BR-TSIN' },
  ],
  'Pharmacy / Botika': [
    { name: 'Paracetamol 500mg (10s)', category: 'Gamot at Kalusugan', unit: 'banig', price: 50, cost: 38, stock: 40, minStock: 10, sku: 'PH-PARA' },
    { name: 'Vitamin C 500mg (10s)', category: 'Gamot at Kalusugan', unit: 'banig', price: 75, cost: 55, stock: 30, minStock: 8, sku: 'PH-VITC' },
    { name: 'Isopropyl Alcohol 70% 250ml', category: 'Gamot at Kalusugan', unit: 'bote', price: 65, cost: 48, stock: 24, minStock: 6, sku: 'PH-ALC' },
    { name: 'Oral Rehydration / Antacid', category: 'Gamot at Kalusugan', unit: 'sachet', price: 22, cost: 15, stock: 35, minStock: 10, sku: 'PH-ORS' },
    { name: 'First Aid Bandage / Mask Pack', category: 'Pansarili', unit: 'pack', price: 35, cost: 22, stock: 25, minStock: 8, sku: 'PH-AID' },
  ],
  'Meat Shop / Karnehan': [
    { name: 'Pork Kasim / Pigue (1kg)', category: 'Karne at Isda', unit: 'kilo', price: 340, cost: 285, stock: 25, minStock: 6, sku: 'MS-KASIM' },
    { name: 'Pork Liempo (1kg)', category: 'Karne at Isda', unit: 'kilo', price: 380, cost: 320, stock: 20, minStock: 5, sku: 'MS-LIEMPO' },
    { name: 'Whole Dressed Chicken (1kg)', category: 'Karne at Isda', unit: 'kilo', price: 210, cost: 170, stock: 30, minStock: 8, sku: 'MS-CHICK' },
    { name: 'Ground Pork Giniling (500g)', category: 'Karne at Isda', unit: 'pack', price: 175, cost: 145, stock: 20, minStock: 5, sku: 'MS-GINIL' },
  ],
  'Hardware / Construction': [
    { name: 'Portland Cement 40kg', category: 'Hardware at Gamit', unit: 'sako', price: 245, cost: 215, stock: 40, minStock: 10, sku: 'HW-CEMENT' },
    { name: 'Common Wire Nails (1kg)', category: 'Hardware at Gamit', unit: 'kilo', price: 85, cost: 65, stock: 30, minStock: 8, sku: 'HW-NAILS' },
    { name: 'PVC Pipe 1/2" (3 meters)', category: 'Hardware at Gamit', unit: 'habang', price: 110, cost: 82, stock: 25, minStock: 6, sku: 'HW-PVC12' },
    { name: 'Boysen Latex White 1 Liter', category: 'Hardware at Gamit', unit: 'lata', price: 230, cost: 185, stock: 18, minStock: 5, sku: 'HW-PAINT' },
  ],
  'Canteen / Food Stall': [
    { name: 'Silog Meal (Tapsilog / Longsilog)', category: 'Lutong Ulam at BBQ', unit: 'order', price: 85, cost: 48, stock: 35, minStock: 8, sku: 'CT-SILOG' },
    { name: 'Pancit Bihon / Palabok', category: 'Lutong Ulam at BBQ', unit: 'order', price: 55, cost: 28, stock: 30, minStock: 8, sku: 'CT-PANCIT' },
    { name: 'Cheeseburger / Hotdog Sandwich', category: 'Tinapay at Pastry', unit: 'piraso', price: 40, cost: 22, stock: 30, minStock: 8, sku: 'CT-BURG' },
    { name: 'Bottled Water 500ml', category: 'Inumin', unit: 'bote', price: 20, cost: 10, stock: 48, minStock: 12, sku: 'CT-WATER' },
  ],
  'Fish Vendor / Isdaan': [
    { name: 'Bangus (1kg)', category: 'Karne at Isda', unit: 'kilo', price: 220, cost: 175, stock: 25, minStock: 6, sku: 'FV-BANGUS' },
    { name: 'Tilapia Sariwa (1kg)', category: 'Karne at Isda', unit: 'kilo', price: 170, cost: 135, stock: 30, minStock: 8, sku: 'FV-TILAPIA' },
    { name: 'Galunggong (1kg)', category: 'Karne at Isda', unit: 'kilo', price: 240, cost: 195, stock: 20, minStock: 5, sku: 'FV-GG' },
    { name: 'Hipon / Sugpo (500g)', category: 'Karne at Isda', unit: 'pack', price: 260, cost: 215, stock: 15, minStock: 4, sku: 'FV-HIPON' },
  ],
  'Dried Fish Vendor / Tuyo at Daing': [
    { name: 'Tuyo Hawot / Tamban (250g)', category: 'Tuyo at Daing', unit: 'pack', price: 85, cost: 60, stock: 35, minStock: 10, sku: 'DF-TUYO' },
    { name: 'Daing na Bangus (Boneless)', category: 'Tuyo at Daing', unit: 'pack', price: 180, cost: 135, stock: 25, minStock: 6, sku: 'DF-DAING' },
    { name: 'Danggit Cebu (250g)', category: 'Tuyo at Daing', unit: 'pack', price: 240, cost: 185, stock: 20, minStock: 5, sku: 'DF-DANGGIT' },
    { name: 'Pusit Dried / Dilis (250g)', category: 'Tuyo at Daing', unit: 'pack', price: 160, cost: 120, stock: 25, minStock: 6, sku: 'DF-PUSIT' },
    { name: 'Tinapa Galunggong (5 pcs)', category: 'Tuyo at Daing', unit: 'pack', price: 110, cost: 80, stock: 25, minStock: 6, sku: 'DF-TINAPA' },
  ],
  'Fruits and Vegetables Stand': [
    { name: 'Saging Lakatan (1kg)', category: 'Prutas at Gulay', unit: 'kilo', price: 85, cost: 65, stock: 30, minStock: 8, sku: 'FG-SAGING' },
    { name: 'Mangga Hinog (1kg)', category: 'Prutas at Gulay', unit: 'kilo', price: 130, cost: 95, stock: 25, minStock: 6, sku: 'FG-MANGGA' },
    { name: 'Kamatis at Sibuyas (500g)', category: 'Prutas at Gulay', unit: 'pack', price: 75, cost: 55, stock: 30, minStock: 8, sku: 'FG-SIBUYAS' },
    { name: 'Talong / Okra / Sitaw Tali', category: 'Prutas at Gulay', unit: 'tali', price: 45, cost: 28, stock: 35, minStock: 10, sku: 'FG-GULAY' },
    { name: 'Pakwan / Melon (Buo)', category: 'Prutas at Gulay', unit: 'piraso', price: 140, cost: 95, stock: 15, minStock: 4, sku: 'FG-PAKWAN' },
  ],
  'RTW / Clothing Store': [
    { name: 'Cotton Plain T-Shirt', category: 'Damit at Ukay-Ukay', unit: 'piraso', price: 180, cost: 105, stock: 40, minStock: 10, sku: 'RTW-TEE' },
    { name: 'Denim / Cargo Shorts', category: 'Damit at Ukay-Ukay', unit: 'piraso', price: 280, cost: 170, stock: 25, minStock: 6, sku: 'RTW-SHORT' },
    { name: 'Blouse / Polo Shirt', category: 'Damit at Ukay-Ukay', unit: 'piraso', price: 320, cost: 195, stock: 25, minStock: 6, sku: 'RTW-POLO' },
    { name: 'Duster / Pambahay Dress', category: 'Damit at Ukay-Ukay', unit: 'piraso', price: 160, cost: 95, stock: 30, minStock: 8, sku: 'RTW-DRESS' },
    { name: 'Medyas / Socks (3-Pack)', category: 'Damit at Ukay-Ukay', unit: 'pack', price: 120, cost: 70, stock: 35, minStock: 8, sku: 'RTW-SOCKS' },
  ],
  'Ukay-Ukay': [
    { name: 'Ukay Selected Tops / Blouse', category: 'Damit at Ukay-Ukay', unit: 'piraso', price: 100, cost: 40, stock: 45, minStock: 10, sku: 'UK-TOPS' },
    { name: 'Ukay Branded T-Shirt', category: 'Damit at Ukay-Ukay', unit: 'piraso', price: 120, cost: 50, stock: 40, minStock: 10, sku: 'UK-TEE' },
    { name: 'Ukay Denim Jeans / Pants', category: 'Damit at Ukay-Ukay', unit: 'piraso', price: 180, cost: 75, stock: 30, minStock: 8, sku: 'UK-JEANS' },
    { name: 'Ukay Jacket / Hoodie', category: 'Damit at Ukay-Ukay', unit: 'piraso', price: 220, cost: 95, stock: 20, minStock: 5, sku: 'UK-JACKET' },
    { name: 'Ukay Bag / Cap', category: 'Damit at Ukay-Ukay', unit: 'piraso', price: 150, cost: 60, stock: 25, minStock: 6, sku: 'UK-BAG' },
  ],
  'Cellphone Accessories': [
    { name: 'Tempered Glass (Full Screen)', category: 'Gadget at Accessories', unit: 'piraso', price: 100, cost: 35, stock: 50, minStock: 12, sku: 'CP-TG' },
    { name: 'Type-C / Lightning Fast Cable', category: 'Gadget at Accessories', unit: 'piraso', price: 150, cost: 65, stock: 40, minStock: 10, sku: 'CP-CABLE' },
    { name: '20W Fast Charger Adapter', category: 'Gadget at Accessories', unit: 'piraso', price: 250, cost: 120, stock: 25, minStock: 6, sku: 'CP-CHRG' },
    { name: 'Shockproof Clear Phone Case', category: 'Gadget at Accessories', unit: 'piraso', price: 120, cost: 45, stock: 45, minStock: 10, sku: 'CP-CASE' },
    { name: 'Bluetooth / Wired Earphones', category: 'Gadget at Accessories', unit: 'piraso', price: 280, cost: 140, stock: 20, minStock: 5, sku: 'CP-EAR' },
  ],
  'Flower Shop': [
    { name: 'Rose Bouquet (3 Stems)', category: 'Bulaklak at Regalo', unit: 'bouquet', price: 350, cost: 180, stock: 20, minStock: 5, sku: 'FL-ROSE3' },
    { name: 'Sunflower Arrangement', category: 'Bulaklak at Regalo', unit: 'bouquet', price: 450, cost: 230, stock: 15, minStock: 4, sku: 'FL-SUN' },
    { name: 'Sympathy / Funeral Stand', category: 'Bulaklak at Regalo', unit: 'order', price: 1200, cost: 650, stock: 10, minStock: 2, sku: 'FL-STAND' },
    { name: 'Fresh Sampaguita Garland', category: 'Bulaklak at Regalo', unit: 'piraso', price: 30, cost: 15, stock: 50, minStock: 12, sku: 'FL-SAMP' },
    { name: 'Gift Ribbon & Greeting Card', category: 'Bulaklak at Regalo', unit: 'piraso', price: 45, cost: 20, stock: 40, minStock: 10, sku: 'FL-CARD' },
  ],
  'Iba pang Negosyo': [
    { name: 'Pangunahing Produkto / Serbisyo', category: 'Iba pa', unit: 'piraso', price: 50, cost: 30, stock: 25, minStock: 5, sku: 'BIZ-ITEM-1' },
    { name: 'Espesyal na Produkto / Serbisyo', category: 'Iba pa', unit: 'order', price: 120, cost: 75, stock: 15, minStock: 4, sku: 'BIZ-ITEM-2' },
  ],
};
