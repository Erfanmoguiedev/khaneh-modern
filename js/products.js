/* ============================================================
   خانه‌مدرن: داده‌های محصولات، دسته‌بندی‌ها، برندها و نظرات
   تمامی قیمت‌ها، موجودی‌ها، نظرات و اطلاعات این فایل نمایشی هستند.
   ============================================================ */
(function () {
  'use strict';

  var KM = (window.KM = window.KM || {});

  /* ---------- ابزارهای مشترک ---------- */
  var faNum = function (n) {
    try {
      return Number(n).toLocaleString('fa-IR');
    } catch (e) {
      return String(n);
    }
  };

  var toFaDigits = function (value) {
    var digits = '۰۱۲۳۴۵۶۷۸۹';
    return String(value).replace(/\d/g, function (d) {
      return digits.charAt(Number(d));
    });
  };

  var padFa = function (n, len) {
    var s = String(Math.max(0, Number(n) || 0));
    while (s.length < (len || 2)) s = '0' + s;
    return toFaDigits(s);
  };

  var normalize = function (input) {
    var s = String(input == null ? '' : input);
    s = s
      .replace(/[\u200c\u200d\u200e\u200f\u202a-\u202e]/g, ' ')
      .replace(/[يى]/g, 'ی')
      .replace(/[ك]/g, 'ک')
      .replace(/[ۀة]/g, 'ه')
      .replace(/[أإآا]/g, 'ا')
      .replace(/[ؤ]/g, 'و')
      .replace(/[ئ]/g, 'ی')
      .replace(/[٠-٩]/g, function (d) {
        return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d));
      })
      .replace(/[۰-۹]/g, function (d) {
        return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
      })
      .replace(/[ًٌٍَُِّْـ]/g, '')
      .toLowerCase();
    return s.replace(/\s+/g, ' ').trim();
  };

  var escapeHtml = function (value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  KM.utils = {
    fa: faNum,
    toFaDigits: toFaDigits,
    padFa: padFa,
    normalize: normalize,
    esc: escapeHtml,
    price: function (n) {
      return faNum(n) + ' تومان';
    }
  };

  /* ---------- پیکربندی نمایشی ---------- */
  KM.config = {
    countdownTarget: '2027-09-22T23:59:59+03:30',
    countdownLabel: 'چهارشنبه ۳۱ شهریور ۱۴۰۶',
    priceFloor: 5000000,
    priceCeil: 80000000,
    priceStep: 500000,
    maxQty: 9,
    maxRecent: 8,
    maxRecentShown: 4,
    keys: {
      cart: 'km_cart_v1',
      wishlist: 'km_wishlist_v1',
      recent: 'km_recent_v1',
      newsletter: 'km_newsletter_v1',
      account: 'km_account_v1'
    }
  };

  /* ---------- دسته‌بندی‌ها ---------- */
  KM.categories = [
    {
      key: 'fridge',
      name: 'یخچال و فریزر',
      cardTitle: 'یخچال و فریزر',
      image: 'assets/images/refrigerator-samsung.jpg',
      imageAlt: 'یخچال ساید بای ساید سامسونگ به رنگ نقره‌ای',
      nav: true
    },
    {
      key: 'washing',
      name: 'ماشین لباسشویی',
      cardTitle: 'ماشین لباسشویی',
      image: 'assets/images/washing-bosch.jpg',
      imageAlt: 'ماشین لباسشویی درب‌جلو بوش به رنگ سفید',
      nav: true
    },
    {
      key: 'tv',
      name: 'تلویزیون',
      cardTitle: 'تلویزیون',
      image: 'assets/images/tv-lg-oled.jpg',
      imageAlt: 'تلویزیون اولد ال‌جی با تصویر رنگی',
      nav: true
    },
    {
      key: 'dishwasher',
      name: 'ماشین ظرفشویی',
      cardTitle: 'ماشین ظرفشویی',
      image: 'assets/images/dishwasher-bosch.jpg',
      imageAlt: 'ماشین ظرفشویی بوش به رنگ سفید',
      nav: true
    },
    {
      key: 'cooking',
      name: 'لوازم پخت‌وپز',
      cardTitle: 'اجاق گاز و فر',
      image: 'assets/images/stove-daewoo.jpg',
      imageAlt: 'اجاق گاز پنج شعله دوو با فر بزرگ',
      nav: true
    },
    {
      key: 'vacuum',
      name: 'جاروبرقی',
      cardTitle: 'جاروبرقی',
      image: 'assets/images/vacuum-philips.jpg',
      imageAlt: 'جاروبرقی کیسه‌دار فیلیپس به رنگ آبی و مشکی',
      nav: false
    },
    {
      key: 'cooling',
      name: 'کولر و تهویه',
      cardTitle: 'کولر و تهویه',
      image: 'assets/images/ac-samsung.jpg',
      imageAlt: 'کولر گازی دیواری سامسونگ به رنگ سفید',
      nav: false
    },
    {
      key: 'small',
      name: 'لوازم کوچک آشپزخانه',
      cardTitle: 'لوازم کوچک آشپزخانه',
      image: 'assets/images/airfryer-tefal.jpg',
      imageAlt: 'سرخ‌کن بدون روغن تفال به رنگ مشکی و نقره‌ای',
      nav: false
    }
  ];

  /* گروه «سایر محصولات» برای ناوبری */
  KM.otherCategory = {
    key: 'other',
    name: 'سایر محصولات',
    members: ['vacuum', 'cooling', 'small']
  };

  /* ---------- برندها ---------- */
  KM.brands = [
    { key: 'samsung', name: 'سامسونگ', latin: 'Samsung', featured: true },
    { key: 'lg', name: 'ال‌جی', latin: 'LG', featured: true },
    { key: 'bosch', name: 'بوش', latin: 'Bosch', featured: true },
    { key: 'philips', name: 'فیلیپس', latin: 'Philips', featured: true },
    { key: 'tefal', name: 'تفال', latin: 'Tefal', featured: true },
    { key: 'daewoo', name: 'دوو', latin: 'Daewoo', featured: true },
    { key: 'panasonic', name: 'پاناسونیک', latin: 'Panasonic', featured: false },
    { key: 'delonghi', name: 'دِلونگی', latin: 'DeLonghi', featured: false }
  ];

  /* ---------- محصولات (۱۶ محصول) ---------- */
  var rawProducts = [
    {
      id: 'samsung-fridge',
      name: 'یخچال ساید بای ساید سامسونگ',
      brand: 'samsung',
      category: 'fridge',
      model: 'RS68A8841B1',
      oldPrice: 98500000,
      discount: 20,
      rating: 4.8,
      reviews: 214,
      sales: 1240,
      addedAt: '2026-10-12',
      shortSpec: '۴ درب · ۶۱۷ لیتر · آب‌ریز یخ‌ساز',
      image: 'assets/images/refrigerator-samsung.jpg',
      alt: 'یخچال چهار درب سامسونگ به رنگ نقره‌ای با آب‌ریز یخ‌ساز روی درب',
      colors: [
        { name: 'نقره‌ای', hex: '#C9CED6' },
        { name: 'مشکی مات', hex: '#232830' }
      ],
      keywords: 'samsung ساید بای ساید چهار درب 617 لیتری',
      specs: [
        ['نوع', 'ساید بای ساید چهار درب'],
        ['ظرفیت', '۶۱۷ لیتر'],
        ['کلاس انرژی', 'A++'],
        ['رنگ', 'نقره‌ای / مشکی مات'],
        ['گارانتی', '۱۸ ماه (نمایشی)']
      ],
      description:
        'یخچال چهار درب سامسونگ با خنک‌سازی مستقل هر محفظه، فضای کافی برای خرید هفتگی خانواده‌های پرجمعیت را فراهم می‌کند. آب‌ریز یخ‌ساز روی درب و کنترل دیجیتال دما، استفاده روزمره را ساده‌تر می‌کند.'
    },
    {
      id: 'lg-fridge',
      name: 'یخچال چهار درب ال‌جی مدل GR-X257',
      brand: 'lg',
      category: 'fridge',
      model: 'GR-X257MB',
      oldPrice: 72000000,
      discount: 12,
      rating: 4.6,
      reviews: 168,
      sales: 860,
      addedAt: '2026-09-18',
      shortSpec: 'چهار درب · ۶۲۶ لیتر · کمپرسور اینورتر',
      image: 'assets/images/refrigerator-lg.jpg',
      alt: 'یخچال چهار درب ال‌جی به رنگ سفید با بدنه ساده و مدرن',
      colors: [{ name: 'سفید', hex: '#F1F3F6' }],
      keywords: 'lg دوقلو 626 لیتری اینورتر linear',
      specs: [
        ['نوع', 'چهار درب'],
        ['ظرفیت', '۶۲۶ لیتر'],
        ['کمپرسور', 'اینورتر Linear'],
        ['رنگ', 'سفید'],
        ['گارانتی', '۱۸ ماه (نمایشی)']
      ],
      description:
        'یخچال چهار درب ال‌جی با کمپرسور اینورتر، مصرف انرژی بهینه و صدای کم را با هم ترکیب می‌کند. طراحی ساده و روشن آن با آشپزخانه‌های مینیمال هماهنگ است.'
    },
    {
      id: 'bosch-washing',
      name: 'ماشین لباسشویی ۹ کیلویی بوش',
      brand: 'bosch',
      category: 'washing',
      model: 'WAJ2846XIR',
      oldPrice: 42500000,
      discount: 15,
      rating: 4.8,
      reviews: 302,
      sales: 1530,
      addedAt: '2026-08-22',
      shortSpec: '۹ کیلوگرم · ۱۴۰۰ دور · سری ۶',
      image: 'assets/images/washing-bosch.jpg',
      alt: 'ماشین لباسشویی درب‌جلو بوش به رنگ سفید با صفحه کنترل دیجیتال',
      colors: [{ name: 'سفید', hex: '#F1F3F6' }],
      keywords: 'bosch 9 کیلو سری 6 1400 دور لباسشویی',
      specs: [
        ['ظرفیت', '۹ کیلوگرم'],
        ['سرعت چرخش', '۱۴۰۰ دور در دقیقه'],
        ['سری', 'سری ۶'],
        ['رنگ', 'سفید'],
        ['گارانتی', '۲۴ ماه (نمایشی)']
      ],
      description:
        'ماشین لباسشویی سری ۶ بوش با موتور بدون جاروبک و برنامه‌های شست‌وشوی هوشمند، لباس‌ها را با کمترین مصرف انرژی تمیز می‌کند. نمایشگر دیجیتال و قفل کودک، کنترل را آسان می‌کند.'
    },
    {
      id: 'samsung-washing',
      name: 'ماشین لباسشویی سامسونگ EcoBubble',
      brand: 'samsung',
      category: 'washing',
      model: 'WW85T4020CE',
      oldPrice: 35900000,
      discount: 10,
      rating: 4.5,
      reviews: 187,
      sales: 1110,
      addedAt: '2026-07-30',
      shortSpec: '۸.۵ کیلوگرم · فناوری حباب‌ساز',
      image: 'assets/images/washing-samsung.jpg',
      alt: 'ماشین لباسشویی درب‌جلو سامسونگ به رنگ سفید با درب بزرگ',
      colors: [{ name: 'سفید', hex: '#F1F3F6' }],
      keywords: 'samsung ecobubble 8.5 کیلو حباب ساز',
      specs: [
        ['ظرفیت', '۸.۵ کیلوگرم'],
        ['فناوری', 'EcoBubble حباب‌ساز'],
        ['سرعت چرخش', '۱۲۰۰ دور در دقیقه'],
        ['رنگ', 'سفید'],
        ['گارانتی', '۱۸ ماه (نمایشی)']
      ],
      description:
        'فناوری EcoBubble سامسونگ پیش از شروع شست‌وشو، پودر لباسشویی را به حباب تبدیل می‌کند تا شست‌وشو در آب سرد هم مؤثر باشد و به بافت لباس آسیب کمتری برسد.'
    },
    {
      id: 'lg-oled',
      name: 'تلویزیون اولد ۵۵ اینچ ال‌جی C4',
      brand: 'lg',
      category: 'tv',
      model: 'OLED55C4',
      oldPrice: 64000000,
      discount: 12,
      rating: 4.9,
      reviews: 241,
      sales: 980,
      addedAt: '2026-11-02',
      shortSpec: '۵۵ اینچ · 4K OLED · ۱۲۰ هرتز',
      image: 'assets/images/tv-lg-oled.jpg',
      alt: 'تلویزیون اولد ال‌جی با تصویر رنگی و پایه میزی روی پس‌زمینه سفید',
      colors: [{ name: 'مشکی', hex: '#16181C' }],
      keywords: 'lg oled evo c4 55 اینچ 4k 120hz',
      specs: [
        ['اندازه صفحه', '۵۵ اینچ'],
        ['نوع پنل', 'OLED evo'],
        ['وضوح تصویر', '4K UHD'],
        ['نرخ نوسازی', '۱۲۰ هرتز'],
        ['گارانتی', '۱۸ ماه (نمایشی)']
      ],
      description:
        'پنل OLED evo ال‌جی مشکی مطلق و رنگ‌های زنده را با زاویه دید وسیع ارائه می‌دهد. پردازنده نسل جدید، تصاویر سریع مثل ورزش و بازی را روان نگه می‌دارد.'
    },
    {
      id: 'samsung-qled',
      name: 'تلویزیون کوانتوم دات ۶۵ اینچ سامسونگ',
      brand: 'samsung',
      category: 'tv',
      model: 'QN65Q80D',
      oldPrice: 71500000,
      discount: 16,
      rating: 4.7,
      reviews: 156,
      sales: 720,
      addedAt: '2026-10-05',
      shortSpec: '۶۵ اینچ · QLED 4K · ۱۲۰ هرتز',
      image: 'assets/images/tv-samsung-qled.jpg',
      alt: 'تلویزیون کوانتوم دات سامسونگ با تصویر آبی و بنفش و لوگوی QLED',
      colors: [{ name: 'مشکی', hex: '#16181C' }],
      keywords: 'samsung qled q80d 65 اینچ کوانتوم دات',
      specs: [
        ['اندازه صفحه', '۶۵ اینچ'],
        ['نوع پنل', 'QLED'],
        ['وضوح تصویر', '4K UHD'],
        ['نرخ نوسازی', '۱۲۰ هرتز'],
        ['گارانتی', '۱۸ ماه (نمایشی)']
      ],
      description:
        'تلویزیون QLED سامسونگ با لایه کوانتوم دات، روشنایی بالا و رنگ‌های پرقدرت را در ابعاد ۶۵ اینچ به اتاق نشیمن شما می‌آورد. حالت بازی با تأخیر کم، تجربه کنسول را کامل می‌کند.'
    },
    {
      id: 'bosch-dishwasher',
      name: 'ماشین ظرفشویی ۱۴ نفره بوش',
      brand: 'bosch',
      category: 'dishwasher',
      model: 'SMS4HVI60B',
      oldPrice: 48900000,
      discount: 20,
      rating: 4.7,
      reviews: 132,
      sales: 640,
      addedAt: '2026-09-01',
      shortSpec: '۱۴ نفره · ۶۰ سانتی‌متر · سری ۴',
      image: 'assets/images/dishwasher-bosch.jpg',
      alt: 'ماشین ظرفشویی بوش به رنگ سفید با نوار کنترل مشکی در بالا',
      colors: [{ name: 'سفید', hex: '#F1F3F6' }],
      keywords: 'bosch سری 4 14 نفره 60 سانتی ظرفشویی',
      specs: [
        ['ظرفیت', '۱۴ نفره'],
        ['عرض', '۶۰ سانتی‌متر'],
        ['سری', 'سری ۴'],
        ['سطح صدا', '۴۴ دسی‌بل'],
        ['گارانتی', '۲۴ ماه (نمایشی)']
      ],
      description:
        'ماشین ظرفشویی ۱۴ نفره بوش با برنامه شست‌وشوی اقتصادی و خشک‌کن مؤثر، برای خانواده‌های پرجمعیت مناسب است. سبدهای انعطاف‌پذیر، جای‌گیری قابلمه و ظروف بزرگ را ساده می‌کند.'
    },
    {
      id: 'daewoo-stove',
      name: 'اجاق گاز ۵ شعله دوو',
      brand: 'daewoo',
      category: 'cooking',
      model: 'DGC-5B',
      oldPrice: 21500000,
      discount: 18,
      rating: 4.4,
      reviews: 96,
      sales: 890,
      addedAt: '2026-08-10',
      shortSpec: '۵ شعله · فر ۱۲۰ لیتری · فندک اتوماتیک',
      image: 'assets/images/stove-daewoo.jpg',
      alt: 'اجاق گاز پنج شعله دوو به رنگ نقره‌ای با فر بزرگ و پیچ‌های کنترل',
      colors: [{ name: 'نقره‌ای', hex: '#C9CED6' }],
      keywords: 'daewoo 5 شعله فر 120 لیتری فندک اجاق',
      specs: [
        ['تعداد شعله', '۵ شعله'],
        ['حجم فر', '۱۲۰ لیتر'],
        ['جرقه‌زن', 'فندک اتوماتیک'],
        ['رنگ', 'نقره‌ای'],
        ['گارانتی', '۲۴ ماه (نمایشی)']
      ],
      description:
        'اجاق گاز پنج شعله دوو با فر بزرگ ۱۲۰ لیتری و فندک اتوماتیک، پخت‌وپز روزمره و مهمانی‌های خانوادگی را پوشش می‌دهد. بدنه استیل، تمیزکاری را آسان می‌کند.'
    },
    {
      id: 'philips-vacuum',
      name: 'جاروبرقی کیسه‌ای فیلیپس PowerPro',
      brand: 'philips',
      category: 'vacuum',
      model: 'FC9174/62',
      oldPrice: 9800000,
      discount: 15,
      rating: 4.6,
      reviews: 208,
      sales: 1320,
      addedAt: '2026-06-25',
      shortSpec: '۲۰۰۰ وات · کیسه‌دار · فیلتر HEPA',
      image: 'assets/images/vacuum-philips.jpg',
      alt: 'جاروبرقی کیسه‌دار فیلیپس به رنگ آبی و مشکی همراه با سری‌های نظافت',
      colors: [{ name: 'آبی و مشکی', hex: '#1F4E9C' }],
      keywords: 'philips powerpro کیسه دار hepa 2000 وات',
      specs: [
        ['توان موتور', '۲۰۰۰ وات'],
        ['نوع', 'کیسه‌دار'],
        ['فیلتر', 'HEPA ۱۳'],
        ['ظرفیت کیسه', '۴ لیتر'],
        ['گارانتی', '۱۲ ماه (نمایشی)']
      ],
      description:
        'جاروبرقی PowerPro فیلیپس با موتور پرقدرت ۲۰۰۰ وات و فیلتر HEPA، گرد و غبار و ذرات حساسیت‌زا را به‌خوبی جمع می‌کند. سری‌های همراه، نظافت فرش و سطوح سخت را ساده می‌کند.'
    },
    {
      id: 'tefal-airfryer',
      name: 'سرخ‌کن بدون روغن ۴.۲ لیتری تفال',
      brand: 'tefal',
      category: 'small',
      model: 'EY24515',
      oldPrice: 9900000,
      discount: 30,
      rating: 4.8,
      reviews: 324,
      sales: 1780,
      addedAt: '2026-11-10',
      shortSpec: '۴.۲ لیتر · ۱۵۵۰ وات · ۸ برنامه',
      image: 'assets/images/airfryer-tefal.jpg',
      alt: 'سرخ‌کن برقی تفال به رنگ مشکی و نقره‌ای با نمایشگر دیجیتال و دسته جلویی',
      colors: [{ name: 'مشکی و نقره‌ای', hex: '#2A2E35' }],
      keywords: 'tefal easy fry airfryer ایرفرایر 4.2 لیتر 1550 وات',
      specs: [
        ['ظرفیت', '۴.۲ لیتر'],
        ['توان', '۱۵۵۰ وات'],
        ['برنامه‌ها', '۸ برنامه آماده'],
        ['نمایشگر', 'دیجیتال لمسی'],
        ['گارانتی', '۱۲ ماه (نمایشی)']
      ],
      description:
        'سرخ‌کن بدون روغن تفال با گردش هوای داغ، سیب‌زمینی سرخ‌کردنی و غذاهای موردعلاقه را با روغن بسیار کم و بدون بوی غذا آماده می‌کند. سبد جدا‌شدنی آن برای شست‌وشو در ماشین ظرفشویی مناسب است.'
    },
    {
      id: 'panasonic-microwave',
      name: 'مایکروویو ۲۵ لیتری پاناسونیک',
      brand: 'panasonic',
      category: 'small',
      model: 'NN-CT645',
      oldPrice: 18600000,
      discount: 12,
      rating: 4.5,
      reviews: 88,
      sales: 540,
      addedAt: '2026-07-12',
      shortSpec: '۲۵ لیتر · ۱۰۰۰ وات · گریل',
      image: 'assets/images/microwave-panasonic.jpg',
      alt: 'مایکروویو پاناسونیک به رنگ مشکی با قاب استیل و پنل کنترل دیجیتال',
      colors: [
        { name: 'مشکی و استیل', hex: '#2A2E35' },
        { name: 'سفید', hex: '#F1F3F6' }
      ],
      keywords: 'panasonic مایکروویو مایکروفر 25 لیتر گریل',
      specs: [
        ['ظرفیت', '۲۵ لیتر'],
        ['توان', '۱۰۰۰ وات'],
        ['قابلیت', 'گریل و پخت ترکیبی'],
        ['رنگ', 'مشکی و استیل'],
        ['گارانتی', '۱۸ ماه (نمایشی)']
      ],
      description:
        'مایکروویو ۲۵ لیتری پاناسونیک با توان ۱۰۰۰ وات و حالت گریل، گرم‌کردن و پخت سریع وعده‌ها را ممکن می‌کند. بدنه استیل و پنل ساده آن به‌راحتی تمیز می‌شود.'
    },
    {
      id: 'delonghi-coffee',
      name: 'اسپرسوساز اتوماتیک دِلونگی Magnifica S',
      brand: 'delonghi',
      category: 'small',
      model: 'ECAM 22.110',
      oldPrice: 44500000,
      discount: 10,
      rating: 4.7,
      reviews: 74,
      sales: 430,
      addedAt: '2026-10-20',
      shortSpec: 'اتوماتیک · آسیاب مجزا · کف‌ساز',
      image: 'assets/images/coffee-delonghi.jpg',
      alt: 'اسپرسوساز اتوماتیک دِلونگی به رنگ نقره‌ای با صفحه کنترل و نازل شیر',
      colors: [
        { name: 'نقره‌ای', hex: '#C9CED6' },
        { name: 'مشکی', hex: '#232830' }
      ],
      keywords: 'delonghi magnifica اسپرسو قهوه ساز اتوماتیک',
      specs: [
        ['نوع', 'اتوماتیک تمام‌خودکار'],
        ['آسیاب', 'مجزا و قابل تنظیم'],
        ['نوشیدنی‌ها', 'اسپرسو، قهوه، کاپوچینو'],
        ['مخزن آب', '۱.۸ لیتر'],
        ['گارانتی', '۱۸ ماه (نمایشی)']
      ],
      description:
        'اسپرسوساز Magnifica S دِلونگی با آسیاب مجزا و سیستم کف‌ساز، قهوه‌ای تازه و خوش‌عطر را در خانه آماده می‌کند. تنظیم درجه آسیاب و غلظت، طعم دلخواه شما را می‌سازد.'
    },
    {
      id: 'lg-ac',
      name: 'کولر گازی ۱۲۰۰۰ ال‌جی',
      brand: 'lg',
      category: 'cooling',
      model: 'S12ET',
      oldPrice: 32500000,
      discount: 16,
      rating: 4.5,
      reviews: 118,
      sales: 610,
      addedAt: '2026-09-25',
      shortSpec: '۱۲۰۰۰ BTU · اینورتر · Dual Inverter',
      image: 'assets/images/ac-lg.jpg',
      alt: 'کولر گازی دیواری ال‌جی به رنگ سفید با طراحی کشیده و ساده',
      colors: [{ name: 'سفید', hex: '#F1F3F6' }],
      keywords: 'lg اسپلیت 12000 btu اینورتر dual inverter کولر گازی',
      specs: [
        ['ظرفیت', '۱۲۰۰۰ BTU'],
        ['نوع', 'دیواری اینورتر'],
        ['فناوری', 'Dual Inverter'],
        ['رنگ', 'سفید'],
        ['گارانتی', '۵ سال کمپرسور (نمایشی)']
      ],
      description:
        'کولر گازی ۱۲۰۰۰ ال‌جی با کمپرسور Dual Inverter، سرمایش سریع و مصرف برق بهینه را برای اتاق تا ۲۰ متر مربع فراهم می‌کند. کارکرد کم‌صدا، خواب راحت‌تری می‌سازد.'
    },
    {
      id: 'samsung-ac',
      name: 'کولر گازی ۱۸۰۰۰ سامسونگ WindFree',
      brand: 'samsung',
      category: 'cooling',
      model: 'AR18CYL',
      oldPrice: 52000000,
      discount: 12,
      rating: 4.7,
      reviews: 92,
      sales: 380,
      addedAt: '2026-11-28',
      shortSpec: '۱۸۰۰۰ BTU · WindFree · اینورتر',
      image: 'assets/images/ac-samsung.jpg',
      alt: 'کولر گازی دیواری سامسونگ به رنگ سفید با طراحی مینیمال و کم‌حجم',
      colors: [{ name: 'سفید', hex: '#F1F3F6' }],
      keywords: 'samsung windfree 18000 btu اسپلیت باد مستقیم',
      specs: [
        ['ظرفیت', '۱۸۰۰۰ BTU'],
        ['فناوری', 'WindFree'],
        ['نوع', 'دیواری اینورتر'],
        ['رنگ', 'سفید'],
        ['گارانتی', '۵ سال کمپرسور (نمایشی)']
      ],
      description:
        'کولر گازی WindFree سامسونگ با پخش یکنواخت هوای خنک از میان هزاران منفذ ریز، باد مستقیم آزاردهنده را حذف می‌کند. این مدل برای فضاهای ۲۰ تا ۳۰ متر مربع مناسب است.'
    },
    {
      id: 'bosch-vacuum',
      name: 'جاروبرقی شارژی بوش Unlimited 7',
      brand: 'bosch',
      category: 'vacuum',
      model: 'BSS7123',
      oldPrice: 24800000,
      discount: 15,
      rating: 4.6,
      reviews: 64,
      sales: 350,
      addedAt: '2026-11-15',
      shortSpec: 'شارژی · ۶۰ دقیقه کارکرد · دو باتری',
      image: 'assets/images/vacuum-bosch.jpg',
      alt: 'جاروبرقی شارژی ایستاده بوش به رنگ مشکی و نقره‌ای با سری زمینی',
      colors: [{ name: 'مشکی', hex: '#232830' }],
      keywords: 'bosch unlimited 7 جاروبرقی شارژی بی سیم',
      specs: [
        ['نوع', 'شارژی ایستاده'],
        ['زمان کارکرد', 'تا ۶۰ دقیقه'],
        ['باتری', 'قابل تعویض (۲ عدد)'],
        ['وزن', '۲.۹ کیلوگرم'],
        ['گارانتی', '۱۸ ماه (نمایشی)']
      ],
      description:
        'جاروبرقی شارژی بوش Unlimited 7 با موتور بدون جاروبک و باتری قابل تعویض، نظافت کل خانه را بدون محدودیت سیم و با وزن سبک ممکن می‌کند. طراحی خم‌شونده، زیر مبلمان را هم تمیز می‌کند.'
    },
    {
      id: 'bosch-oven',
      name: 'فر توکار ۶۶ لیتری بوش',
      brand: 'bosch',
      category: 'cooking',
      model: 'HBG5340S0',
      oldPrice: 34500000,
      discount: 14,
      rating: 4.6,
      reviews: 58,
      sales: 460,
      addedAt: '2026-06-15',
      shortSpec: '۶۶ لیتر · 3D Hotair · سری ۴',
      image: 'assets/images/oven-bosch.jpg',
      alt: 'فر توکار بوش به رنگ استیل با درب شیشه‌ای مشکی و پنل کنترل',
      colors: [{ name: 'استیل', hex: '#B9C0C9' }],
      keywords: 'bosch فر توکار 66 لیتری سری 4 hotair',
      specs: [
        ['حجم', '۶۶ لیتر'],
        ['فناوری', '3D Hotair'],
        ['سری', 'سری ۴'],
        ['رنگ', 'استیل'],
        ['گارانتی', '۲۴ ماه (نمایشی)']
      ],
      description:
        'فر توکار ۶۶ لیتری بوش با فناوری 3D Hotair، حرارت را به‌طور یکنواخت در همه طبقات پخش می‌کند؛ مناسب برای پخت شیرینی و غذاهای چندطبقه به‌طور هم‌زمان.'
    }
  ];

  KM.products = rawProducts.map(function (p) {
    var price = Math.round((p.oldPrice * (100 - p.discount)) / 100);
    var actualDiscount = Math.round(((p.oldPrice - price) / p.oldPrice) * 100);
    return Object.assign({}, p, {
      price: price,
      discount: actualDiscount,
      savings: p.oldPrice - price
    });
  });

  /* ---------- نظرات مشتریان (نمایشی) ---------- */
  KM.testimonials = [
    {
      quote:
        'یخچال سامسونگ را دو روزه تحویل گرفتم؛ بسته‌بندی سالم بود و مشاوره تلفنی قبل از خرید خیلی کمکم کرد.',
      name: 'مریم احمدی',
      meta: 'خریدار یخچال ساید بای ساید سامسونگ · تهران',
      rating: 5
    },
    {
      quote:
        'تلویزیون اولد ال‌جی دقیقاً همان چیزی بود که در سایت دیده بودم؛ قیمت منصفانه و اصالت کالا برایم مهم‌ترین بود.',
      name: 'رضا کریمی',
      meta: 'خریدار تلویزیون اولد ۵۵ اینچ ال‌جی · اصفهان',
      rating: 5
    },
    {
      quote:
        'سرخ‌کن تفال را با تخفیف خریدم و تقریباً هر روز استفاده می‌شود؛ تجربه خرید آنلاین ساده و پیگیری سفارش خوب بود.',
      name: 'نگار موسوی',
      meta: 'خریدار سرخ‌کن بدون روغن تفال · شیراز',
      rating: 4.5
    }
  ];

  /* ---------- نمایه‌های سریع ---------- */
  KM.getProduct = function (id) {
    for (var i = 0; i < KM.products.length; i++) {
      if (KM.products[i].id === id) return KM.products[i];
    }
    return null;
  };

  KM.getBrand = function (key) {
    for (var i = 0; i < KM.brands.length; i++) {
      if (KM.brands[i].key === key) return KM.brands[i];
    }
    return null;
  };

  KM.getCategory = function (key) {
    if (key === KM.otherCategory.key) return KM.otherCategory;
    for (var i = 0; i < KM.categories.length; i++) {
      if (KM.categories[i].key === key) return KM.categories[i];
    }
    return null;
  };

  KM.categoryMatch = function (product, categoryKey) {
    if (!categoryKey || categoryKey === 'all') return true;
    if (categoryKey === KM.otherCategory.key) {
      return KM.otherCategory.members.indexOf(product.category) !== -1;
    }
    return product.category === categoryKey;
  };
})();
