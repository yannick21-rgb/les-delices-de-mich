document.documentElement.classList.add('js');

(() => {
  'use strict';

  const BRAND_NAME = 'Mich Sweet';
  const WHATSAPP_NUMBER = '2290167046660';
  const DELIVERY_THRESHOLD = 7500;
  const STORAGE_KEY = 'mich-sweet-cart-v1';
  const LEGACY_STORAGE_KEY = 'delices-de-mich-cart-v1';
  const MAX_QTY = 99;
  const MAX_GUESTS = 1000;
  const SAFE_HASH_RE = /^#[a-zA-Z0-9_-]+$/;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PRODUCTS = Object.freeze({
    'chips-banane': Object.freeze({ name: 'Chips de banane', price: 2500, weight: 'Sachet 250 g', thumb: 'banane', image: 'assets/images/banana-chips.webp' }),
    'petits-cailloux': Object.freeze({ name: 'Petits cailloux', price: 2000, weight: 'Sachet 200 g', thumb: 'cailloux', image: 'assets/images/petits-cailloux.webp' }),
    'patate-douce': Object.freeze({ name: 'Chips patate douce', price: 2500, weight: 'Sachet 250 g', thumb: 'patate-douce', image: 'assets/images/patate-douce.webp' }),
    'chips-mais': Object.freeze({ name: 'Chips maïs', price: 2000, weight: 'Sachet 200 g', thumb: 'chips-mais', image: 'assets/images/chips-mais.webp' }),
    'chips-plantain': Object.freeze({ name: 'Chips plantain', price: 2500, weight: 'Sachet 250 g', thumb: 'chips-plantain', image: 'assets/images/chips-plantain.webp' }),
    'melange': Object.freeze({ name: 'Mélange festif', price: 3500, weight: 'Sachet 500 g', thumb: 'melange', image: 'assets/images/melange.webp' })
  });

  const hasProduct = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(PRODUCTS, id);

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const numberFormatter = new Intl.NumberFormat('fr-FR');
  const money = (value) => `${numberFormatter.format(value)} FCFA`;

  const sanitizeText = (value, maxLength) =>
    String(value ?? '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .trim()
      .slice(0, maxLength);

  const clampGuests = (value) => Math.min(MAX_GUESTS, Math.max(1, Math.floor(Number(value) || 1)));

  function openWhatsApp(message) {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function createSvgIcon(symbolId) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `#${symbolId}`);
    svg.appendChild(use);
    return svg;
  }

  function createQtyButton(action, id, label, text) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset[action] = id;
    button.setAttribute('aria-label', label);
    button.textContent = text;
    return button;
  }

  const cart = loadCart();

  const cartDialog = $('#cartDialog');
  const cartList = $('#cartList');
  const cartEmpty = $('#cartEmpty');
  const cartFoot = $('#cartFoot');
  const cartCount = $('#cartCount');
  const cartTotal = $('#cartTotal');
  const cartDelivery = $('#cartDelivery');
  const deliveryText = $('#deliveryText');
  const deliveryBar = $('#deliveryBar');
  const checkoutForm = $('#checkoutForm');
  const checkoutBtn = $('#checkoutBtn');
  const cartBar = $('#cartBar');
  const cartBarInfo = $('#cartBarInfo');
  const toast = $('#toast');
  const toastText = $('#toastText');
  const productGrid = $('#productGrid');
  const productCardFeet = $$('.product-card__foot', productGrid);
  const productCards = $$('.product-card', productGrid);

  const cardControls = productCardFeet.map((foot) => {
    const add = $('[data-product]', foot);
    const id = add.dataset.product;
    let stepper = $('.qty', foot);
    if (!stepper) {
      stepper = document.createElement('div');
      stepper.className = 'qty qty--card';
      const decBtn = createQtyButton('dec', id, 'Retirer un sachet', '−');
      const qtySpan = document.createElement('span');
      const incBtn = createQtyButton('inc', id, 'Ajouter un sachet', '+');
      stepper.append(decBtn, qtySpan, incBtn);
      foot.append(stepper);
    }
    return { id, add, stepper, qtySpan: $('span', stepper) };
  });

  let toastTimer;

  function parseCartRaw(raw) {
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items)) return null;

    const merged = new Map();
    for (const item of parsed.items) {
      if (!item || !hasProduct(item.id) || !Number.isFinite(item.qty) || item.qty <= 0) continue;
      const qty = Math.min(MAX_QTY, Math.max(1, Math.floor(item.qty)));
      merged.set(item.id, Math.min(MAX_QTY, (merged.get(item.id) || 0) + qty));
    }

    return { items: Array.from(merged, ([id, qty]) => ({ id, qty })) };
  }

  function loadCart() {
    try {
      const current = parseCartRaw(window.localStorage.getItem(STORAGE_KEY));
      if (current) return current;

      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const migrated = parseCartRaw(legacyRaw);
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        if (migrated) {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
          return migrated;
        }
      }
      return { items: [] };
    } catch (error) {
      return { items: [] };
    }
  }

  function saveCart() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
      /* Le panier peut ne pas être sauvegardé en privé : le site reste utilisable. */
    }
  }

  function cartTotalValue() {
    return cart.items.reduce((total, item) => total + item.qty * PRODUCTS[item.id].price, 0);
  }

  function bumpCart() {
    if (reduceMotion) return;
    if (typeof cartCount.animate === 'function') {
      cartCount.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
        { duration: 400, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      );
      return;
    }
    cartCount.classList.remove('is-bump');
    window.requestAnimationFrame(() => cartCount.classList.add('is-bump'));
  }

  function showToast(message) {
    toastText.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2600);
  }

  function createCartItemElement(item) {
    const product = PRODUCTS[item.id];

    const row = document.createElement('div');
    row.className = 'cart-item';

    const thumb = document.createElement('div');
    thumb.className = `cart-item__thumb cart-item__thumb--${product.thumb}`;
    thumb.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.src = product.image;
    img.alt = '';
    img.width = 58;
    img.height = 58;
    img.loading = 'lazy';
    img.decoding = 'async';
    thumb.appendChild(img);

    const main = document.createElement('div');
    main.className = 'cart-item__main';

    const top = document.createElement('div');
    top.className = 'cart-item__top';
    const title = document.createElement('strong');
    title.textContent = product.name;
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cart-item__remove';
    removeBtn.dataset.remove = item.id;
    removeBtn.setAttribute('aria-label', `Retirer ${product.name} du panier`);
    removeBtn.appendChild(createSvgIcon('icon-close'));
    top.append(title, removeBtn);

    const weight = document.createElement('span');
    weight.textContent = product.weight;

    const qty = document.createElement('div');
    qty.className = 'qty';
    const qtyValue = document.createElement('span');
    qtyValue.textContent = String(item.qty);
    qty.append(
      createQtyButton('dec', item.id, `Retirer un ${product.name}`, '−'),
      qtyValue,
      createQtyButton('inc', item.id, `Ajouter un ${product.name}`, '+')
    );

    main.append(top, weight, qty);

    const price = document.createElement('div');
    price.className = 'cart-item__price';
    price.textContent = money(item.qty * product.price);

    row.append(thumb, main, price);
    return row;
  }

  // Synchronise les cartes produits et la barre panier.
  function syncCards(count, total, qtyMap) {
    for (const control of cardControls) {
      const qty = qtyMap.get(control.id) || 0;
      const inCart = qty > 0;
      control.add.hidden = inCart;
      control.stepper.hidden = !inCart;
      if (inCart) control.qtySpan.textContent = String(qty);
    }

    cartBar.hidden = count === 0;
    cartBarInfo.textContent = `${count} sachet${count > 1 ? 's' : ''} · ${money(total)}`;
    document.body.classList.toggle('has-items', count > 0);
  }

  function renderCart() {
    const qtyMap = new Map();
    let count = 0;
    let total = 0;

    for (const item of cart.items) {
      qtyMap.set(item.id, item.qty);
      count += item.qty;
      total += item.qty * PRODUCTS[item.id].price;
    }

    const isEmpty = cart.items.length === 0;

    cartCount.textContent = String(count);
    syncCards(count, total, qtyMap);
    saveCart();
    cartEmpty.hidden = !isEmpty;
    cartList.hidden = isEmpty;
    cartFoot.hidden = isEmpty;

    if (isEmpty) {
      cartList.replaceChildren();
      cartTotal.textContent = '0 FCFA';
      cartDelivery.hidden = true;
      checkoutBtn.disabled = true;
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const item of cart.items) {
      fragment.appendChild(createCartItemElement(item));
    }
    cartList.replaceChildren(fragment);

    cartTotal.textContent = money(total);
    checkoutBtn.disabled = false;

    if (total >= DELIVERY_THRESHOLD) {
      deliveryText.textContent = 'Livraison offerte';
      deliveryBar.style.width = '100%';
    } else {
      const remaining = DELIVERY_THRESHOLD - total;
      deliveryText.textContent = `Il vous reste ${money(remaining)} pour la livraison offerte`;
      deliveryBar.style.width = `${Math.min(100, (total / DELIVERY_THRESHOLD) * 100)}%`;
    }

    cartDelivery.hidden = false;
  }

  function addToCart(id) {
    if (!hasProduct(id)) return;
    const product = PRODUCTS[id];

    const existing = cart.items.find((item) => item.id === id);
    if (existing) {
      existing.qty = Math.min(MAX_QTY, existing.qty + 1);
    } else {
      cart.items.push({ id, qty: 1 });
    }

    renderCart();
    bumpCart();
    showToast(`${product.name} ajouté au panier`);
  }

  function changeQuantity(id, delta) {
    if (!hasProduct(id)) return;
    const item = cart.items.find((entry) => entry.id === id);
    if (!item) return;

    item.qty = Math.min(MAX_QTY, item.qty + delta);
    if (item.qty <= 0) {
      cart.items = cart.items.filter((entry) => entry.id !== id);
    }

    renderCart();
  }

  function removeFromCart(id) {
    if (!hasProduct(id)) return;
    const product = PRODUCTS[id];
    cart.items = cart.items.filter((entry) => entry.id !== id);
    renderCart();
    showToast(`${product.name} retiré du panier`);
  }

  function buildOrderMessage({ name, phone, address }) {
    const lines = cart.items.map(
      (item) => `• ${item.qty} × ${PRODUCTS[item.id].name} — ${money(item.qty * PRODUCTS[item.id].price)}`
    );

    return [
      `Bonjour ${BRAND_NAME} !`,
      'Je souhaite commander :',
      ...lines,
      `Total : ${money(cartTotalValue())}`,
      '',
      `Nom : ${name}`,
      `Téléphone : ${phone}`,
      `Adresse / retrait : ${address || 'Retrait en boutique'}`
    ].join('\n');
  }

  function openCart() {
    if (typeof cartDialog.showModal === 'function') {
      cartDialog.showModal();
    } else {
      cartDialog.setAttribute('open', '');
    }

    document.body.classList.add('has-cart');
    window.setTimeout(() => $('#cartClose')?.focus(), 60);
  }

  function closeCart() {
    document.body.classList.remove('has-cart');

    if (typeof cartDialog.close === 'function') {
      cartDialog.close();
    } else {
      cartDialog.removeAttribute('open');
    }
  }

  /* ---------- Panier ---------- */

  $('#cartBtn').addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  $('#openCartCta').addEventListener('click', openCart);

  cartDialog.addEventListener('close', () => {
    document.body.classList.remove('has-cart');
  });

  cartDialog.addEventListener('click', (event) => {
    if (event.target === cartDialog) closeCart();
  });

  $('#emptyCartBtn').addEventListener('click', () => {
    closeCart();
    $('#produits').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });

  $('#clearCart').addEventListener('click', () => {
    cart.items = [];
    renderCart();
    showToast('Panier vidé');
  });

  cartList.addEventListener('click', (event) => {
    const increase = event.target.closest('[data-inc]');
    const decrease = event.target.closest('[data-dec]');
    const remove = event.target.closest('[data-remove]');

    if (increase) changeQuantity(increase.dataset.inc, 1);
    else if (decrease) changeQuantity(decrease.dataset.dec, -1);
    else if (remove) removeFromCart(remove.dataset.remove);
  });

  checkoutForm.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!cart.items.length) return;
    if (!checkoutForm.reportValidity()) return;

    const name = sanitizeText($('#cartName').value, 80);
    const phone = sanitizeText($('#cartPhone').value, 25);
    const address = sanitizeText($('#cartAddress').value, 180);

    if (!name || !phone) return;

    openWhatsApp(buildOrderMessage({ name, phone, address }));
    showToast('Votre commande est prête sur WhatsApp !');
  });

  /* ---------- Bouton d'ajout ---------- */

  productGrid.addEventListener('click', (event) => {
    const add = event.target.closest('[data-product]');
    const inc = event.target.closest('[data-inc]');
    const dec = event.target.closest('[data-dec]');
    if (add) addToCart(add.dataset.product);
    else if (inc) changeQuantity(inc.dataset.inc, 1);
    else if (dec) changeQuantity(dec.dataset.dec, -1);
  });

  cartBar.addEventListener('click', openCart);

  // Estimation : un sachet de 250 g pour environ 5 invités.
  const guests = $('#guests');
  const calcResult = $('#calcResult');
  const sachets = (guestCount) => Math.ceil(guestCount / 5);
  const updateCalc = () => {
    const count = sachets(clampGuests(guests.value));
    calcResult.textContent = `Prévoyez environ ${count} sachet${count > 1 ? 's' : ''} de 250 g.`;
  };
  guests.addEventListener('input', updateCalc);
  $('#calcBtn').addEventListener('click', () => {
    const guestCount = clampGuests(guests.value);
    const count = sachets(guestCount);
    openWhatsApp(`Bonjour ${BRAND_NAME} ! J’attends ${guestCount} invités, je souhaite un devis pour environ ${count} sachet${count > 1 ? 's' : ''}.`);
  });
  updateCalc();

  /* ---------- Filtres ---------- */

  const filterButtons = $$('.filter');

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      filterButtons.forEach((entry) => {
        const isActive = entry === button;
        entry.classList.toggle('is-active', isActive);
        entry.setAttribute('aria-pressed', String(isActive));
      });

      const filter = button.dataset.filter;

      productCards.forEach((card) => {
        const shouldShow = filter === 'all' || card.dataset.category === filter;

        if (!shouldShow) {
          card.hidden = true;
          return;
        }

        card.hidden = false;

        if (!reduceMotion && typeof card.animate === 'function') {
          card.animate(
            [
              { opacity: 0, transform: 'translateY(12px)' },
              { opacity: 1, transform: 'translateY(0)' }
            ],
            { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
          );
        }
      });
    });
  });

  /* ---------- Menu mobile ---------- */

  const menuBtn = $('#menuBtn');
  const mobileMenu = $('#mobileMenu');

  function setMenu(open) {
    mobileMenu.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');

    if (open) {
      mobileMenu.removeAttribute('inert');
    } else {
      mobileMenu.setAttribute('inert', '');
    }
  }

  menuBtn.addEventListener('click', () => {
    setMenu(!mobileMenu.classList.contains('is-open'));
  });

  /* ---------- Navigation interne ---------- */

  $$('a[href^="#"]').forEach((link) => {
    if (link.classList.contains('skip-link')) return;

    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href');
      if (!id || !SAFE_HASH_RE.test(id)) return;

      const target = document.getElementById(id.slice(1));
      if (!target) return;

      event.preventDefault();
      if (link.closest('#mobileMenu')) setMenu(false);
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      history.pushState(null, '', id);
    });
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) setMenu(false);
  }, { passive: true });

  /* ---------- En-tête au défilement ---------- */

  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Apparition au défilement ---------- */

  const pendingReveal = new Set($$('.reveal'));

  function cleanupRevealListeners() {
    window.removeEventListener('scroll', onRevealCheck);
    window.removeEventListener('resize', onRevealCheck);
  }

  function revealElement(element) {
    element.classList.add('is-visible');
    pendingReveal.delete(element);
    if (pendingReveal.size === 0) cleanupRevealListeners();
  }

  let revealRaf = 0;
  function onRevealCheck() {
    if (revealRaf || pendingReveal.size === 0) return;
    revealRaf = window.requestAnimationFrame(() => {
      revealRaf = 0;
      const threshold = window.innerHeight - 80;
      pendingReveal.forEach((element) => {
        const rect = element.getBoundingClientRect();
        if (rect.top < threshold && rect.bottom > 0) {
          revealElement(element);
        }
      });
    });
  }

  if (!reduceMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealElement(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    pendingReveal.forEach((element) => observer.observe(element));
    window.addEventListener('scroll', onRevealCheck, { passive: true });
    window.addEventListener('resize', onRevealCheck, { passive: true });
    onRevealCheck();
  } else {
    pendingReveal.forEach((element) => revealElement(element));
  }

  /* ---------- Petit mouvement 3D dans l'héros ---------- */

  const hero = $('.hero');
  const heroStage = $('#heroStage');
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (hero && heroStage && canHover && !reduceMotion) {
    let frame = 0;

    hero.addEventListener('pointermove', (event) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const bounds = hero.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;

        heroStage.style.setProperty('--rx', `${(-y * 3.5).toFixed(2)}deg`);
        heroStage.style.setProperty('--ry', `${(x * 4).toFixed(2)}deg`);
      });
    });

    hero.addEventListener('pointerleave', () => {
      heroStage.style.setProperty('--rx', '0deg');
      heroStage.style.setProperty('--ry', '0deg');
    });
  }

  /* ---------- Formules ---------- */

  $$('[data-plan-message]').forEach((button) => {
    button.addEventListener('click', () => {
      const planMessage = sanitizeText(button.dataset.planMessage, 240);
      openWhatsApp(`Bonjour ${BRAND_NAME} ! ${planMessage}`);
    });
  });

  /* ---------- État initial ---------- */

  renderCart();
})();
