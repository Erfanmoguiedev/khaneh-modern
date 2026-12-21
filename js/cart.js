/* ============================================================
   خانه‌مدرن: سبد خرید، علاقه‌مندی‌ها و بازدیدهای اخیر
   ذخیره‌سازی در localStorage (فقط سمت مرورگر؛ بدون سرور)
   ============================================================ */
(function () {
  'use strict';

  var KM = window.KM;
  if (!KM) return;

  var U = KM.utils;
  var C = KM.config;
  var FALLBACK = "this.onerror=null;this.src='assets/images/fallback.svg'";

  /* ---------- ذخیره‌سازی امن ---------- */
  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* حالت مرور خصوصی یا محدودیت ذخیره‌سازی: برنامه بدون خطا ادامه می‌دهد */
    }
  }

  /* ---------- اعتبارسنجی داده‌های ذخیره‌شده ---------- */
  function validColor(product, color) {
    if (!product.colors || !product.colors.length) return '';
    for (var i = 0; i < product.colors.length; i++) {
      if (product.colors[i].name === color) return color;
    }
    return product.colors[0].name;
  }

  function lineKey(id, color) {
    return id + '::' + color;
  }

  function parseKey(key) {
    var idx = String(key).indexOf('::');
    if (idx === -1) return { id: String(key), color: '' };
    return { id: String(key).slice(0, idx), color: String(key).slice(idx + 2) };
  }

  function sanitizeCart(data) {
    var out = [];
    if (!Array.isArray(data)) return out;
    data.forEach(function (row) {
      if (!row || typeof row !== 'object') return;
      var p = KM.getProduct(row.id);
      if (!p) return;
      var color = validColor(p, row.color);
      var qty = Math.floor(Number(row.qty));
      if (!isFinite(qty) || qty < 1) qty = 1;
      if (qty > C.maxQty) qty = C.maxQty;
      for (var i = 0; i < out.length; i++) {
        if (out[i].id === p.id && out[i].color === color) {
          out[i].qty = Math.min(C.maxQty, out[i].qty + qty);
          return;
        }
      }
      out.push({ id: p.id, color: color, qty: qty });
    });
    return out;
  }

  function sanitizeIds(data) {
    var out = [];
    if (!Array.isArray(data)) return out;
    data.forEach(function (id) {
      if (typeof id === 'string' && KM.getProduct(id) && out.indexOf(id) === -1) out.push(id);
    });
    return out;
  }

  /* ---------- وضعیت ---------- */
  var cart = sanitizeCart(read(C.keys.cart, []));
  var wishlist = sanitizeIds(read(C.keys.wishlist, []));
  var recent = sanitizeIds(read(C.keys.recent, [])).slice(0, C.maxRecent);

  function saveCart() {
    write(C.keys.cart, cart);
  }
  function saveWishlist() {
    write(C.keys.wishlist, wishlist);
  }
  function saveRecent() {
    write(C.keys.recent, recent);
  }

  /* ---------- قالب‌های مشترک ---------- */
  function starsHTML(rating, extraClass) {
    var pct = Math.max(0, Math.min(100, (Number(rating) / 5) * 100));
    var star = '<svg class="icon icon-star" aria-hidden="true"><use href="#i-star"></use></svg>';
    var row = star + star + star + star + star;
    return (
      '<span class="stars ' + (extraClass || '') + '" role="img" aria-label="امتیاز ' + U.fa(rating) + ' از ۵">' +
      '<span class="stars-base" aria-hidden="true">' + row + '</span>' +
      '<span class="stars-fill" aria-hidden="true" style="width:' + pct.toFixed(1) + '%">' + row + '</span>' +
      '</span>'
    );
  }

  function priceHTML(p) {
    return (
      '<div class="price">' +
      '<span class="sr-only">قیمت فعلی: ' + U.fa(p.price) + ' تومان؛ قیمت پیش از تخفیف: ' + U.fa(p.oldPrice) + ' تومان</span>' +
      '<span class="price-now" aria-hidden="true">' + U.fa(p.price) + ' <small>تومان</small></span>' +
      '<s class="price-old" aria-hidden="true">' + U.fa(p.oldPrice) + '</s>' +
      '</div>'
    );
  }

  function productCard(p) {
    var brand = KM.getBrand(p.brand);
    var wished = wishlist.indexOf(p.id) !== -1;
    var id = U.esc(p.id);
    var name = U.esc(p.name);
    var brandName = brand ? brand.name : '';
    return (
      '<article class="product-card" data-id="' + id + '" data-category="' + U.esc(p.category) + '" data-reveal>' +
        '<div class="product-media">' +
          '<img class="product-img" src="' + p.image + '" alt="' + U.esc(p.alt) + '" width="600" height="600" loading="lazy" decoding="async" onerror="' + FALLBACK + '">' +
          '<span class="badge-discount">٪' + U.fa(p.discount) + ' تخفیف</span>' +
          '<div class="product-tools">' +
            '<button type="button" class="icon-btn tool-btn wishlist-btn' + (wished ? ' is-active' : '') + '" data-action="toggle-wishlist" data-id="' + id + '" aria-pressed="' + (wished ? 'true' : 'false') + '" aria-label="' + (wished ? 'حذف ' + name + ' از علاقه‌مندی‌ها' : 'افزودن ' + name + ' به علاقه‌مندی‌ها') + '">' +
              '<svg class="icon" aria-hidden="true"><use href="' + (wished ? '#i-heart-fill' : '#i-heart') + '"></use></svg>' +
            '</button>' +
            '<button type="button" class="icon-btn tool-btn" data-action="quick-view" data-id="' + id + '" aria-label="مشاهده سریع ' + name + '">' +
              '<svg class="icon" aria-hidden="true"><use href="#i-eye"></use></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="product-body">' +
          '<h3 class="product-title"><button type="button" class="title-btn" data-action="quick-view" data-id="' + id + '">' + name + '</button></h3>' +
          '<div class="product-meta">' +
            '<span class="brand-tag">' + U.esc(brandName) + '</span>' +
            '<span class="product-rating">' + starsHTML(p.rating) + '<b>' + U.fa(p.rating) + '</b><span class="rating-count">(' + U.fa(p.reviews) + ')</span></span>' +
          '</div>' +
          '<p class="product-spec">' + U.esc(p.shortSpec) + '</p>' +
          priceHTML(p) +
          '<button type="button" class="btn btn-add" data-action="add-cart" data-id="' + id + '">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-cart"></use></svg><span>افزودن به سبد</span>' +
          '</button>' +
        '</div>' +
      '</article>'
    );
  }

  KM.templates = { productCard: productCard, starsHTML: starsHTML, priceHTML: priceHTML };

  /* ---------- سبد خرید ---------- */
  var cartApi = {
    items: function () {
      return cart.map(function (it) {
        return { id: it.id, color: it.color, qty: it.qty };
      });
    },
    count: function () {
      return cart.reduce(function (sum, it) {
        return sum + it.qty;
      }, 0);
    },
    totals: function () {
      var subtotal = 0;
      var total = 0;
      cart.forEach(function (it) {
        var p = KM.getProduct(it.id);
        if (!p) return;
        subtotal += p.oldPrice * it.qty;
        total += p.price * it.qty;
      });
      return { subtotal: subtotal, total: total, discount: subtotal - total, count: cartApi.count() };
    },
    add: function (id, qty, color) {
      var p = KM.getProduct(id);
      if (!p) return { ok: false };
      var q = Math.floor(Number(qty));
      if (!isFinite(q) || q < 1) q = 1;
      var chosen = validColor(p, color);
      var key = lineKey(id, chosen);
      var capped = false;
      var existing = null;
      for (var i = 0; i < cart.length; i++) {
        if (lineKey(cart[i].id, cart[i].color) === key) {
          existing = cart[i];
          break;
        }
      }
      if (existing) {
        if (existing.qty + q > C.maxQty) {
          existing.qty = C.maxQty;
          capped = true;
        } else {
          existing.qty += q;
        }
      } else {
        if (q > C.maxQty) {
          q = C.maxQty;
          capped = true;
        }
        cart.push({ id: id, color: chosen, qty: q });
      }
      saveCart();
      cartApi.render();
      return { ok: true, capped: capped, product: p };
    },
    step: function (key, delta) {
      var parsed = parseKey(key);
      for (var i = 0; i < cart.length; i++) {
        if (lineKey(cart[i].id, cart[i].color) === lineKey(parsed.id, parsed.color)) {
          var next = cart[i].qty + delta;
          var capped = false;
          if (next > C.maxQty) {
            next = C.maxQty;
            capped = true;
          }
          if (next < 1) next = 1;
          cart[i].qty = next;
          saveCart();
          cartApi.render();
          return { ok: true, capped: capped, min: next === 1 && delta < 0 };
        }
      }
      return { ok: false };
    },
    remove: function (key) {
      var parsed = parseKey(key);
      var before = cart.length;
      cart = cart.filter(function (it) {
        return lineKey(it.id, it.color) !== lineKey(parsed.id, parsed.color);
      });
      if (cart.length !== before) {
        saveCart();
        cartApi.render();
        return true;
      }
      return false;
    },
    clear: function () {
      cart = [];
      saveCart();
      cartApi.render();
    },
    render: function () {
      renderBadges();
      renderCart();
    }
  };

  /* ---------- علاقه‌مندی‌ها ---------- */
  var wishlistApi = {
    ids: function () {
      return wishlist.slice();
    },
    has: function (id) {
      return wishlist.indexOf(id) !== -1;
    },
    count: function () {
      return wishlist.length;
    },
    toggle: function (id) {
      var p = KM.getProduct(id);
      if (!p) return false;
      var idx = wishlist.indexOf(id);
      var added;
      if (idx === -1) {
        wishlist.unshift(id);
        added = true;
      } else {
        wishlist.splice(idx, 1);
        added = false;
      }
      saveWishlist();
      wishlistApi.render();
      try {
        document.dispatchEvent(new CustomEvent('km:wishlist-changed', { detail: { id: id, added: added } }));
      } catch (e) {
        /* مرورگرهای قدیمی */
      }
      return added;
    },
    remove: function (id) {
      var idx = wishlist.indexOf(id);
      if (idx === -1) return false;
      wishlist.splice(idx, 1);
      saveWishlist();
      wishlistApi.render();
      try {
        document.dispatchEvent(new CustomEvent('km:wishlist-changed', { detail: { id: id, added: false } }));
      } catch (e) {}
      return true;
    },
    render: function () {
      renderBadges();
      renderWishlist();
      syncWishlistButtons();
    }
  };

  /* ---------- بازدیدهای اخیر ---------- */
  var recentApi = {
    ids: function () {
      return recent.slice();
    },
    add: function (id) {
      if (!KM.getProduct(id)) return;
      recent = recent.filter(function (x) {
        return x !== id;
      });
      recent.unshift(id);
      if (recent.length > C.maxRecent) recent = recent.slice(0, C.maxRecent);
      saveRecent();
      renderBadges();
      renderRecent();
    },
    clear: function () {
      recent = [];
      saveRecent();
      renderBadges();
      renderRecent();
    },
    render: function () {
      renderRecent();
    }
  };

  /* ---------- رندر هدر ---------- */
  function renderBadges() {
    var cCount = cartApi.count();
    var wCount = wishlistApi.count();
    var cartBadge = document.getElementById('cartCount');
    var wishBadge = document.getElementById('wishlistCount');
    var cartBtn = document.getElementById('cartBtn');
    var wishBtn = document.getElementById('wishlistBtn');
    if (cartBadge) {
      cartBadge.textContent = U.fa(cCount);
      cartBadge.classList.toggle('is-zero', cCount === 0);
    }
    if (wishBadge) {
      wishBadge.textContent = U.fa(wCount);
      wishBadge.classList.toggle('is-zero', wCount === 0);
    }
    if (cartBtn) cartBtn.setAttribute('aria-label', 'سبد خرید، ' + U.fa(cCount) + ' کالا');
    if (wishBtn) wishBtn.setAttribute('aria-label', 'علاقه‌مندی‌ها، ' + U.fa(wCount) + ' محصول');
  }

  /* ---------- رندر کشوی سبد خرید ---------- */
  function emptyIcon(symbol) {
    return '<span class="empty-icon" aria-hidden="true"><svg class="icon"><use href="' + symbol + '"></use></svg></span>';
  }

  function renderCart() {
    var body = document.getElementById('cartBody');
    var foot = document.getElementById('cartFoot');
    var sub = document.getElementById('cartCountText');
    if (!body || !foot) return;

    if (sub) sub.textContent = cart.length ? U.fa(cartApi.count()) + ' کالا در سبد' : 'هنوز کالایی انتخاب نکرده‌اید';

    if (!cart.length) {
      body.innerHTML =
        '<div class="drawer-empty">' +
          emptyIcon('#i-cart') +
          '<h3>سبد خرید شما خالی است</h3>' +
          '<p>از میان ' + U.fa(KM.products.length) + ' محصول منتخب خانه‌مدرن انتخاب کنید و اولین کالا را به سبد اضافه کنید.</p>' +
          '<button type="button" class="btn btn-accent" data-action="close-and-shop">مشاهده محصولات</button>' +
        '</div>';
      foot.innerHTML = '';
      foot.hidden = true;
      return;
    }

    var rows = cart
      .map(function (it) {
        var p = KM.getProduct(it.id);
        if (!p) return '';
        var key = U.esc(lineKey(it.id, it.color));
        var name = U.esc(p.name);
        return (
          '<li class="cart-item" data-key="' + key + '">' +
            '<img class="cart-thumb" src="' + p.image + '" alt="' + U.esc(p.alt) + '" width="76" height="76" loading="lazy" onerror="' + FALLBACK + '">' +
            '<div class="cart-item-main">' +
              '<div class="cart-item-top">' +
                '<h3 class="cart-item-title">' + name + '</h3>' +
                '<button type="button" class="icon-btn icon-btn-sm" data-action="cart-remove" data-key="' + key + '" aria-label="حذف ' + name + ' از سبد خرید">' +
                  '<svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg>' +
                '</button>' +
              '</div>' +
              (it.color ? '<p class="cart-item-meta">رنگ: ' + U.esc(it.color) + '</p>' : '') +
              '<div class="cart-item-bottom">' +
                '<div class="qty" role="group" aria-label="تعداد ' + name + '">' +
                  '<button type="button" class="qty-btn" data-action="cart-step" data-key="' + key + '" data-delta="-1" aria-label="کاهش تعداد ' + name + '"' + (it.qty <= 1 ? ' disabled' : '') + '>' +
                    '<svg class="icon" aria-hidden="true"><use href="#i-minus"></use></svg>' +
                  '</button>' +
                  '<span class="qty-val" aria-label="تعداد">' + U.fa(it.qty) + '</span>' +
                  '<button type="button" class="qty-btn" data-action="cart-step" data-key="' + key + '" data-delta="1" aria-label="افزایش تعداد ' + name + '"' + (it.qty >= C.maxQty ? ' disabled' : '') + '>' +
                    '<svg class="icon" aria-hidden="true"><use href="#i-plus"></use></svg>' +
                  '</button>' +
                '</div>' +
                '<div class="cart-line-price">' +
                  '<s aria-hidden="true">' + U.fa(p.oldPrice * it.qty) + '</s>' +
                  '<strong>' + U.fa(p.price * it.qty) + ' <small>تومان</small></strong>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</li>'
        );
      })
      .join('');

    body.innerHTML = '<ul class="cart-list" aria-label="کالاهای سبد خرید">' + rows + '</ul>';

    var t = cartApi.totals();
    foot.hidden = false;
    foot.innerHTML =
      '<dl class="cart-summary">' +
        '<div class="summary-row"><dt>جمع کالاها (پیش از تخفیف)</dt><dd>' + U.fa(t.subtotal) + ' تومان</dd></div>' +
        '<div class="summary-row summary-discount"><dt>تخفیف شما</dt><dd>' + U.fa(t.discount) + ' تومان</dd></div>' +
        '<div class="summary-row summary-total"><dt>مبلغ قابل پرداخت</dt><dd>' + U.fa(t.total) + ' <small>تومان</small></dd></div>' +
      '</dl>' +
      '<p class="cart-demo-note">قیمت‌ها نمایشی‌اند و پرداخت واقعی انجام نمی‌شود.</p>' +
      '<button type="button" class="btn btn-accent btn-block btn-lg" data-action="checkout">ثبت سفارش (نمایشی)</button>' +
      '<button type="button" class="btn btn-quiet btn-block" data-action="clear-cart" data-confirm="0">خالی کردن سبد خرید</button>';
  }

  /* ---------- رندر کشوی علاقه‌مندی‌ها ---------- */
  function renderWishlist() {
    var body = document.getElementById('wishlistBody');
    var sub = document.getElementById('wishlistCountText');
    if (!body) return;
    if (sub) sub.textContent = wishlist.length ? U.fa(wishlist.length) + ' محصول ذخیره‌شده' : 'لیست شما هنوز خالی است';

    if (!wishlist.length) {
      body.innerHTML =
        '<div class="drawer-empty">' +
          emptyIcon('#i-heart') +
          '<h3>لیست علاقه‌مندی‌های شما خالی است</h3>' +
          '<p>محصولاتی که دوست دارید بعداً بررسی کنید را با زدن قلب ذخیره کنید تا این‌جا بمانند.</p>' +
          '<button type="button" class="btn btn-accent" data-action="close-and-shop">مشاهده محصولات</button>' +
        '</div>';
      return;
    }

    var rows = wishlist
      .map(function (id) {
        var p = KM.getProduct(id);
        if (!p) return '';
        var name = U.esc(p.name);
        return (
          '<li class="wish-item">' +
            '<img class="cart-thumb" src="' + p.image + '" alt="' + U.esc(p.alt) + '" width="70" height="70" loading="lazy" onerror="' + FALLBACK + '">' +
            '<div class="wish-main">' +
              '<button type="button" class="wish-title" data-action="quick-view" data-id="' + U.esc(p.id) + '">' + name + '</button>' +
              '<span class="wish-price">' + U.fa(p.price) + ' <small>تومان</small></span>' +
              '<div class="wish-actions">' +
                '<button type="button" class="btn btn-add btn-sm" data-action="wishlist-add" data-id="' + U.esc(p.id) + '"><svg class="icon" aria-hidden="true"><use href="#i-cart"></use></svg><span>افزودن به سبد</span></button>' +
                '<button type="button" class="icon-btn icon-btn-sm" data-action="wishlist-remove" data-id="' + U.esc(p.id) + '" aria-label="حذف ' + name + ' از علاقه‌مندی‌ها"><svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg></button>' +
              '</div>' +
            '</div>' +
          '</li>'
        );
      })
      .join('');
    body.innerHTML = '<ul class="wish-list" aria-label="محصولات علاقه‌مندی">' + rows + '</ul>';
  }

  function syncWishlistButtons() {
    var buttons = document.querySelectorAll('[data-action="toggle-wishlist"][data-id]');
    Array.prototype.forEach.call(buttons, function (btn) {
      var id = btn.getAttribute('data-id');
      var p = KM.getProduct(id);
      if (!p) return;
      var active = wishlist.indexOf(id) !== -1;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.setAttribute('aria-label', active ? 'حذف ' + p.name + ' از علاقه‌مندی‌ها' : 'افزودن ' + p.name + ' به علاقه‌مندی‌ها');
      var use = btn.querySelector('use');
      if (use) use.setAttribute('href', active ? '#i-heart-fill' : '#i-heart');
    });
  }

  /* ---------- رندر بازدیدهای اخیر ---------- */
  function renderRecent() {
    var wrap = document.getElementById('recentContent');
    if (!wrap) return;
    var clearBtn = document.getElementById('recentClear');
    if (clearBtn) clearBtn.hidden = recent.length === 0;

    if (!recent.length) {
      wrap.innerHTML =
        '<div class="recent-empty">' +
          '<div class="recent-empty-copy">' +
            emptyIcon('#i-eye') +
            '<div><h3>هنوز محصولی را از نزدیک ندیده‌اید</h3><p>روی «مشاهده سریع» هر محصول بزنید تا جزئیاتش را ببینید و این‌جا برای مقایسه بماند.</p></div>' +
          '</div>' +
          '<button type="button" class="btn btn-soft" data-action="go-products">شروع گشت‌وگذار <svg class="icon" aria-hidden="true"><use href="#i-arrow-left"></use></svg></button>' +
        '</div>';
      return;
    }

    var shown = recent.slice(0, C.maxRecentShown);
    var items = shown
      .map(function (id) {
        var p = KM.getProduct(id);
        if (!p) return '';
        return (
          '<button type="button" class="recent-item" data-action="quick-view" data-id="' + U.esc(p.id) + '">' +
            '<img class="recent-thumb" src="' + p.image + '" alt="" width="76" height="76" loading="lazy" onerror="' + FALLBACK + '">' +
            '<span class="recent-info">' +
              '<span class="recent-name">' + U.esc(p.name) + '</span>' +
              '<span class="recent-price">' + U.fa(p.price) + ' <small>تومان</small></span>' +
            '</span>' +
          '</button>'
        );
      })
      .join('');
    wrap.innerHTML = '<div class="recent-grid" aria-label="محصولات بازدیدشده اخیر">' + items + '</div>';
    if (KM.reveal && typeof KM.reveal.scan === 'function') KM.reveal.scan();
  }

  /* ---------- همگام‌سازی بین تب‌ها ---------- */
  window.addEventListener('storage', function (e) {
    if (!e.key) return;
    if (e.key === C.keys.cart) {
      cart = sanitizeCart(read(C.keys.cart, []));
      cartApi.render();
    } else if (e.key === C.keys.wishlist) {
      wishlist = sanitizeIds(read(C.keys.wishlist, []));
      wishlistApi.render();
    } else if (e.key === C.keys.recent) {
      recent = sanitizeIds(read(C.keys.recent, [])).slice(0, C.maxRecent);
      renderRecent();
    }
  });

  KM.cart = cartApi;
  KM.wishlist = wishlistApi;
  KM.recent = recentApi;
  KM.renderAll = function () {
    renderBadges();
    renderCart();
    renderWishlist();
    syncWishlistButtons();
    renderRecent();
  };
})();
