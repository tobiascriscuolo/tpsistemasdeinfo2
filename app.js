const LOW_STOCK_THRESHOLD = 15;
const MAX_IMAGE_MB = 15;
const MIN_IMAGE_WIDTH = 200;
const MAX_STOCK_DISPLAY = 50;

const PRODUCTS = [
  { id: 'mate-imperial', name: 'Mate Imperial', desc: 'Mate premium con grabado laser', category: 'mates', emoji: '🧉', price: 12500, stockKey: 'mate-imperial', previewType: 'mate' },
  { id: 'mate-madera', name: 'Mate de Madera', desc: 'Madera natural, ideal para logos', category: 'mates', emoji: '🪵', price: 9800, stockKey: 'mate-madera', previewType: 'mate',
    colorVariants: [
      { id: 'oscuro', name: 'Oscuro', color: '#8B4513', image: 'assets/mate-madera-oscuro.png' },
      { id: 'claro', name: 'Claro', color: '#DEB887', image: 'assets/mate-madera-claro.png' }
    ], imageVersion: 1 },
  { id: 'mate-camionero', name: 'Mate Camionero', desc: 'Formato camionero clasico', category: 'mates', emoji: '🚛', price: 11200, stockKey: 'mate-camionero', previewType: 'mate', 
    colorVariants: [
      { id: 'marron', name: 'Marrón', color: '#6B4423', image: 'assets/mate-camionero-marron.png' },
      { id: 'negro', name: 'Negro', color: '#1a1a1a', image: 'assets/mate-camionero-negro.png' }
    ], imageVersion: 16 },
  { id: 'termo-1l', name: 'Termo Stanley 1L', desc: 'Termo grabado frontal', category: 'termos', emoji: '🫖', price: 18500, stockKey: 'termo-1l', previewType: 'termo',
    colorVariants: [
      { id: 'rojo', name: 'Rojo', color: '#C41E3A', image: 'assets/termo-1l-rojo.png' },
      { id: 'gris', name: 'Gris', color: '#4A4A4A', image: 'assets/termo-1l-gris.png' },
      { id: 'verde', name: 'Verde', color: '#6B8E6B', image: 'assets/termo-1l-verde.png' }
    ], imageVersion: 3 },
  { id: 'termo-750', name: 'Termo 750ml', desc: 'Compacto para viaje', category: 'termos', emoji: '☕', price: 15200, stockKey: 'termo-750', previewType: 'termo' },
  { id: 'bombilla-pico', name: 'Bombilla Pico de Loro', desc: 'Accesorio de acero', category: 'accesorios', emoji: '🥄', price: 4500, stockKey: 'bombilla-pico' },
  { id: 'kit-airbag', name: 'Kit Airbag', desc: 'Mate + bombilla + caja de regalo', category: 'kits', emoji: '🎁', price: 28900, stockKey: 'kit-airbag', kitId: 'kit-airbag' },
  { id: 'kit-mate-termo', name: 'Kit dless Completo', desc: 'Mate Imperial + Termo personalizado', category: 'kits', emoji: '✨', price: 32000, stockKey: 'kit-mate-termo', kitId: 'kit-mate-termo' },
];

const KITS = {
  'kit-airbag': {
    name: 'Kit Airbag',
    components: [
      { stockKey: 'mate-madera', qty: 1, label: 'Mate de madera' },
      { stockKey: 'bombilla-pico', qty: 1, label: 'Bombilla pico de loro' },
    ],
  },
  'kit-mate-termo': {
    name: 'Kit Mate + Termo',
    components: [
      { stockKey: 'mate-imperial', qty: 1, label: 'Mate Imperial' },
      { stockKey: 'termo-1l', qty: 1, label: 'Termo 1L' },
    ],
  },
};

let stock = {
  'mate-imperial': 42,
  'mate-madera-oscuro': 7,
  'mate-madera-claro': 5,
  'mate-camionero-marron': 15,
  'mate-camionero-negro': 13,
  'termo-1l-rojo': 3,
  'termo-1l-gris': 3,
  'termo-1l-verde': 2,
  'termo-750': 22,
  'bombilla-pico': 35,
  'kit-airbag': 6,
  'kit-mate-termo': 4,
};

let orders = [];
let cartCount = 0;
let selectedProductId = null;
let uploadedImageData = null;
let currentFilter = 'all';
let searchQuery = '';
let engraveSide = 'front';
let engraveSize = 100;
let userRole = 'client';
let selectedColors = {};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function getStockStatus(qty) {
  if (qty <= 0) return 'out';
  if (qty <= LOW_STOCK_THRESHOLD) return 'low';
  return 'ok';
}

function isAdmin() {
  return userRole === 'admin';
}

function getStockLabel(status) {
  if (status === 'out') return 'Agotado';
  if (status === 'low') return 'Bajo Stock';
  return 'Stock Correcto';
}

function getClientAvailability(qty) {
  return qty > 0
    ? { label: 'Disponible', class: 'available' }
    : { label: 'No disponible', class: 'unavailable' };
}

function stockBarWidth(qty) {
  if (qty <= 0) return 8;
  return Math.min(100, Math.round((qty / MAX_STOCK_DISPLAY) * 100));
}

function formatPrice(n) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n);
}

function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3500);
}

function navigate(viewId) {
  if (viewId === 'stock' && !isAdmin()) {
    showToast('El inventario solo es visible para administradores.');
    viewId = 'catalog';
  }
  $$('.view').forEach((v) => v.classList.remove('active'));
  const el = $(`#view-${viewId}`);
  if (el) el.classList.add('active');
  $$('.nav-link').forEach((l) => {
    l.classList.toggle('active', l.dataset.nav === viewId);
  });
  if (viewId === 'catalog') {
    renderCatalog();
    if (isAdmin()) renderInventorySidebar();
  }
  if (viewId === 'stock' && isAdmin()) renderStock();
  if (viewId === 'orders') renderOrders();
}

function applyRoleUI() {
  document.body.classList.toggle('role-admin', isAdmin());
  document.body.classList.toggle('role-client', !isAdmin());

  const badge = $('#roleBadge');
  if (badge) badge.textContent = isAdmin() ? 'Administrador' : 'Cliente';

  $$('.role-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.role === userRole);
  });

  const layout = $('#catalogLayout');
  if (layout) layout.classList.toggle('catalog-full', !isAdmin());

  const ordersTitle = $('#ordersTitle');
  if (ordersTitle) {
    ordersTitle.textContent = isAdmin() ? 'Gestion de pedidos' : 'Mis pedidos';
  }

  const activeView = $('.view.active');
  if (activeView?.id === 'view-stock' && !isAdmin()) {
    navigate('home');
  } else {
    renderCatalog();
    if (isAdmin()) renderInventorySidebar();
    renderOrders();
  }
}

function setRole(role) {
  userRole = role === 'admin' ? 'admin' : 'client';
  applyRoleUI();
  showToast(isAdmin() ? 'Sesion: Administrador' : 'Sesion: Cliente');
}

function getProductStock(product) {
  if (product.kitId) {
    const kit = KITS[product.kitId];
    return Math.min(...kit.components.map((c) => Math.floor(stock[c.stockKey] / c.qty)));
  }
  if (product.colorVariants) {
    return product.colorVariants.reduce((sum, v) => sum + (stock[`${product.stockKey}-${v.id}`] ?? 0), 0);
  }
  return stock[product.stockKey] ?? 0;
}

function getColorStock(product, colorId) {
  if (!product.colorVariants) return getProductStock(product);
  return stock[`${product.stockKey}-${colorId}`] ?? 0;
}

function renderInventorySidebar() {
  if (!isAdmin()) return;
  const list = $('#inventorySidebar');
  if (!list) return;
  const items = PRODUCTS.filter((p) => !p.kitId).slice(0, 8);
  let html = '';
  items.forEach((p) => {
    if (p.colorVariants) {
      p.colorVariants.forEach((v) => {
        const qty = stock[`${p.stockKey}-${v.id}`] ?? 0;
        const st = getStockStatus(qty);
        html += `
          <li>
            <span class="inv-thumb" style="background-color: ${v.color}; border-radius: 4px;"></span>
            <div class="inv-info">
              <span class="inv-name">${p.name} - ${v.name}</span>
              <span class="inv-qty">${qty} unidades</span>
              <div class="inv-bar ${st}"><span></span></div>
            </div>
            <span class="status-pill ${st}">${st === 'ok' ? 'OK' : st === 'low' ? 'Bajo' : '—'}</span>
          </li>`;
      });
    } else {
      const qty = stock[p.stockKey] ?? 0;
      const st = getStockStatus(qty);
      html += `
        <li>
          <span class="inv-thumb">${p.emoji}</span>
          <div class="inv-info">
            <span class="inv-name">${p.name}</span>
            <span class="inv-qty">${qty} unidades</span>
            <div class="inv-bar ${st}"><span></span></div>
          </div>
          <span class="status-pill ${st}">${st === 'ok' ? 'OK' : st === 'low' ? 'Bajo' : '—'}</span>
        </li>`;
    }
  });
  list.innerHTML = html;
}

function getSelectedColor(product) {
  if (!product.colorVariants) return null;
  return selectedColors[product.id] || product.colorVariants[0].id;
}

function getProductImage(product) {
  if (product.colorVariants) {
    const colorId = getSelectedColor(product);
    const variant = product.colorVariants.find(v => v.id === colorId);
    return variant ? variant.image : product.colorVariants[0].image;
  }
  return product.previewImage;
}

function getProductCardImageHtml(product) {
  const image = getProductImage(product);
  if (image) {
    const src = imageUrl(image, product);
    return `<img src="${src}" alt="${escapeHtml(product.name)}" class="product-card-photo" data-product-id="${product.id}" onerror="this.replaceWith(document.createTextNode('${product.emoji}'))" />`;
  }
  return product.emoji;
}

function getColorSwatchesHtml(product) {
  if (!product.colorVariants) return '';
  const selectedColor = getSelectedColor(product);
  return `<div class="color-swatches" data-product-id="${product.id}">
    ${product.colorVariants.map(v => `
      <button type="button" class="color-swatch ${v.id === selectedColor ? 'active' : ''}" 
        data-color="${v.id}" data-product-id="${product.id}"
        style="background-color: ${v.color}" title="${v.name}">
      </button>
    `).join('')}
  </div>`;
}

function renderCatalog() {
  const grid = $('#catalogGrid');
  const filtered = PRODUCTS.filter((p) => {
    const matchFilter = currentFilter === 'all' || p.category === currentFilter;
    const matchSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchFilter && matchSearch;
  });

  grid.innerHTML = filtered
    .map((p) => {
      const qty = getProductStock(p);
      const status = getStockStatus(qty);
      const disabled = qty <= 0;

      const imageHtml = getProductCardImageHtml(p);
      const hasImage = p.previewImage || p.colorVariants;
      const imageClass = hasImage ? 'product-image has-photo' : 'product-image';
      const colorSwatches = getColorSwatchesHtml(p);

      if (isAdmin()) {
        const barW = stockBarWidth(qty);
        return `
        <article class="product-card status-${status}" data-id="${p.id}">
          <div class="${imageClass}">${imageHtml}${colorSwatches}</div>
          <div class="product-body">
            <h3>${p.name}</h3>
            <p class="product-desc">${p.desc || p.category}</p>
            <p class="product-price">${formatPrice(p.price)}</p>
            <span class="status-pill ${status}">${getStockLabel(status)} · ${qty} u.</span>
            <div class="stock-bar-card ${status}"><span style="width:${barW}%"></span></div>
            <button type="button" class="btn btn-cyan btn-sm" data-action="customize" data-id="${p.id}" ${disabled ? 'disabled' : ''} style="width:100%">
              Personalizar
            </button>
          </div>
        </article>`;
      }

      const avail = getClientAvailability(qty);
      return `
        <article class="product-card availability-${avail.class}" data-id="${p.id}">
          <div class="${imageClass}">${imageHtml}${colorSwatches}</div>
          <div class="product-body">
            <h3>${p.name}</h3>
            <p class="product-desc">${p.desc || p.category}</p>
            <p class="product-price">${formatPrice(p.price)}</p>
            <span class="availability-pill ${avail.class}">${avail.label}</span>
            <button type="button" class="btn btn-cyan btn-sm" data-action="customize" data-id="${p.id}" ${disabled ? 'disabled' : ''} style="width:100%">
              ${disabled ? 'No disponible' : 'Personalizar'}
            </button>
          </div>
        </article>`;
    })
    .join('');

  grid.querySelectorAll('[data-action="customize"]').forEach((btn) => {
    btn.addEventListener('click', () => openCustomize(btn.dataset.id));
  });
  
  grid.querySelectorAll('.color-swatch').forEach((swatch) => {
    swatch.addEventListener('click', (e) => {
      e.stopPropagation();
      const productId = swatch.dataset.productId;
      const colorId = swatch.dataset.color;
      selectedColors[productId] = colorId;
      renderCatalog();
    });
  });
  
  if (isAdmin()) renderInventorySidebar();
}

function populateProductSelect() {
  const sel = $('#customProduct');
  if (!sel) return;
  sel.innerHTML =
    '<option value="">— Elegir producto —</option>' +
    PRODUCTS.filter((p) => getProductStock(p) > 0)
      .map((p) => `<option value="${p.id}">${p.name}</option>`)
      .join('');
}

function openCustomize(productId) {
  selectedProductId = productId;
  populateProductSelect();
  $('#customProduct').value = productId;
  updatePreview();
  $$('.nav-link').forEach((l) => l.classList.toggle('active', l.dataset.nav === 'customize'));
  $$('.view').forEach((v) => v.classList.remove('active'));
  $('#view-customize').classList.add('active');
}

function getEngraveHtml() {
  const text = $('#customText')?.value.trim() || '';
  const font = $('#customFont')?.value || 'Inter, sans-serif';
  const scale = engraveSize / 100;
  let html = '';
  if (text) {
    html += `<span class="engrave-text" style="font-family:${font};transform:scale(${scale})">${escapeHtml(text)}</span>`;
  }
  if (uploadedImageData) {
    html += `<img src="${uploadedImageData}" alt="Diseno" style="transform:scale(${scale})" />`;
  }
  return html;
}

function imageUrl(path, product) {
  const v = product?.imageVersion ?? 1;
  return `${path}?v=${v}`;
}

function getPreviewImageSources(product) {
  let imagePath;
  if (product?.colorVariants) {
    const colorId = getSelectedColor(product);
    const variant = product.colorVariants.find(v => v.id === colorId);
    imagePath = variant?.image;
  } else {
    imagePath = product?.previewImage;
  }
  if (!imagePath) return [];
  const base = imagePath.replace(/\.(png|jpg|jpeg|webp)$/i, '');
  const v = product.imageVersion ?? 1;
  const q = `?v=${v}`;
  return [`${base}.png${q}`, `${base}.jpeg${q}`, `${base}.jpg${q}`, `${base}.webp${q}`];
}

function setMatePreviewPhoto(product) {
  const matePhoto = $('#mateProductPhoto');
  const mateSilhouette = $('#mateSilhouette');
  if (!matePhoto || !mateSilhouette) return;

  const sources = getPreviewImageSources(product);
  if (!sources.length) {
    matePhoto.hidden = true;
    matePhoto.removeAttribute('src');
    mateSilhouette.hidden = false;
    return;
  }

  let index = 0;
  const tryNext = () => {
    if (index >= sources.length) {
      matePhoto.hidden = true;
      mateSilhouette.hidden = false;
      return;
    }
    matePhoto.src = sources[index++];
  };

  matePhoto.onload = () => {
    matePhoto.hidden = false;
    mateSilhouette.hidden = true;
  };
  matePhoto.onerror = tryNext;
  tryNext();
}

function setTermoPreviewPhoto(product) {
  const termoPhoto = $('#termoProductPhoto');
  const termoSilhouette = $('#termoSilhouette');
  if (!termoPhoto || !termoSilhouette) return;

  const sources = getPreviewImageSources(product);
  if (!sources.length) {
    termoPhoto.hidden = true;
    termoPhoto.removeAttribute('src');
    termoSilhouette.hidden = false;
    return;
  }

  let index = 0;
  const tryNext = () => {
    if (index >= sources.length) {
      termoPhoto.hidden = true;
      termoSilhouette.hidden = false;
      return;
    }
    termoPhoto.src = sources[index++];
  };

  termoPhoto.onload = () => {
    termoPhoto.hidden = false;
    termoSilhouette.hidden = true;
  };
  termoPhoto.onerror = tryNext;
  tryNext();
}

function updatePreview() {
  const id = $('#customProduct')?.value || selectedProductId;
  const product = PRODUCTS.find((p) => p.id === id);
  const html = getEngraveHtml();
  const termoWrap = $('#previewTermo');
  const mateWrap = $('#previewMate');
  const termoEngrave = $('#engraveTermo');
  const mateEngrave = $('#engraveMate');

  const previewType = product?.previewType
    || (product?.category === 'termos' ? 'termo' : product?.category === 'mates' ? 'mate' : 'mate');

  if (termoWrap) termoWrap.hidden = previewType !== 'termo';
  if (mateWrap) mateWrap.hidden = previewType !== 'mate';

  if (termoEngrave) termoEngrave.innerHTML = previewType === 'termo' ? html : '';
  if (mateEngrave) mateEngrave.innerHTML = previewType === 'mate' ? html : '';

  const hasImage = product?.previewImage || product?.colorVariants;
  
  if (previewType === 'mate' && hasImage) {
    setMatePreviewPhoto(product);
  } else {
    const matePhoto = $('#mateProductPhoto');
    const mateSilhouette = $('#mateSilhouette');
    if (matePhoto) {
      matePhoto.hidden = true;
      matePhoto.removeAttribute('src');
    }
    if (mateSilhouette) mateSilhouette.hidden = false;
  }

  if (previewType === 'termo' && hasImage) {
    setTermoPreviewPhoto(product);
  } else {
    const termoPhoto = $('#termoProductPhoto');
    const termoSilhouette = $('#termoSilhouette');
    if (termoPhoto) {
      termoPhoto.hidden = true;
      termoPhoto.removeAttribute('src');
    }
    if (termoSilhouette) termoSilhouette.hidden = false;
  }

  updateColorSelector(product);

  const btn = $('#confirmOrder');
  if (btn) btn.disabled = !product || !(($('#customText')?.value.trim()) || uploadedImageData);
}

function updateColorSelector(product) {
  const colorSelector = $('#colorSelector');
  const colorOptions = $('#colorOptions');
  if (!colorSelector || !colorOptions) return;

  if (!product?.colorVariants) {
    colorSelector.hidden = true;
    return;
  }

  colorSelector.hidden = false;
  const selectedColor = getSelectedColor(product);
  
  colorOptions.innerHTML = product.colorVariants.map(v => `
    <button type="button" class="color-option ${v.id === selectedColor ? 'active' : ''}" 
      data-color="${v.id}" style="background-color: ${v.color}" title="${v.name}">
    </button>
  `).join('');

  colorOptions.querySelectorAll('.color-option').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedColors[product.id] = btn.dataset.color;
      updatePreview();
    });
  });
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function showUploadFeedback(msg, type) {
  const el = $('#uploadFeedback');
  if (!el) return;
  el.hidden = false;
  el.className = `upload-feedback ${type}`;
  el.textContent = msg;
}

function validateImage(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (!['jpg', 'jpeg', 'png'].includes(ext)) {
    return { ok: false, msg: 'Formato no valido. Solo JPG y PNG.' };
  }
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
    return { ok: false, msg: `El archivo supera los ${MAX_IMAGE_MB} MB.` };
  }
  return { ok: true };
}

function processImageFile(file) {
  const validation = validateImage(file);
  if (!validation.ok) {
    uploadedImageData = null;
    showUploadFeedback(validation.msg, 'error');
    updatePreview();
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      if (img.width < MIN_IMAGE_WIDTH || img.height < MIN_IMAGE_WIDTH) {
        uploadedImageData = null;
        showUploadFeedback('Resolucion insuficiente. Minimo 200x200 px.', 'warn');
        updatePreview();
        return;
      }
      uploadedImageData = e.target.result;
      showUploadFeedback(`Imagen cargada (${(file.size / 1024).toFixed(0)} KB)`, 'success');
      updatePreview();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function deductStockForSale(product) {
  if (product.kitId) {
    KITS[product.kitId].components.forEach((c) => {
      stock[c.stockKey] = Math.max(0, (stock[c.stockKey] || 0) - c.qty);
    });
  }
  stock[product.stockKey] = Math.max(0, (stock[product.stockKey] || 0) - 1);
}

function showOrderWidget(order, product) {
  if (!isAdmin()) return;
  const w = $('#orderWidget');
  if (!w) return;
  w.hidden = false;
  $('#lastOrderId').textContent = order.id.replace('PED-', '#');
  $('#lastOrderDesc').textContent = `1x ${product.name} (Customizado)`;
}

function confirmOrder() {
  const product = PRODUCTS.find((p) => p.id === ($('#customProduct')?.value || selectedProductId));
  if (!product) return;
  if (getProductStock(product) <= 0) {
    showToast('Producto agotado.');
    return;
  }
  const text = $('#customText')?.value.trim();
  if (!text && !uploadedImageData) {
    showToast('Subi una imagen o escribi un texto.');
    return;
  }
  deductStockForSale(product);
  const order = {
    id: `PED-${Date.now().toString(36).toUpperCase()}`,
    product: product.name,
    text: text || null,
    hasImage: !!uploadedImageData,
    status: 'pending',
    createdAt: new Date().toLocaleString('es-AR'),
  };
  orders.unshift(order);
  cartCount++;
  $('#cartBadge').textContent = cartCount;
  showOrderWidget(order, product);
  showToast(`${order.id} agregado al carrito`);
  $('#customText').value = '';
  uploadedImageData = null;
  $('#uploadFeedback').hidden = true;
  $('#imageInput').value = '';
  updatePreview();
  renderCatalog();
}

function renderStock() {
  const tbody = $('#stockTableBody');
  const stockItems = Object.entries(stock).map(([key, qty]) => {
    let product = PRODUCTS.find((p) => p.stockKey === key);
    let variantName = '';
    if (!product) {
      const productWithVariant = PRODUCTS.find((p) => p.colorVariants && key.startsWith(p.stockKey + '-'));
      if (productWithVariant) {
        product = productWithVariant;
        const colorId = key.replace(productWithVariant.stockKey + '-', '');
        const variant = productWithVariant.colorVariants.find(v => v.id === colorId);
        variantName = variant ? ` - ${variant.name}` : '';
      }
    }
    return { key, name: (product?.name || key) + variantName, category: product?.category || '—', qty, status: getStockStatus(qty) };
  });
  tbody.innerHTML = stockItems
    .map((item) => `
    <tr class="stock-row ${item.status}">
      <td>${item.name}</td><td>${item.category}</td><td><strong>${item.qty}</strong></td>
      <td>${getStockLabel(item.status)}</td>
    </tr>`).join('');

  const alerts = $('#stockAlerts');
  const lowItems = stockItems.filter((i) => i.status === 'low' || i.status === 'out');
  alerts.innerHTML = lowItems.map((i) =>
    `<div class="alert-banner">${i.name}: ${i.qty} u. — ${i.status === 'out' ? 'REPONER URGENTE' : 'stock bajo (≤15)'}</div>`
  ).join('');

  $('#kitsGrid').innerHTML = Object.entries(KITS).map(([id, kit]) => {
    const comps = kit.components.map((c) => {
      const q = stock[c.stockKey] ?? 0;
      const st = getStockStatus(q);
      return `<li><span>${c.label}</span> <span class="status-pill ${st}">${q} u.</span></li>`;
    }).join('');
    return `<div class="kit-card"><h4>${kit.name}</h4><ul class="kit-components">${comps}</ul></div>`;
  }).join('');

  const simSel = $('#simulateKit');
  simSel.innerHTML = Object.keys(KITS)
    .filter((id) => getProductStock(PRODUCTS.find((p) => p.kitId === id)) > 0)
    .map((id) => `<option value="${id}">${KITS[id].name}</option>`).join('');
}

function simulateKitSale() {
  const kitId = $('#simulateKit').value;
  const product = PRODUCTS.find((p) => p.kitId === kitId);
  if (!product || getProductStock(product) <= 0) {
    showToast('Kit agotado.');
    return;
  }
  deductStockForSale(product);
  showToast(`Venta: ${product.name}. Stock actualizado.`);
  renderStock();
  renderCatalog();
}

function renderOrders() {
  const list = $('#ordersList');
  const empty = $('#ordersEmpty');
  if (!orders.length) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  const labels = { pending: 'Pendiente', processing: 'En proceso de grabado', done: 'Terminado', shipped: 'Despachado' };
  list.innerHTML = orders.map((o) => `
    <div class="order-card">
      <div>
        <div class="order-id">${o.id}</div>
        <strong>${o.product}</strong>
        ${o.text ? `<p style="color:var(--text-muted);font-size:0.85rem">"${escapeHtml(o.text)}"</p>` : ''}
        <p style="color:var(--text-muted);font-size:0.8rem">${o.createdAt}</p>
      </div>
      <div>
        <span class="order-status ${o.status}">${labels[o.status]}</span>
        ${isAdmin() && o.status === 'pending' ? `<button type="button" class="btn btn-outline btn-sm" style="margin-top:0.5rem;display:block" data-advance="${o.id}">Pasar a grabado</button>` : ''}
      </div>
    </div>`).join('');

  list.querySelectorAll('[data-advance]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const order = orders.find((x) => x.id === btn.dataset.advance);
      if (order) {
        order.status = 'processing';
        showToast(`Email enviado: ${order.id} en proceso de grabado`);
        renderOrders();
      }
    });
  });
}

function initNav() {
  $$('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(el.dataset.nav);
    });
  });
}

function initCatalog() {
  $('#searchInput')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderCatalog();
  });
  $$('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      $$('.filter-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      currentFilter = chip.dataset.filter;
      renderCatalog();
    });
  });
}

function initCustomize() {
  $('#customProduct')?.addEventListener('change', updatePreview);
  $('#customText')?.addEventListener('input', updatePreview);
  $('#customFont')?.addEventListener('change', updatePreview);
  $('#confirmOrder')?.addEventListener('click', confirmOrder);
  $('#browseBtn')?.addEventListener('click', (e) => { e.stopPropagation(); $('#imageInput').click(); });

  const zone = $('#uploadZone');
  const input = $('#imageInput');
  if (!zone || !input) return;

  zone.addEventListener('click', () => input.click());
  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    if (e.dataTransfer.files[0]) processImageFile(e.dataTransfer.files[0]);
  });
  input.addEventListener('change', () => { if (input.files[0]) processImageFile(input.files[0]); });

  $('#sizeSlider')?.addEventListener('input', (e) => {
    engraveSize = +e.target.value;
    $('#sizeValue').textContent = engraveSize;
    updatePreview();
  });

  $$('.toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.toggle-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      engraveSide = btn.dataset.side;
    });
  });
}

function initStock() {
  $('#simulateSale')?.addEventListener('click', simulateKitSale);
}

function initRoleSwitcher() {
  $$('.role-btn').forEach((btn) => {
    btn.addEventListener('click', () => setRole(btn.dataset.role));
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initCatalog();
  initCustomize();
  initStock();
  initRoleSwitcher();
  applyRoleUI();
  populateProductSelect();
});
