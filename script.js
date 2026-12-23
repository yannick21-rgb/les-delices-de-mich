document.documentElement.classList.add('js');

(() => {
  'use strict';

  const WHATSAPP_NUMBER = '2290167046660';
  const DELIVERY_THRESHOLD = 7500;
  const STORAGE_KEY = 'delices-de-mich-cart-v1';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PRODUCTS = {
    'chips-banane': { name: 'Chips de banane', price: 2500, weight: 'Sachet 250 g', thumb: 'banane', image: 'assets/images/banana-chips.webp' },
    'petits-cailloux': { name: 'Petits cailloux', price: 2000, weight: 'Sachet 200 g', thumb: 'cailloux', image: 'assets/images/petits-cailloux.webp' },
    'patate-douce': { name: 'Chips patate douce', price: 2500, weight: 'Sachet 250 g', thumb: 'patate-douce', image: 'assets/images/patate-douce.webp' },
    'chips-mais': { name: 'Chips maïs', price: 2000, weight: 'Sachet 200 g', thumb: 'chips-mais', image: 'assets/images/chips-mais.webp' },
    'chips-plantain': { name: 'Chips plantain', price: 2500, weight: 'Sachet 250 g', thumb: 'chips-plantain', image: 'assets/images/chips-plantain.webp' },
    'melange': { name: 'Mélange festif', price: 3500, weight: 'Sachet 500 g', thumb: 'melange', image: 'assets/images/melange.webp' }
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const money = (value) => `${new Intl.NumberFormat('fr-FR').format(value)} FCFA`;

  const ICON_PLUS = '<svg class="icon" aria-hidden="true"><use href="#icon-plus"></use></svg>';
  const ICON_CHECK = '<svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg>';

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
  const toast = $('#toast');
  const toastText = $('#toastText');

  let toastTimer;

  function loadCart() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { items: [] };

      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.items)) return { items: [] };

      const items = parsed.items
        .filter((item) => item && PRODUCTS[item.id] && Number.isFinite(item.qty) && item.qty > 0)
        .map((item) => ({
          id: item.id,
          qty: Math.min(99, Math.max(1, Math.floor(item.qty)))
        }));

      return { items };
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
    cartCount.classList.remove('is-bump');
    void cartCount.offsetWidth;
    cartCount.classList.add('is-bump');
  }

  function showToast(message) {
    toastText.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2600);
  }

  function cartItemHTML(item) {
    const product = PRODUCTS[item.id];

    return `
      <div class="cart-item">
        <div class="cart-item__thumb cart-item__thumb--${product.thumb}" aria-hidden="true">
          <img src="${product.image}" alt="" width="58" height="58">
        </div>
        <div class="cart-item__main">
          <div class="cart-item__top">
            <strong>${product.name}</strong>
            <button type="button" class="cart-item__remove" data-remove="${item.id}" aria-label="Retirer ${product.name} du panier">
              <svg class="icon" aria-hidden="true"><use href="#icon-close"></use></svg>
            </button>
          </div>
          <span>${product.weight}</span>
          <div class="qty">
            <button type="button" data-dec="${item.id}" aria-label="Retirer un ${product.name}">−</button>
            <span>${item.qty}</span>
            <button type="button" data-inc="${item.id}" aria-label="Ajouter un ${product.name}">+</button>
          </div>
        </div>
        <div class="cart-item__price">${money(item.qty * product.price)}</div>
      </div>
    `;
  }

  // Synchronise les cartes produits et la barre panier.
  function syncCards(count) {
    $$('#productGrid .product-card__foot').forEach((foot) => {
      let stepper = $('.qty', foot);
      if (!stepper) {
        stepper = document.createElement('div');
        stepper.className = 'qty qty--card';
        foot.append(stepper);
      }
      const add = $('[data-product]', foot);
      const id = add.dataset.product;
      const item = cart.items.find((entry) => entry.id === id);
      add.hidden = Boolean(item);
      stepper.hidden = !item;
      stepper.innerHTML = item
        ? `<button type="button" data-dec="${id}" aria-label="Retirer un sachet">−</button><span>${item.qty}</span><button type="button" data-inc="${id}" aria-label="Ajouter un sachet">+</button>`
        : '';
    });
    $('#cartBar').hidden = count === 0;
    $('#cartBarInfo').textContent = `${count} sachet${count > 1 ? 's' : ''} · ${money(cartTotalValue())}`;
    document.body.classList.toggle('has-items', count > 0);
  }

  function renderCart() {
    const count = cart.items.reduce((sum, item) => sum + item.qty, 0);
    const isEmpty = cart.items.length === 0;

    cartCount.textContent = String(count);
    syncCards(count);
    saveCart(); // aussi quand le panier est vidé
    cartEmpty.hidden = !isEmpty;
    cartList.hidden = isEmpty;
    cartFoot.hidden = isEmpty;

    if (isEmpty) {
      cartList.innerHTML = '';
      cartTotal.textContent = '0 FCFA';
      cartDelivery.hidden = true;
      checkoutForm.querySelector('#checkoutBtn').disabled = true;
      return;
    }

    cartList.innerHTML = cart.items.map(cartItemHTML).join('');
    cartTotal.textContent = money(cartTotalValue());
    checkoutForm.querySelector('#checkoutBtn').disabled = false;

    if (cartTotalValue() >= DELIVERY_THRESHOLD) {
      deliveryText.textContent = 'Livraison offerte';
      deliveryBar.style.width = '100%';
    } else {
      const remaining = DELIVERY_THRESHOLD - cartTotalValue();
      deliveryText.textContent = `Il vous reste ${money(remaining)} pour la livraison offerte`;
      deliveryBar.style.width = `${Math.min(100, (cartTotalValue() / DELIVERY_THRESHOLD) * 100)}%`;
    }

    cartDelivery.hidden = false;
  }

  function addToCart(id) {
    const product = PRODUCTS[id];
    if (!product) return;

    const existing = cart.items.find((item) => item.id === id);
    if (existing) {
      existing.qty = Math.min(99, existing.qty + 1);
    } else {
      cart.items.push({ id, qty: 1 });
    }

    renderCart();
    bumpCart();
    showToast(`${product.name} ajouté au panier`);
  }

  function changeQuantity(id, delta) {
    const item = cart.items.find((entry) => entry.id === id);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
      cart.items = cart.items.filter((entry) => entry.id !== id);
    }

    renderCart();
  }

  function removeFromCart(id) {
    const product = PRODUCTS[id];
    cart.items = cart.items.filter((entry) => entry.id !== id);
    renderCart();
    if (product) showToast(`${product.name} retiré du panier`);
  }

  function buildOrderMessage({ name, phone, address }) {
    const lines = cart.items.map(
      (item) => `• ${item.qty} × ${PRODUCTS[item.id].name} — ${money(item.qty * PRODUCTS[item.id].price)}`
    );

    return [
      'Bonjour Les Délices de Mich !',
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

    const name = $('#cartName').value.trim();
    const phone = $('#cartPhone').value.trim();
    const address = $('#cartAddress').value.trim();

    const message = buildOrderMessage({ name, phone, address });
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

    window.open(url, '_blank');
    showToast('Votre commande est prête sur WhatsApp !');
  });

  /* ---------- Bouton d'ajout ---------- */

  $('#productGrid').addEventListener('click', (event) => {
    const add = event.target.closest('[data-product]');
    const inc = event.target.closest('[data-inc]');
    const dec = event.target.closest('[data-dec]');
    if (add) addToCart(add.dataset.product);
    else if (inc) changeQuantity(inc.dataset.inc, 1);
    else if (dec) changeQuantity(dec.dataset.dec, -1);
  });

  $('#cartBar').addEventListener('click', openCart);

  // Estimation : un sachet de 250 g pour environ 5 invités.
  const guests = $('#guests');
  const sachets = () => Math.ceil(Math.min(1000, Math.max(1, Number(guests.value) || 1)) / 5);
  const updateCalc = () => {
    $('#calcResult').textContent = `Prévoyez environ ${sachets()} sachet${sachets() > 1 ? 's' : ''} de 250 g.`;
  };
  guests.addEventListener('input', updateCalc);
  $('#calcBtn').addEventListener('click', () => {
    const message = `Bonjour Les Délices de Mich ! J’attends ${guests.value} invités, je souhaite un devis pour environ ${sachets()} sachets.`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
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

      $$('.product-card').forEach((card) => {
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
      if (!id || id === '#') return;

      const target = document.querySelector(id);
      if (!target) return;

      event.preventDefault();
      if (link.closest('#mobileMenu')) setMenu(false);
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      history.pushState(null, '', id);
    });
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) setMenu(false);
  });

  /* ---------- En-tête au défilement ---------- */

  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Apparition au défilement ---------- */

  const revealElements = $$('.reveal');

  function revealIfVisible(element) {
    const rect = element.getBoundingClientRect();
    const isInView = rect.top < window.innerHeight - 80 && rect.bottom > 0;
    if (isInView) element.classList.add('is-visible');
  }

  if (!reduceMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealElements.forEach((element) => observer.observe(element));
  } else {
    revealElements.forEach((element) => element.classList.add('is-visible'));
  }

  /* Filet de sécurité : si l'observateur ne déclenche pas, le défilement le fait. */
  window.addEventListener('scroll', () => {
    revealElements.forEach(revealIfVisible);
  }, { passive: true });

  window.addEventListener('resize', () => {
    revealElements.forEach(revealIfVisible);
  });

  revealElements.forEach(revealIfVisible);

  /* ---------- Petit mouvement 3D dans l'héros ---------- */

  const hero = $('.hero');
  const heroStage = $('#heroStage');
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (hero && heroStage && canHover && !reduceMotion) {
    let frame;

    hero.addEventListener('pointermove', (event) => {
      window.cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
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
      const message = `Bonjour Les Délices de Mich ! ${button.dataset.planMessage}`;
      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank');
    });
  });

  /* ---------- État initial ---------- */

  renderCart();
})();