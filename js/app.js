/* ============================================================
   خانه‌مدرن: تعامل‌های اصلی: overlays، جستجو، مودال محصول،
   شمارش معکوس، اسلایدر نظرات، خبرنامه، حساب نمایشی و توست‌ها
   ============================================================ */
(function () {
  'use strict';

  var KM = window.KM;
  if (!KM) return;

  var U = KM.utils;
  var C = KM.config;
  var FALLBACK = "this.onerror=null;this.src='assets/images/fallback.svg'";

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function reduced() {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      return false;
    }
  }
  function readLS(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }
  function writeLS(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* بدون خطا ادامه می‌دهیم */ }
  }
  function mouseEvt(el) {
    return el && el.addEventListener ? el : null;
  }

  /* ============================================================
     ۱) ورود تدریجی بخش‌ها هنگام اسکرول
     ============================================================ */
  var revealObserver = null;
  var revealReady = false;

  function markAllRevealed(root) {
    $$('[data-reveal]', root || document).forEach(function (el) {
      el.classList.add('is-revealed');
    });
  }

  function scanReveal(root) {
    var scope = root || document;
    var items = $$('[data-reveal]:not(.is-revealed)', scope);
    if (!items.length) return;
    if (reduced() || !('IntersectionObserver' in window) || !revealObserver) {
      items.forEach(function (el) { el.classList.add('is-revealed'); });
      return;
    }
    items.forEach(function (el) { revealObserver.observe(el); });
  }

  function initReveal() {
    if (revealReady) return;
    revealReady = true;
    if (reduced() || !('IntersectionObserver' in window)) {
      markAllRevealed(document);
      return;
    }
    revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: '0px 0px -4% 0px', threshold: 0.06 }
    );
    scanReveal(document);
  }

  KM.reveal = {
    scan: function (root) { scanReveal(root); }
  };

  /* ============================================================
     ۲) توست‌ها
     ============================================================ */
  function dismissToast(toast) {
    if (!toast || !toast.parentNode) return;
    window.clearTimeout(toast._timer);
    toast.classList.remove('is-visible');
    window.setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 260);
  }

  function clearToasts() {
    var region = document.getElementById('toastRegion');
    if (!region) return;
    $$('.toast', region).forEach(dismissToast);
  }

  function showToast(message, opts) {
    var region = document.getElementById('toastRegion');
    if (!region) return;
    opts = opts || {};
    var toast = document.createElement('div');
    toast.className = 'toast';
    var html = '<svg class="icon toast-icon" aria-hidden="true"><use href="#i-check"></use></svg><span class="toast-text">' + U.esc(message) + '</span>';
    if (opts.action) {
      html += '<button type="button" class="toast-action" data-action="' + U.esc(opts.action) + '">' + U.esc(opts.actionLabel || 'مشاهده') + '</button>';
    }
    toast.innerHTML = html;
    region.appendChild(toast);
    while (region.children.length > 3) region.removeChild(region.firstElementChild);
    /* اجبار مرورگر به محاسبه استایل اولیه پیش از افزودن کلاس نمایش */
    void toast.offsetWidth;
    toast.classList.add('is-visible');
    toast._timer = window.setTimeout(function () { dismissToast(toast); }, opts.duration || 3800);
  }

  /* ============================================================
     ۳) مدیریت لایه‌های پوششی (کشوها و مودال‌ها)
     ============================================================ */
  var overlayStack = [];

  function getFocusable(root) {
    return $$(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      root
    ).filter(function (el) {
      return el.offsetWidth > 0 || el.offsetHeight > 0 || el.getClientRects().length > 0;
    });
  }

  function topOverlay() {
    return overlayStack.length ? overlayStack[overlayStack.length - 1] : null;
  }

  function openOverlay(el, trigger) {
    if (!el) return;
    if (overlayStack.some(function (o) { return o.el === el; })) return;
    closeSuggest();
    clearToasts();
    var invoker = trigger && trigger.focus ? trigger : document.activeElement;
    overlayStack.push({ el: el, trigger: invoker });
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    var scrim = document.getElementById('scrim');
    if (scrim) scrim.classList.add('is-open');
    document.documentElement.classList.add('is-locked');
    document.body.classList.add('has-overlay');
    if (el.id === 'mobileNav') {
      var mt = document.getElementById('menuToggle');
      if (mt) mt.setAttribute('aria-expanded', 'true');
    }
    window.requestAnimationFrame(function () {
      var focusEl = el.querySelector('[data-autofocus]') || getFocusable(el)[0];
      if (focusEl) {
        try { focusEl.focus({ preventScroll: true }); } catch (e) { focusEl.focus(); }
      }
    });
  }

  function closeOverlay(el, opts) {
    if (!el) return;
    opts = opts || {};
    var idx = -1;
    for (var i = 0; i < overlayStack.length; i++) {
      if (overlayStack[i].el === el) { idx = i; break; }
    }
    if (idx === -1) return;
    var rec = overlayStack.splice(idx, 1)[0];
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (el.id === 'mobileNav') {
      var mt = document.getElementById('menuToggle');
      if (mt) mt.setAttribute('aria-expanded', 'false');
    }
    if (!overlayStack.length) {
      var scrim = document.getElementById('scrim');
      if (scrim) scrim.classList.remove('is-open');
      document.documentElement.classList.remove('is-locked');
      document.body.classList.remove('has-overlay');
    }
    if (!opts.noFocus) {
      var trigger = rec.trigger;
      if (trigger && document.contains(trigger) && typeof trigger.focus === 'function' && trigger.offsetWidth > 0) {
        window.setTimeout(function () {
          try { trigger.focus({ preventScroll: true }); } catch (e) { trigger.focus(); }
        }, 30);
      }
    }
  }

  function closeAllOverlays(opts) {
    while (overlayStack.length) {
      closeOverlay(overlayStack[overlayStack.length - 1].el, { noFocus: !(opts && opts.restoreFocus) });
    }
  }

  function trapFocus(e, root) {
    var f = getFocusable(root);
    if (!f.length) { e.preventDefault(); return; }
    var first = f[0];
    var last = f[f.length - 1];
    var active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !root.contains(active)) {
        e.preventDefault();
        try { last.focus({ preventScroll: true }); } catch (err) { last.focus(); }
      }
    } else if (active === last || !root.contains(active)) {
      e.preventDefault();
      try { first.focus({ preventScroll: true }); } catch (err) { first.focus(); }
    }
  }

  /* ============================================================
     ۴) اسکرول نرم
     ============================================================ */
  function scrollToElement(el) {
    if (!el) return;
    var behavior = reduced() ? 'auto' : 'smooth';
    window.requestAnimationFrame(function () {
      try {
        el.scrollIntoView({ behavior: behavior, block: 'start' });
      } catch (e) {
        el.scrollIntoView();
      }
    });
  }

  function scrollTop() {
    var behavior = reduced() ? 'auto' : 'smooth';
    try {
      window.scrollTo({ top: 0, behavior: behavior });
    } catch (e) {
      window.scrollTo(0, 0);
    }
  }

  /* ============================================================
     ۵) کارت محصول: افزودن به سبد و علاقه‌مندی
     ============================================================ */
  function pulseAdded(btn) {
    if (!btn) return;
    if (btn._resetTimer) window.clearTimeout(btn._resetTimer);
    if (!btn._origHTML) btn._origHTML = btn.innerHTML;
    btn.classList.add('is-added');
    btn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg><span>به سبد اضافه شد</span>';
    btn._resetTimer = window.setTimeout(function () {
      if (!btn.isConnected) return;
      btn.classList.remove('is-added');
      btn.innerHTML = btn._origHTML;
    }, 1400);
  }

  function addToCart(id, qty, color, btn) {
    var res = KM.cart.add(id, qty || 1, color);
    if (!res || !res.ok) return res;
    if (res.capped) {
      showToast('حداکثر تعداد مجاز برای این کالا ' + U.fa(C.maxQty) + ' عدد است.');
    } else {
      showToast(res.product.name + ' به سبد خرید اضافه شد.', { action: 'open-cart', actionLabel: 'مشاهده سبد' });
    }
    pulseAdded(btn);
    return res;
  }

  function toggleWishlist(id) {
    var p = KM.getProduct(id);
    if (!p) return;
    var added = KM.wishlist.toggle(id);
    if (added) {
      showToast(p.name + ' به علاقه‌مندی‌ها اضافه شد.', { action: 'open-wishlist', actionLabel: 'مشاهده علاقه‌مندی‌ها' });
    } else {
      showToast(p.name + ' از علاقه‌مندی‌ها حذف شد.');
    }
  }

  /* ============================================================
     ۶) مودال مشاهده سریع محصول
     ============================================================ */
  var productModal = null;
  var productModalBody = null;
  var modalState = { id: null, color: '', qty: 1 };

  function stars(rating, extra) {
    return KM.templates.starsHTML(rating, extra || '');
  }

  function renderProductModal() {
    var p = KM.getProduct(modalState.id);
    if (!p || !productModalBody) return;
    var brand = KM.getBrand(p.brand);
    var cat = KM.getCategory(p.category);
    var wished = KM.wishlist.has(p.id);
    var tint = ['tint-1', 'tint-2', 'tint-3', 'tint-4'][KM.products.indexOf(p) % 4];

    var colorsHTML = '';
    if (p.colors && p.colors.length) {
      colorsHTML =
        '<div class="pm-field">' +
          '<span class="pm-label" id="pmColorLabel">رنگ</span>' +
          '<div class="color-options" role="radiogroup" aria-labelledby="pmColorLabel">' +
            p.colors.map(function (c, i) {
              var selected = c.name === modalState.color;
              return (
                '<button type="button" class="color-btn' + (selected ? ' is-selected' : '') + '" data-action="modal-color" data-color="' + U.esc(c.name) + '" role="radio" aria-checked="' + (selected ? 'true' : 'false') + '">' +
                  '<span class="color-dot" style="--swatch:' + U.esc(c.hex) + '" aria-hidden="true"></span>' + U.esc(c.name) +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>';
    }

    var specsHTML = (p.specs || [])
      .map(function (row) {
        return '<div class="pm-spec-row"><dt>' + U.esc(row[0]) + '</dt><dd>' + U.esc(row[1]) + '</dd></div>';
      })
      .join('');

    productModalBody.innerHTML =
      '<div class="pm-grid">' +
        '<div class="pm-media ' + tint + '">' +
          '<img src="' + p.image + '" alt="' + U.esc(p.alt) + '" width="700" height="700" decoding="async" onerror="' + FALLBACK + '">' +
          '<span class="badge-discount">٪' + U.fa(p.discount) + ' تخفیف</span>' +
        '</div>' +
        '<div class="pm-info">' +
          '<h2 class="pm-title" id="pmTitle">' + U.esc(p.name) + '</h2>' +
          '<div class="pm-meta">' +
            '<span>برند: <b>' + U.esc(brand ? brand.name : '') + '</b></span>' +
            '<span>دسته: ' + U.esc(cat ? cat.name : '') + '</span>' +
            '<span>کد مدل: <span dir="ltr">' + U.esc(p.model) + '</span></span>' +
          '</div>' +
          '<div class="pm-rating">' +
            stars(p.rating) +
            '<b>' + U.fa(p.rating) + '</b>' +
            '<span class="pm-reviews">' + U.fa(p.reviews) + ' دیدگاه نمایشی</span>' +
          '</div>' +
          '<div class="pm-price">' +
            '<span class="price-now">' + U.fa(p.price) + ' <small>تومان</small></span>' +
            '<s class="price-old">' + U.fa(p.oldPrice) + ' تومان</s>' +
            '<span class="pm-save">' + U.fa(p.savings) + ' تومان صرفه‌جویی</span>' +
          '</div>' +
          '<p class="pm-desc">' + U.esc(p.description) + '</p>' +
          '<dl class="pm-specs" aria-label="مشخصات فنی محصول">' + specsHTML + '</dl>' +
          '<div class="pm-options">' +
            colorsHTML +
            '<div class="pm-field">' +
              '<span class="pm-label" id="pmQtyLabel">تعداد</span>' +
              '<div class="qty" role="group" aria-labelledby="pmQtyLabel">' +
                '<button type="button" class="qty-btn" data-action="modal-minus" aria-label="کاهش تعداد"' + (modalState.qty <= 1 ? ' disabled' : '') + '>' +
                  '<svg class="icon" aria-hidden="true"><use href="#i-minus"></use></svg>' +
                '</button>' +
                '<span class="qty-val" id="pmQty" aria-live="polite">' + U.fa(modalState.qty) + '</span>' +
                '<button type="button" class="qty-btn" data-action="modal-plus" aria-label="افزایش تعداد"' + (modalState.qty >= C.maxQty ? ' disabled' : '') + '>' +
                  '<svg class="icon" aria-hidden="true"><use href="#i-plus"></use></svg>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pm-actions">' +
            '<button type="button" class="btn btn-accent btn-lg pm-add" data-action="modal-add-cart">' +
              '<svg class="icon" aria-hidden="true"><use href="#i-cart"></use></svg><span>افزودن به سبد خرید</span>' +
            '</button>' +
            '<button type="button" class="btn btn-soft btn-lg pm-wish' + (wished ? ' is-active' : '') + '" data-action="modal-wishlist" aria-pressed="' + (wished ? 'true' : 'false') + '">' +
              '<svg class="icon" aria-hidden="true"><use href="' + (wished ? '#i-heart-fill' : '#i-heart') + '"></use></svg>' +
              '<span class="pm-wish-text">' + (wished ? 'در علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی') + '</span>' +
            '</button>' +
          '</div>' +
          '<p class="pm-note">قیمت‌ها و موجودی نمایشی‌اند؛ ارسال به سراسر ایران (نمایشی) و پرداخت واقعی انجام نمی‌شود.</p>' +
        '</div>' +
      '</div>';
  }

  function openProductModal(id, trigger) {
    var p = KM.getProduct(id);
    if (!p) return;
    modalState.id = id;
    modalState.color = p.colors && p.colors.length ? p.colors[0].name : '';
    modalState.qty = 1;
    renderProductModal();
    openOverlay(productModal, trigger);
    KM.recent.add(id);
  }

  function updateModalQty() {
    var val = document.getElementById('pmQty');
    if (val) val.textContent = U.fa(modalState.qty);
    var minus = $('[data-action="modal-minus"]', productModalBody);
    var plus = $('[data-action="modal-plus"]', productModalBody);
    if (minus) minus.disabled = modalState.qty <= 1;
    if (plus) plus.disabled = modalState.qty >= C.maxQty;
  }

  function updateModalColor(color) {
    var p = KM.getProduct(modalState.id);
    if (!p) return;
    var valid = (p.colors || []).some(function (c) { return c.name === color; });
    if (!valid) return;
    modalState.color = color;
    $$('.color-btn', productModalBody).forEach(function (btn) {
      var on = btn.getAttribute('data-color') === color;
      btn.classList.toggle('is-selected', on);
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function updateModalWishlist() {
    var p = KM.getProduct(modalState.id);
    if (!p || !productModalBody || !productModal.classList.contains('is-open')) return;
    var btn = $('.pm-wish', productModalBody);
    if (!btn) return;
    var active = KM.wishlist.has(p.id);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    var use = btn.querySelector('use');
    if (use) use.setAttribute('href', active ? '#i-heart-fill' : '#i-heart');
    var txt = btn.querySelector('.pm-wish-text');
    if (txt) txt.textContent = active ? 'در علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی';
  }

  /* ============================================================
     ۷) مودال ثبت سفارش نمایشی
     ============================================================ */
  function openCheckout(trigger) {
    var t = KM.cart.totals();
    if (!t.count) {
      showToast('سبد خرید شما خالی است.');
      return;
    }
    var body = document.getElementById('checkoutBody');
    if (body) {
      body.innerHTML =
        '<p class="notice-text">در این نمونه‌کار نمایشی، درگاه پرداخت یا سرور فروش وجود ندارد؛ بنابراین با ادامه، هیچ سفارشی ثبت نمی‌شود و مبلغی از حساب شما کسر نخواهد شد.</p>' +
        '<div class="notice-summary">' +
          '<div><span>تعداد کالا</span><strong>' + U.fa(t.count) + ' عدد</strong></div>' +
          '<div><span>مبلغ قابل پرداخت (نمایشی)</span><strong>' + U.fa(t.total) + ' تومان</strong></div>' +
        '</div>' +
        '<p class="notice-fine">در یک فروشگاه واقعی، این مرحله شما را به درگاه بانکی امن هدایت می‌کند و پس از پرداخت، سفارش ثبت و کد رهگیری ارسال می‌شود.</p>' +
        '<div class="notice-actions">' +
          '<button type="button" class="btn btn-accent btn-lg btn-block" data-action="close-overlay">بازگشت به سبد خرید</button>' +
          '<button type="button" class="btn btn-quiet btn-block" data-action="close-all">بستن همه</button>' +
        '</div>';
    }
    openOverlay(document.getElementById('checkoutModal'), trigger);
  }

  /* ============================================================
     ۸) حساب کاربری نمایشی
     ============================================================ */
  function readAccount() {
    var acc = readLS(C.keys.account, null);
    if (acc && typeof acc === 'object' && typeof acc.name === 'string' && acc.name.trim()) return acc;
    return null;
  }

  function updateAccountButton() {
    var btn = $('.account-btn');
    if (!btn) return;
    var acc = readAccount();
    btn.classList.toggle('is-active', !!acc);
    btn.setAttribute('aria-label', acc ? 'حساب کاربری نمایشی؛ ' + acc.name : 'حساب کاربری نمایشی');
    btn.setAttribute('title', acc ? 'حساب نمایشی: ' + acc.name : 'حساب کاربری نمایشی');
  }

  function renderAccount() {
    var body = document.getElementById('accountBody');
    if (!body) return;
    var acc = readAccount();
    updateAccountButton();
    if (!acc) {
      body.innerHTML =
        '<p class="notice-text">در این بخش می‌توانید یک نام برای خودتان ثبت کنید تا در همین مرورگر نگه داشته شود. این حساب کاملاً نمایشی است؛ رمز عبور، پروفایل و سفارش واقعی وجود ندارد.</p>' +
        '<form class="account-form" id="accountForm" novalidate>' +
          '<label class="field-label" for="accountName">نام نمایشی شما</label>' +
          '<input class="text-input" id="accountName" name="name" type="text" maxlength="30" placeholder="مثلاً سارا محمدی" autocomplete="name" aria-describedby="accountError">' +
          '<p class="form-error" id="accountError" role="alert"></p>' +
          '<button type="submit" class="btn btn-accent btn-block btn-lg">ورود نمایشی</button>' +
        '</form>';
    } else {
      body.innerHTML =
        '<p class="account-welcome">خوش آمدید، <strong>' + U.esc(acc.name) + '</strong></p>' +
        '<p class="notice-text">شما با حساب نمایشی وارد شده‌اید. این اطلاعات فقط در حافظه همین مرورگر ذخیره شده و هیچ سروری آن را دریافت نمی‌کند.</p>' +
        '<button type="button" class="btn btn-soft btn-block btn-lg" data-action="account-logout">خروج از حساب نمایشی</button>';
    }
  }

  function handleAccountSubmit(form) {
    var input = document.getElementById('accountName');
    var error = document.getElementById('accountError');
    if (!input) return;
    var name = input.value.replace(/\s+/g, ' ').trim();
    if (name.length < 2) {
      if (error) error.textContent = 'لطفاً نامی با حداقل ۲ حرف وارد کنید.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    writeLS(C.keys.account, { name: name, at: new Date().toISOString() });
    renderAccount();
    showToast('ورود نمایشی انجام شد؛ خوش آمدید ' + name + '.');
  }

  /* ============================================================
     ۹) جستجوی زنده و پیشنهادها
     ============================================================ */
  var searchInput = null;
  var searchForm = null;
  var searchSuggest = null;
  var sugActive = -1;
  var sugTimer = null;

  function findSuggestions(raw) {
    var tokens = U.normalize(raw).split(' ').filter(Boolean);
    var list;
    if (!tokens.length) {
      list = KM.products.slice();
    } else {
      list = KM.products.filter(function (p) { return KM.filters.matchesQuery(p, raw); });
    }
    return list.sort(function (a, b) { return b.sales - a.sales; }).slice(0, 5);
  }

  function closeSuggest() {
    if (!searchSuggest || !searchInput) return;
    if (searchSuggest.hidden) return;
    searchSuggest.hidden = true;
    searchSuggest.innerHTML = '';
    searchInput.setAttribute('aria-expanded', 'false');
    searchInput.removeAttribute('aria-activedescendant');
    sugActive = -1;
  }

  function setSuggestActive(index) {
    var options = $$('[role="option"]', searchSuggest);
    if (!options.length) return;
    var n = options.length;
    if (index < 0) index = n - 1;
    if (index >= n) index = 0;
    sugActive = index;
    options.forEach(function (opt, i) {
      opt.classList.toggle('is-active', i === index);
      opt.setAttribute('aria-selected', i === index ? 'true' : 'false');
    });
    var active = options[index];
    if (active.id) searchInput.setAttribute('aria-activedescendant', active.id);
    if (active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
  }

  function renderSuggestions(raw) {
    if (!searchSuggest || !searchInput) return;
    raw = String(raw == null ? '' : raw).trim();
    var items = findSuggestions(raw);
    var html = '';
    if (!items.length) {
      html =
        '<li class="sug-empty" role="presentation">محصولی با «' + U.esc(raw) + '» پیدا نشد؛ عبارت دیگری امتحان کنید یا فیلترها را پاک کنید.</li>';
    } else {
      html = items.map(function (p, i) {
        var brand = KM.getBrand(p.brand);
        var cat = KM.getCategory(p.category);
        return (
          '<li class="sug-item" id="sug-opt-' + i + '" role="option" aria-selected="false" data-action="sug-product" data-id="' + U.esc(p.id) + '">' +
            '<img class="sug-thumb" src="' + p.image + '" alt="" width="48" height="48" loading="lazy" onerror="' + FALLBACK + '">' +
            '<span class="sug-text">' +
              '<span class="sug-name">' + U.esc(p.name) + '</span>' +
              '<span class="sug-meta">' + U.esc(brand ? brand.name : '') + ' · ' + U.esc(cat ? cat.name : '') + '</span>' +
            '</span>' +
            '<span class="sug-price">' + U.fa(p.price) + ' <small>تومان</small></span>' +
          '</li>'
        );
      }).join('');
      html +=
        '<li class="sug-item sug-all" id="sug-all" role="option" aria-selected="false" data-action="sug-all">' +
          '<span class="sug-all-icon" aria-hidden="true"><svg class="icon"><use href="#i-search"></use></svg></span>' +
          '<span class="sug-name">' + (raw ? 'مشاهده همه نتایج برای «' + U.esc(raw) + '»' : 'مشاهده همه محصولات') + '</span>' +
        '</li>';
    }
    searchSuggest.innerHTML = html;
    searchSuggest.hidden = false;
    searchInput.setAttribute('aria-expanded', 'true');
    searchInput.removeAttribute('aria-activedescendant');
    sugActive = -1;
  }

  function initSearch() {
    searchInput = document.getElementById('searchInput');
    searchForm = document.getElementById('searchForm');
    searchSuggest = document.getElementById('searchSuggest');
    if (!searchInput || !searchForm || !searchSuggest) return;

    searchInput.addEventListener('input', function () {
      window.clearTimeout(sugTimer);
      var val = searchInput.value;
      if (!val.trim()) {
        closeSuggest();
        return;
      }
      sugTimer = window.setTimeout(function () {
        if (document.activeElement === searchInput) renderSuggestions(val);
      }, 90);
    });

    searchInput.addEventListener('focus', function () {
      if (searchInput.value.trim()) renderSuggestions(searchInput.value);
    });

    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (searchSuggest.hidden) renderSuggestions(searchInput.value);
        e.preventDefault();
        setSuggestActive(sugActive + (e.key === 'ArrowDown' ? 1 : -1));
      } else if (e.key === 'Escape') {
        if (!searchSuggest.hidden) {
          e.preventDefault();
          e.stopPropagation();
          closeSuggest();
        }
      } else if (e.key === 'Enter') {
        if (!searchSuggest.hidden && sugActive >= 0) {
          var active = $$('[role="option"]', searchSuggest)[sugActive];
          if (active) {
            e.preventDefault();
            active.click();
          }
        }
      }
    });

    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      closeSuggest();
      KM.filters.submit();
    });

    searchForm.addEventListener('focusout', function () {
      window.setTimeout(function () {
        if (!searchForm.contains(document.activeElement)) closeSuggest();
      }, 0);
    });

    searchSuggest.addEventListener('mousedown', function (e) {
      /* فوکوس روی input بماند تا رویداد کلیک و ناوبری کیبورد مختل نشود */
      e.preventDefault();
    });

    document.addEventListener('km:query-cleared', closeSuggest);
  }

  /* ============================================================
     ۱۰) پرفروش‌ترین‌ها
     ============================================================ */
  function renderBestSellers() {
    var wrap = document.getElementById('bestList');
    if (!wrap) return;
    var list = KM.products.slice().sort(function (a, b) {
      return b.sales - a.sales || b.rating - a.rating;
    }).slice(0, 6);
    wrap.innerHTML = list.map(function (p, i) {
      var cat = KM.getCategory(p.category);
      var tint = 'tint-' + ((i % 4) + 1);
      var id = U.esc(p.id);
      var name = U.esc(p.name);
      return (
        '<article class="best-item" data-id="' + id + '" data-reveal>' +
          '<button type="button" class="best-thumb ' + tint + '" data-action="quick-view" data-id="' + id + '" aria-label="مشاهده سریع ' + name + '">' +
            '<img src="' + p.image + '" alt="' + U.esc(p.alt) + '" width="84" height="84" loading="lazy" decoding="async" onerror="' + FALLBACK + '">' +
          '</button>' +
          '<div class="best-info">' +
            '<h3 class="best-name"><button type="button" class="title-btn" data-action="quick-view" data-id="' + id + '">' + name + '</button></h3>' +
            '<p class="best-meta">' + U.esc(cat ? cat.name : '') + ' · ' + U.esc(p.shortSpec) + '</p>' +
            '<div class="best-bottom">' +
              KM.templates.priceHTML(p) +
              '<button type="button" class="best-add" data-action="add-cart" data-id="' + id + '" aria-label="افزودن ' + name + ' به سبد خرید">' +
                '<svg class="icon" aria-hidden="true"><use href="#i-cart"></use></svg>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
    if (KM.reveal) KM.reveal.scan(wrap);
  }

  /* ============================================================
     ۱۱) شمارش معکوس
     ============================================================ */
  function initCountdown() {
    var container = document.getElementById('countdown');
    if (!container) return;
    var target = Date.parse(C.countdownTarget);
    if (!isFinite(target)) return;
    var elDays = document.getElementById('cdDays');
    var elHours = document.getElementById('cdHours');
    var elMinutes = document.getElementById('cdMinutes');
    var elSeconds = document.getElementById('cdSeconds');
    var note = document.getElementById('countdownNote');
    var timer = null;

    function tick() {
      var diff = target - Date.now();
      var expired = diff <= 0;
      if (expired) diff = 0;
      var days = Math.floor(diff / 86400000);
      var hours = Math.floor((diff % 86400000) / 3600000);
      var minutes = Math.floor((diff % 3600000) / 60000);
      var seconds = Math.floor((diff % 60000) / 1000);
      if (elDays) elDays.textContent = U.fa(days);
      if (elHours) elHours.textContent = U.padFa(hours, 2);
      if (elMinutes) elMinutes.textContent = U.padFa(minutes, 2);
      if (elSeconds) elSeconds.textContent = U.padFa(seconds, 2);
      if (expired) {
        container.classList.add('is-expired');
        if (note) note.textContent = 'زمان این پیشنهاد نمایشی به پایان رسیده است.';
        if (timer) {
          window.clearInterval(timer);
          timer = null;
        }
      }
    }
    tick();
    if (!container.classList.contains('is-expired')) timer = window.setInterval(tick, 1000);
  }

  /* ============================================================
     ۱۲) اسلایدر نظرات مشتریان
     ============================================================ */
  var tState = { index: 0, count: 0, timer: null, userStopped: false };

  function tStopAuto() {
    if (tState.timer) {
      window.clearInterval(tState.timer);
      tState.timer = null;
    }
  }

  function tStartAuto() {
    tStopAuto();
    if (tState.userStopped || reduced() || tState.count < 2) return;
    tState.timer = window.setInterval(function () {
      if (document.hidden) return;
      tShow(tState.index + 1, false);
    }, 7000);
  }

  function tShow(index, byUser) {
    var slidesEl = document.getElementById('testimonialSlides');
    var dotsEl = document.getElementById('tDots');
    if (!slidesEl || !tState.count) return;
    index = ((index % tState.count) + tState.count) % tState.count;
    tState.index = index;
    $$('.t-slide', slidesEl).forEach(function (slide, i) {
      var on = i === index;
      slide.classList.toggle('is-active', on);
      slide.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    $$('.t-dot', dotsEl).forEach(function (dot, i) {
      var on = i === index;
      dot.classList.toggle('is-active', on);
      dot.setAttribute('aria-selected', on ? 'true' : 'false');
      dot.setAttribute('tabindex', on ? '0' : '-1');
    });
    if (byUser) {
      tState.userStopped = true;
      tStopAuto();
    }
  }

  function renderTestimonials() {
    var slidesEl = document.getElementById('testimonialSlides');
    var dotsEl = document.getElementById('tDots');
    if (!slidesEl || !dotsEl) return;
    var data = KM.testimonials || [];
    tState.count = data.length;
    tState.index = 0;
    tState.userStopped = false;

    slidesEl.innerHTML = data.map(function (t, i) {
      return (
        '<figure class="t-slide' + (i === 0 ? ' is-active' : '') + '" id="tSlide-' + i + '" role="tabpanel" aria-hidden="' + (i === 0 ? 'false' : 'true') + '" aria-label="نظر ' + U.fa(i + 1) + ' از ' + U.fa(data.length) + '">' +
          '<div class="t-stars">' + stars(t.rating, 'stars--on-dark') + '</div>' +
          '<blockquote class="t-quote"><p>' + U.esc(t.quote) + '</p></blockquote>' +
          '<figcaption class="t-author"><strong>' + U.esc(t.name) + '</strong><span>' + U.esc(t.meta) + '</span></figcaption>' +
        '</figure>'
      );
    }).join('');

    dotsEl.innerHTML = data.map(function (t, i) {
      return (
        '<button type="button" class="t-dot' + (i === 0 ? ' is-active' : '') + '" id="tDot-' + i + '" role="tab" aria-label="نمایش نظر ' + U.fa(i + 1) + ' از ' + U.fa(data.length) + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" aria-controls="tSlide-' + i + '" tabindex="' + (i === 0 ? '0' : '-1') + '" data-action="t-dot" data-index="' + i + '"></button>'
      );
    }).join('');

    tStartAuto();
  }

  function initTestimonials() {
    var slider = document.getElementById('testimonialSlider');
    var prev = document.getElementById('tPrev');
    var next = document.getElementById('tNext');
    if (!slider) return;
    if (prev) prev.addEventListener('click', function () { tShow(tState.index - 1, true); });
    if (next) next.addEventListener('click', function () { tShow(tState.index + 1, true); });

    slider.addEventListener('mouseenter', function () {
      if (!tState.userStopped) tStopAuto();
    });
    slider.addEventListener('mouseleave', function () {
      if (!tState.userStopped) tStartAuto();
    });
    slider.addEventListener('focusin', function () {
      if (!tState.userStopped) tStopAuto();
    });
    slider.addEventListener('focusout', function () {
      if (!tState.userStopped) tStartAuto();
    });

    var touchX = null;
    slider.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length === 1) touchX = e.touches[0].clientX;
    }, { passive: true });
    slider.addEventListener('touchend', function (e) {
      if (touchX == null) return;
      var endX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : touchX;
      var diff = endX - touchX;
      touchX = null;
      if (Math.abs(diff) < 42) return;
      if (diff > 0) tShow(tState.index - 1, true);
      else tShow(tState.index + 1, true);
    }, { passive: true });

    var dots = document.getElementById('tDots');
    if (dots) {
      dots.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        tShow(tState.index + (e.key === 'ArrowLeft' ? 1 : -1), true);
        var activeDot = $('.t-dot.is-active', dots);
        if (activeDot) activeDot.focus();
      });
    }
  }

  /* ============================================================
     ۱۳) خبرنامه نمایشی
     ============================================================ */
  function initNewsletter() {
    var form = document.getElementById('newsletterForm');
    var input = document.getElementById('newsletterEmail');
    var msg = document.getElementById('newsletterMsg');
    if (!form || !input || !msg) return;

    function setMessage(text, type) {
      msg.textContent = text;
      msg.className = 'newsletter-msg' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = input.value.trim();
      if (!val) {
        input.setAttribute('aria-invalid', 'true');
        setMessage('لطفاً نشانی ایمیل خود را وارد کنید.', 'error');
        input.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val) || val.length > 120) {
        input.setAttribute('aria-invalid', 'true');
        setMessage('نشانی ایمیل معتبر نیست؛ لطفاً آن را به شکل name@example.com وارد کنید.', 'error');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      var list = readLS(C.keys.newsletter, []);
      if (!Array.isArray(list)) list = [];
      var lower = val.toLowerCase();
      var exists = list.some(function (item) {
        return typeof item === 'string' && item.toLowerCase() === lower;
      });
      if (exists) {
        setMessage('این ایمیل قبلاً در خبرنامه نمایشی ثبت شده است.', 'info');
        return;
      }
      list.push(val);
      writeLS(C.keys.newsletter, list);
      input.value = '';
      setMessage('عضویت شما با موفقیت ثبت شد (نمایشی). ایمیلی ارسال نمی‌شود و ایمیل فقط در همین مرورگر ذخیره شد.', 'success');
      showToast('ایمیل شما در خبرنامه نمایشی ثبت شد.');
    });
  }

  /* ============================================================
     ۱۴) بازگشت به بالا
     ============================================================ */
  function initScrollTop() {
    var btn = document.getElementById('scrollTop');
    if (!btn) return;
    btn.tabIndex = -1;
    function update() {
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var show = y > 620;
      btn.classList.toggle('is-visible', show);
      btn.setAttribute('aria-hidden', show ? 'false' : 'true');
      btn.tabIndex = show ? 0 : -1;
    }
    window.addEventListener('scroll', update, { passive: true });
    btn.addEventListener('click', function () {
      scrollTop();
      var logo = $('.site-header .logo');
      if (logo) logo.focus({ preventScroll: true });
    });
    update();
  }

  /* ============================================================
     ۱۵) کلیک‌های سراسری (action delegation)
     ============================================================ */
  function handleAction(target, e) {
    var action = target.getAttribute('data-action');
    var id = target.getAttribute('data-id');

    switch (action) {
      case 'show-category':
        if (e) e.preventDefault();
        KM.filters.focusCategory(target.getAttribute('data-category'));
        break;
      case 'show-brand':
        KM.filters.focusBrand(target.getAttribute('data-brand'));
        break;
      case 'show-all':
        if (e) e.preventDefault();
        KM.filters.showAll();
        break;
      case 'offer-cta':
        KM.filters.showDiscounts();
        break;
      case 'promo-cta':
        KM.filters.focusCategory('small');
        break;
      case 'scroll-to': {
        if (e) e.preventDefault();
        var sel = target.getAttribute('data-target');
        var el = sel ? document.querySelector(sel) : null;
        if (el) scrollToElement(el);
        break;
      }
      case 'clear-filters':
        KM.filters.clearAll();
        showToast('همه فیلترها پاک شدند؛ دوباره همه محصولات را می‌بینید.');
        break;
      case 'remove-chip':
        KM.filters.removeChip(target.getAttribute('data-chip'));
        break;
      case 'add-cart':
        addToCart(id, 1, null, target);
        break;
      case 'toggle-wishlist':
        toggleWishlist(id);
        break;
      case 'quick-view':
        openProductModal(id, target);
        break;
      case 'open-cart':
        closeAllOverlays();
        openOverlay(document.getElementById('cartDrawer'), document.getElementById('cartBtn'));
        break;
      case 'open-wishlist':
        closeAllOverlays();
        openOverlay(document.getElementById('wishlistDrawer'), document.getElementById('wishlistBtn'));
        break;
      case 'open-account':
        renderAccount();
        openOverlay(document.getElementById('accountModal'), target);
        break;
      case 'close-overlay': {
        var top = topOverlay();
        if (top) closeOverlay(top.el);
        break;
      }
      case 'close-all':
        closeAllOverlays();
        window.setTimeout(function () {
          var cb = document.getElementById('cartBtn');
          if (cb) cb.focus({ preventScroll: true });
        }, 40);
        break;
      case 'close-and-shop': {
        var topShop = topOverlay();
        if (topShop) closeOverlay(topShop.el, { noFocus: true });
        KM.filters.scrollToProducts();
        break;
      }
      case 'cart-remove':
        KM.cart.remove(target.getAttribute('data-key'));
        showToast('کالا از سبد خرید حذف شد.');
        break;
      case 'cart-step': {
        var res = KM.cart.step(target.getAttribute('data-key'), Number(target.getAttribute('data-delta')));
        if (res && res.capped) showToast('حداکثر تعداد مجاز برای هر کالا ' + U.fa(C.maxQty) + ' عدد است.');
        break;
      }
      case 'clear-cart':
        handleClearCart(target);
        break;
      case 'checkout':
        openCheckout(target);
        break;
      case 'wishlist-add':
        addToCart(id, 1, null, target);
        break;
      case 'wishlist-remove': {
        var wp = KM.getProduct(id);
        if (KM.wishlist.remove(id)) showToast((wp ? wp.name : 'کالا') + ' از علاقه‌مندی‌ها حذف شد.');
        break;
      }
      case 'modal-color':
        updateModalColor(target.getAttribute('data-color'));
        break;
      case 'modal-minus':
        if (modalState.qty > 1) {
          modalState.qty -= 1;
          updateModalQty();
        }
        break;
      case 'modal-plus':
        if (modalState.qty < C.maxQty) {
          modalState.qty += 1;
          updateModalQty();
        } else {
          showToast('حداکثر تعداد مجاز برای هر کالا ' + U.fa(C.maxQty) + ' عدد است.');
        }
        break;
      case 'modal-add-cart':
        addToCart(modalState.id, modalState.qty, modalState.color, target);
        break;
      case 'modal-wishlist':
        toggleWishlist(modalState.id);
        updateModalWishlist();
        break;
      case 'account-logout':
        writeLS(C.keys.account, null);
        try { window.localStorage.removeItem(C.keys.account); } catch (err) {}
        renderAccount();
        updateAccountButton();
        showToast('از حساب نمایشی خارج شدید.');
        break;
      case 'social-demo':
        showToast('شبکه اجتماعی «' + (target.getAttribute('data-network') || '') + '» در این نمونه‌کار نمایشی فعال نیست.');
        break;
      case 'clear-recent':
        KM.recent.clear();
        showToast('تاریخچه بازدیدهای اخیر پاک شد.');
        break;
      case 'go-products':
        KM.filters.scrollToProducts();
        break;
      case 'sug-product':
        closeSuggest();
        openProductModal(id, searchInput);
        break;
      case 'sug-all':
        closeSuggest();
        KM.filters.submit();
        if (searchInput) searchInput.blur();
        break;
      case 't-dot':
        tShow(Number(target.getAttribute('data-index')), true);
        break;
      case 'mobile-home':
        closeOverlay(document.getElementById('mobileNav'), { noFocus: true });
        scrollTop();
        break;
      case 'mobile-category':
        closeOverlay(document.getElementById('mobileNav'), { noFocus: true });
        KM.filters.focusCategory(target.getAttribute('data-category'));
        break;
      case 'mobile-offers':
        closeOverlay(document.getElementById('mobileNav'), { noFocus: true });
        scrollToElement(document.getElementById('offers'));
        break;
      case 'mobile-account':
        closeOverlay(document.getElementById('mobileNav'), { noFocus: true });
        renderAccount();
        openOverlay(document.getElementById('accountModal'), document.getElementById('menuToggle'));
        break;
      default:
        break;
    }
  }

  function handleClearCart(btn) {
    if (btn.getAttribute('data-confirm') === '1') {
      if (btn._confirmTimer) window.clearTimeout(btn._confirmTimer);
      KM.cart.clear();
      showToast('سبد خرید خالی شد.');
      return;
    }
    btn.setAttribute('data-confirm', '1');
    btn.classList.add('is-confirming');
    btn.textContent = 'برای تأیید، دوباره بزنید';
    btn._confirmTimer = window.setTimeout(function () {
      if (!btn.isConnected) return;
      btn.setAttribute('data-confirm', '0');
      btn.classList.remove('is-confirming');
      btn.textContent = 'خالی کردن سبد خرید';
    }, 3400);
  }

  /* ============================================================
     ۱۶) راه‌اندازی
     ============================================================ */
  function init() {
    productModal = document.getElementById('productModal');
    productModalBody = document.getElementById('productModalBody');

    initReveal();
    KM.renderAll();
    KM.filters.init();
    renderBestSellers();
    renderTestimonials();
    initTestimonials();
    initCountdown();
    initSearch();
    initNewsletter();
    initScrollTop();
    updateAccountButton();

    var menuToggle = document.getElementById('menuToggle');
    if (menuToggle) {
      menuToggle.addEventListener('click', function () {
        openOverlay(document.getElementById('mobileNav'), menuToggle);
      });
    }

    var scrim = document.getElementById('scrim');
    if (scrim) {
      scrim.addEventListener('click', function () {
        var top = topOverlay();
        if (top) closeOverlay(top.el);
      });
    }

    /* کلیک روی پس‌زمینه تیره مودال (بیرون کارت) هم مودال را می‌بندد */
    $$('.modal').forEach(function (modalEl) {
      modalEl.addEventListener('click', function (e) {
        if (e.target !== modalEl) return;
        var top = topOverlay();
        if (top && top.el === modalEl) closeOverlay(modalEl);
      });
    });

    var imgs = document.querySelectorAll('.hero-chip img, .category-media img, .deal-media img, .promo-bg, .testimonials-bg');
    Array.prototype.forEach.call(imgs, function (img) {
      img.addEventListener('error', function () {
        if (!img.src || img.src.indexOf('fallback.svg') === -1) {
          img.src = 'assets/images/fallback.svg';
        }
      });
    });

    document.addEventListener('click', function (e) {
      var node = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
      if (!node || !node.closest) return;
      var target = node.closest('[data-action]');
      if (target) handleAction(target, e);
    });

    document.addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'accountForm') {
        e.preventDefault();
        handleAccountSubmit(e.target);
      }
    });

    document.addEventListener('km:wishlist-changed', function () {
      updateModalWishlist();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        if (searchSuggest && !searchSuggest.hidden) {
          e.preventDefault();
          closeSuggest();
          return;
        }
        var top = topOverlay();
        if (top) {
          e.preventDefault();
          closeOverlay(top.el);
        }
      } else if (e.key === 'Tab') {
        var activeTop = topOverlay();
        if (activeTop) trapFocus(e, activeTop.el);
      }
    });

    /* اگر کاربر با تغییر اندازه به دسکتاپ رفت، منوی موبایل بسته شود */
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1024) {
        var nav = document.getElementById('mobileNav');
        if (nav && nav.classList.contains('is-open')) closeOverlay(nav, { noFocus: true });
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
