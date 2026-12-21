/* ============================================================
   خانه‌مدرن: جستجو، فیلتر، مرتب‌سازی و رندر فهرست محصولات
   ============================================================ */
(function () {
  'use strict';

  var KM = window.KM;
  if (!KM) return;

  var U = KM.utils;
  var C = KM.config;

  var SORT_LABELS = {
    default: 'پیشنهاد خانه‌مدرن',
    cheapest: 'ارزان‌ترین',
    expensive: 'گران‌ترین',
    popular: 'محبوب‌ترین',
    newest: 'جدیدترین',
    discount: 'بیشترین تخفیف'
  };

  function defaultState() {
    return {
      query: '',
      category: 'all',
      brand: 'all',
      min: C.priceFloor,
      max: C.priceCeil,
      sort: 'default'
    };
  }

  var state = defaultState();
  var inited = false;
  var els = {};
  var searchTimer = null;
  var priceFrame = null;

  /* آدرس جستجوی هر محصول برای تطبیق سریع و دقیق */
  var haystacks = {};
  KM.products.forEach(function (p) {
    var brand = KM.getBrand(p.brand);
    var cat = KM.categories.filter(function (c) { return c.key === p.category; })[0];
    var colourNames = (p.colors || []).map(function (c) { return c.name; }).join(' ');
    var specText = (p.specs || []).map(function (row) { return row[0] + ' ' + row[1]; }).join(' ');
    var hay = [
      p.name, p.model, p.keywords, p.shortSpec, p.description, colourNames, specText,
      brand ? brand.name : '', brand ? brand.latin : '',
      cat ? cat.name : '', cat ? cat.cardTitle : '', KM.otherCategory.name
    ].join(' ');
    haystacks[p.id] = U.normalize(hay);
  });

  function matchesQuery(p, query) {
    var tokens = U.normalize(query).split(' ').filter(Boolean);
    if (!tokens.length) return true;
    var hay = haystacks[p.id] || '';
    for (var i = 0; i < tokens.length; i++) {
      if (hay.indexOf(tokens[i]) === -1) return false;
    }
    return true;
  }

  function inPrice(p) {
    return p.price >= state.min && p.price <= state.max;
  }

  function priceGap() {
    return C.priceStep;
  }

  function compare(a, b) {
    switch (state.sort) {
      case 'cheapest':
        return a.price - b.price || b.rating - a.rating;
      case 'expensive':
        return b.price - a.price || b.rating - a.rating;
      case 'popular':
        return b.sales - a.sales || b.rating - a.rating;
      case 'newest':
        return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
      case 'discount':
        return b.discount - a.discount || b.sales - a.sales;
      default:
        return 0;
    }
  }

  function computeList() {
    var list = KM.products.filter(function (p) {
      return (
        KM.categoryMatch(p, state.category) &&
        (state.brand === 'all' || p.brand === state.brand) &&
        inPrice(p) &&
        matchesQuery(p, state.query)
      );
    });
    if (state.sort !== 'default') list = list.slice().sort(compare);
    return list;
  }

  function isFiltered() {
    return !!(
      state.query.trim() ||
      state.category !== 'all' ||
      state.brand !== 'all' ||
      state.min > C.priceFloor ||
      state.max < C.priceCeil ||
      state.sort !== 'default'
    );
  }

  /* ---------- نمایش کنترل‌ها ---------- */
  function syncPriceUI() {
    var minEl = els.priceMin;
    var maxEl = els.priceMax;
    if (!minEl || !maxEl) return;
    minEl.value = String(state.min);
    maxEl.value = String(state.max);
    var span = C.priceCeil - C.priceFloor;
    var lo = ((state.min - C.priceFloor) / span) * 100;
    var hi = ((state.max - C.priceFloor) / span) * 100;
    if (els.priceFill) {
      els.priceFill.style.left = lo + '%';
      els.priceFill.style.width = Math.max(0, hi - lo) + '%';
    }
    if (els.priceReadout) {
      els.priceReadout.textContent = 'از ' + U.fa(state.min) + ' تا ' + U.fa(state.max) + ' تومان';
    }
  }

  function syncControls() {
    if (els.categoryFilter) els.categoryFilter.value = state.category;
    if (els.brandFilter) els.brandFilter.value = state.brand;
    if (els.sortFilter) els.sortFilter.value = state.sort;
    if (els.searchInput && els.searchInput.value !== state.query) {
      els.searchInput.value = state.query;
    }
    syncPriceUI();
  }

  function clearQueryInput() {
    if (els.searchInput && els.searchInput.value) els.searchInput.value = '';
    try {
      document.dispatchEvent(new CustomEvent('km:query-cleared'));
    } catch (e) { /* مرورگرهای قدیمی */ }
  }

  /* ---------- چیپ‌های فیلترهای فعال ---------- */
  function buildChips() {
    var chips = [];
    if (state.query.trim()) {
      chips.push({ type: 'query', label: 'جستجو: «' + state.query.trim() + '»' });
    }
    if (state.category !== 'all') {
      var cat = KM.getCategory(state.category);
      chips.push({ type: 'category', label: 'دسته: ' + (cat ? cat.name : state.category) });
    }
    if (state.brand !== 'all') {
      var brand = KM.getBrand(state.brand);
      chips.push({ type: 'brand', label: 'برند: ' + (brand ? brand.name : state.brand) });
    }
    if (state.min > C.priceFloor || state.max < C.priceCeil) {
      var label;
      if (state.min <= C.priceFloor) label = 'قیمت تا ' + U.fa(state.max) + ' تومان';
      else if (state.max >= C.priceCeil) label = 'قیمت از ' + U.fa(state.min) + ' تومان';
      else label = 'قیمت از ' + U.fa(state.min) + ' تا ' + U.fa(state.max) + ' تومان';
      chips.push({ type: 'price', label: label });
    }
    if (state.sort !== 'default') {
      chips.push({ type: 'sort', label: 'مرتب‌سازی: ' + SORT_LABELS[state.sort] });
    }
    return chips;
  }

  function renderChips() {
    if (!els.activeChips) return;
    var chips = buildChips();
    if (!chips.length) {
      els.activeChips.innerHTML = '';
      els.activeChips.hidden = true;
      return;
    }
    els.activeChips.hidden = false;
    els.activeChips.innerHTML = chips
      .map(function (c) {
        var label = U.esc(c.label);
        return (
          '<button type="button" class="chip" data-action="remove-chip" data-chip="' + c.type + '" aria-label="حذف فیلتر ' + label + '">' +
            '<span>' + label + '</span>' +
            '<svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg>' +
          '</button>'
        );
      })
      .join('');
  }

  /* ---------- رندر فهرست محصولات ---------- */
  function render() {
    if (!els.grid) return;
    var list = computeList();
    var total = KM.products.length;

    if (els.resultCount) {
      els.resultCount.textContent = 'نمایش ' + U.fa(list.length) + ' از ' + U.fa(total) + ' محصول';
    }
    if (els.clearFilters) {
      els.clearFilters.disabled = !isFiltered();
    }

    renderChips();

    if (!list.length) {
      els.grid.innerHTML = '';
      els.grid.hidden = true;
      if (els.emptyState) els.emptyState.hidden = false;
      return;
    }

    if (els.emptyState) els.emptyState.hidden = true;
    els.grid.hidden = false;
    els.grid.innerHTML = list.map(function (p) { return KM.templates.productCard(p); }).join('');

    if (KM.reveal && typeof KM.reveal.scan === 'function') KM.reveal.scan();
  }

  /* ---------- تغییر وضعیت ---------- */
  function resetState() {
    state = defaultState();
  }

  function apply(extra) {
    syncControls();
    render();
    if (extra && extra.scroll) scrollToProducts();
  }

  function scheduleApply(delay) {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(function () {
      render();
    }, delay == null ? 110 : delay);
  }

  function setQuery(value) {
    state.query = String(value == null ? '' : value);
    scheduleApply(110);
  }

  function submit() {
    window.clearTimeout(searchTimer);
    if (els.searchInput) state.query = els.searchInput.value;
    syncControls();
    render();
    scrollToProducts();
  }

  function clearAll(opts) {
    var hadQuery = !!state.query;
    resetState();
    window.clearTimeout(searchTimer);
    syncControls();
    if (hadQuery) clearQueryInput();
    render();
    if (!opts || !opts.silent) {
      try {
        document.dispatchEvent(new CustomEvent('km:filters-cleared'));
      } catch (e) {}
    }
  }

  function removeChip(type) {
    if (type === 'query') {
      state.query = '';
      if (els.searchInput) els.searchInput.value = '';
      clearQueryInput();
    } else if (type === 'category') {
      state.category = 'all';
    } else if (type === 'brand') {
      state.brand = 'all';
    } else if (type === 'price') {
      state.min = C.priceFloor;
      state.max = C.priceCeil;
    } else if (type === 'sort') {
      state.sort = 'default';
    }
    window.clearTimeout(searchTimer);
    apply();
  }

  function focusCategory(key) {
    var valid = key === KM.otherCategory.key || KM.categories.some(function (c) { return c.key === key; });
    if (!valid) return;
    var hadQuery = !!state.query;
    resetState();
    state.category = key;
    syncControls();
    if (hadQuery) clearQueryInput();
    render();
    scrollToProducts();
  }

  function focusBrand(key) {
    if (!KM.getBrand(key)) return;
    var hadQuery = !!state.query;
    resetState();
    state.brand = key;
    syncControls();
    if (hadQuery) clearQueryInput();
    render();
    scrollToProducts();
  }

  function showDiscounts() {
    var hadQuery = !!state.query;
    resetState();
    state.sort = 'discount';
    syncControls();
    if (hadQuery) clearQueryInput();
    render();
    scrollToProducts();
  }

  function showAll() {
    var hadQuery = !!state.query;
    resetState();
    syncControls();
    if (hadQuery) clearQueryInput();
    render();
    scrollToProducts();
  }

  function scrollToProducts() {
    var target = document.getElementById('products');
    if (!target) return;
    var reduce = false;
    try {
      reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}
    window.requestAnimationFrame(function () {
      try {
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      } catch (e) {
        target.scrollIntoView();
      }
    });
  }

  /* ---------- رویدادها ---------- */
  function bind() {
    if (els.categoryFilter) {
      els.categoryFilter.addEventListener('change', function () {
        state.category = els.categoryFilter.value;
        window.clearTimeout(searchTimer);
        render();
      });
    }
    if (els.brandFilter) {
      els.brandFilter.addEventListener('change', function () {
        state.brand = els.brandFilter.value;
        window.clearTimeout(searchTimer);
        render();
      });
    }
    if (els.sortFilter) {
      els.sortFilter.addEventListener('change', function () {
        state.sort = els.sortFilter.value;
        window.clearTimeout(searchTimer);
        render();
      });
    }
    if (els.searchInput) {
      els.searchInput.addEventListener('input', function () {
        setQuery(els.searchInput.value);
      });
    }

    function onRange(which) {
      return function () {
        var el = which === 'min' ? els.priceMin : els.priceMax;
        if (!el) return;
        var v = Number(el.value);
        if (!isFinite(v)) v = which === 'min' ? C.priceFloor : C.priceCeil;
        if (which === 'min') {
          var maxAllowed = state.max - priceGap();
          if (v > maxAllowed) v = maxAllowed;
          if (v < C.priceFloor) v = C.priceFloor;
          state.min = v;
        } else {
          var minAllowed = state.min + priceGap();
          if (v < minAllowed) v = minAllowed;
          if (v > C.priceCeil) v = C.priceCeil;
          state.max = v;
        }
        el.value = String(v);
        syncPriceUI();
        window.cancelAnimationFrame(priceFrame);
        priceFrame = window.requestAnimationFrame(function () {
          render();
        });
      };
    }
    if (els.priceMin) els.priceMin.addEventListener('input', onRange('min'));
    if (els.priceMax) els.priceMax.addEventListener('input', onRange('max'));
  }

  function init() {
    if (inited) return;
    inited = true;
    els = {
      searchInput: document.getElementById('searchInput'),
      categoryFilter: document.getElementById('categoryFilter'),
      brandFilter: document.getElementById('brandFilter'),
      sortFilter: document.getElementById('sortFilter'),
      priceMin: document.getElementById('priceMin'),
      priceMax: document.getElementById('priceMax'),
      priceSlider: document.getElementById('priceSlider'),
      priceFill: document.getElementById('priceFill'),
      priceReadout: document.getElementById('priceReadout'),
      clearFilters: document.getElementById('clearFilters'),
      activeChips: document.getElementById('activeChips'),
      resultCount: document.getElementById('resultCount'),
      grid: document.getElementById('productGrid'),
      emptyState: document.getElementById('emptyState')
    };
    resetState();
    syncControls();
    bind();
    render();
  }

  KM.filters = {
    init: init,
    state: function () {
      return {
        query: state.query.trim(),
        category: state.category,
        brand: state.brand,
        min: state.min,
        max: state.max,
        sort: state.sort
      };
    },
    matchesQuery: matchesQuery,
    submit: submit,
    clearAll: clearAll,
    removeChip: removeChip,
    focusCategory: focusCategory,
    focusBrand: focusBrand,
    showDiscounts: showDiscounts,
    showAll: showAll,
    scrollToProducts: scrollToProducts,
    sortLabel: function (key) { return SORT_LABELS[key] || ''; }
  };
})();
