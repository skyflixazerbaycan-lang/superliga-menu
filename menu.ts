// ─────────────────────────────────────────────────────────────
//  MENYU MƏLUMATLARI
//  Məhsul əlavə etmək, silmək, qiymət və ya şəkil dəyişmək üçün
//  yalnız bu faylı redaktə edin. Hər kateqoriyanın "products"
//  siyahısı hazırda boşdur.
//
//  Məhsul nümunəsinin formatı (kopyalayıb "products: [ ... ]" içinə yazın):
//
//    {
//      id: 'unikal-kod',             // təkrarlanmayan qısa kod
//      name: 'Məhsulun adı',
//      price: 0,                     // AZN ilə, məsələn 2.5
//      description: 'Qısa açıqlama', // istəyə bağlı
//      image: '/menu/sekil.jpg',     // şəkli public/menu qovluğuna qoyun (istəyə bağlı)
//      badge: 'Yeni',                // istəyə bağlı nişan
//      available: true,              // false olsa kartda "Bitib" yazılır
//    },
// ─────────────────────────────────────────────────────────────

export type Product = {
  id: string;
  name: string;
  price: number;
  description?: string;
  image?: string;
  badge?: string;
  available?: boolean;
};

export type CategoryId = 'atisdirmaliqlar' | 'yemekler' | 'soyuq-ickiler' | 'isti-ickiler' | 'setler';

export type Category = {
  id: CategoryId;
  title: string;
  tagline: string;
  accent: string; // kateqoriyanın neon rəngi
  products: Product[];
};

export const categories: Category[] = [
  {
    id: 'atisdirmaliqlar',
    title: 'ATIŞDIRMALIQLAR',
    tagline: 'Oyun arası qəlyanaltı',
    accent: '#ff3ecf',
    products: [],
  },
  {
    id: 'yemekler',
    title: 'YEMƏKLƏR',
    tagline: 'Doyurucu seçimlər',
    accent: '#ff2d55',
    products: [],
  },
  {
    id: 'soyuq-ickiler',
    title: 'SOYUQ İÇKİLƏR',
    tagline: 'Sərinləşdirici içkilər',
    accent: '#3de8ff',
    products: [],
  },
  {
    id: 'isti-ickiler',
    title: 'İSTİ İÇKİLƏR',
    tagline: 'İsidən içkilər',
    accent: '#9d5cff',
    products: [],
  },
  {
    id: 'setler',
    title: 'SETLƏR',
    tagline: 'Dostlarla birlikdə',
    accent: '#4d7cff',
    products: [],
  },
];

export const formatPrice = (price: number) => `${price.toFixed(2)} AZN`;

// ── Saytın əsas parametrləri ──
export const SITE = {
  brand: 'SUPER LIGA',
  brandSub: 'GAME CENTER',
  branch: 'Bayıl filialı',
  address: 'Bayıl, 8-ci Polis Bölməsinin aşağısı',
  tiktok: 'superliga.az',
  currency: 'AZN',

  // Giriş ekranında arxa fonda oynayan YouTube videosunun ID-si
  // (https://www.youtube.com/watch?v=322VYTJtesE → "322VYTJtesE")
  youtubeId: '322VYTJtesE',

  // Arxa fon musiqisi (YouTube ID-si). Musiqi ilk toxunuşda başlayır.
  // (https://www.youtube.com/watch?v=Vh_3zdmaHbk → "Vh_3zdmaHbk"). Söndürmək üçün '' yazın.
  musicId: 'Vh_3zdmaHbk',
  musicVolume: 60, // səs səviyyəsi 0–100

  // Video bu müddətdə başlamasa, alternativ animasiyalı fon qalır (millisaniyə)
  videoTimeoutMs: 7000,
};
