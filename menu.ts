// ─────────────────────────────────────────────────────────────
//  MENYU AYARLARI
//  Məhsullar artıq bu faylda deyil: onları admin paneldən əlavə edin,
//  silin, qiymətini və şəklini dəyişin → superligaclub.com/#admin
//  Bu faylda yalnız kateqoriyalar və saytın ümumi ayarları qalır.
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
};

export const categories: Category[] = [
  {
    id: 'atisdirmaliqlar',
    title: 'ATIŞDIRMALIQLAR',
    tagline: 'Oyun arası qəlyanaltı',
    accent: '#ff3ecf',
  },
  {
    id: 'yemekler',
    title: 'YEMƏKLƏR',
    tagline: 'Doyurucu seçimlər',
    accent: '#ff2d55',
  },
  {
    id: 'soyuq-ickiler',
    title: 'SOYUQ İÇKİLƏR',
    tagline: 'Sərinləşdirici içkilər',
    accent: '#3de8ff',
  },
  {
    id: 'isti-ickiler',
    title: 'İSTİ İÇKİLƏR',
    tagline: 'İsidən içkilər',
    accent: '#9d5cff',
  },
  {
    id: 'setler',
    title: 'SETLƏR',
    tagline: 'Dostlarla birlikdə',
    accent: '#4d7cff',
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
