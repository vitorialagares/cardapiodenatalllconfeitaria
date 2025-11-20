// script.js (versão robusta — substitua seu script.js por este)
document.addEventListener('DOMContentLoaded', function () {
  const WA_PHONE = '5511981654497';
  const whatsappLink = document.getElementById('whatsapp-link');
  if (whatsappLink) whatsappLink.href = `https://wa.me/${WA_PHONE}`;

  const LS_KEY = 'll_cart';

  // retorna sempre um Array — faz migração se encontrar formatos antigos
  function getCart() {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);

      // já é array -> ok
      if (Array.isArray(parsed)) return parsed;

      // se for objeto (mapping id -> qty OR id -> item), converte
      if (parsed && typeof parsed === 'object') {
        const arr = [];
        for (const key of Object.keys(parsed)) {
          const val = parsed[key];
          // caso simples: { "prod-id": qtyNumber }
          if (typeof val === 'number') {
            arr.push({ id: key, name: key, price: 0, img: '', qty: val });
          }
          // caso objeto: { "prod-id": { id, name, price, img, qty } }
          else if (val && typeof val === 'object') {
            arr.push({
              id: val.id || key,
              name: val.name || key,
              price: Number(val.price) || 0,
              img: val.img || '',
              qty: val.qty || 1
            });
          }
        }
        // salva a versão migrada para evitar problemas futuros
        localStorage.setItem(LS_KEY, JSON.stringify(arr));
        console.info('ll_cart migrated from object to array format.');
        return arr;
      }

      // qualquer outro formato: limpar para evitar travar
      console.warn('ll_cart has unsupported format — resetting.');
      localStorage.removeItem(LS_KEY);
      return [];
    } catch (err) {
      console.error('Error parsing ll_cart, clearing it.', err);
      localStorage.removeItem(LS_KEY);
      return [];
    }
  }

  function saveCart(cart) {
    if (!Array.isArray(cart)) cart = Array.isArray(cart) ? cart : [];
    localStorage.setItem(LS_KEY, JSON.stringify(cart));
    updateCartCount();
  }

  function updateCartCount() {
    try {
      const cart = getCart();
      const totalQty = Array.isArray(cart) ? cart.reduce((s, i) => s + (Number(i.qty) || 0), 0) : 0;
      const el = document.getElementById('cart-count');
      if (el) el.textContent = totalQty;
    } catch (e) {
      console.error('updateCartCount error:', e);
      // força reset se algo muito estranho acontecer
      localStorage.removeItem(LS_KEY);
      const el = document.getElementById('cart-count');
      if (el) el.textContent = '0';
    }
  }

  function showToast(message) {
    const t = document.createElement('div');
    t.textContent = message;
    Object.assign(t.style, {
      position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)',
      background: '#222', color: '#fff', padding: '8px 12px', borderRadius: '8px', zIndex: 9999
    });
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 1400);
  }

  function addToCart(item) {
    if (!item || !item.id) { console.warn('addToCart received invalid item', item); return; }
    const cart = getCart();
    const found = cart.find(x => x.id === item.id);
    if (found) found.qty = (Number(found.qty) || 0) + 1;
    else cart.push({ ...item, qty: Number(item.qty) || 1 });
    saveCart(cart);
    showToast(`${item.name} adicionado ao carrinho`);
  }

  // event delegation para bullets Add buttons
  document.addEventListener('click', function (e) {
    const addBtn = e.target.closest && e.target.closest('.add-btn');
    if (!addBtn) return;
    const card = addBtn.closest && addBtn.closest('.menu-item');
    if (!card) { console.warn('Add button clicked but no .menu-item parent found'); return; }

    const id = card.dataset.id || (card.getAttribute('id') || '').trim();
    const name = card.dataset.name || card.querySelector('h3')?.textContent?.trim() || 'Produto';
    const priceRaw = card.dataset.price || '0';
    const price = parseFloat(priceRaw.toString().replace(',', '.')) || 0;
    let img = card.dataset.img || card.querySelector('img')?.getAttribute('src') || '';
    // normalize ../img -> img if you prefer files in img/ (ajuste conforme sua estrutura)
    if (img.startsWith('../')) img = img.replace(/^\.\.\//, '');
    addToCart({ id, name, price, img });
  });

  // init
  updateCartCount();

  // mobile menu toggle (se existir)
  const toggle = document.querySelector('.nav-toggle');
  const navList = document.querySelector('.nav-list');
  toggle?.addEventListener('click', () => navList?.classList.toggle('open'));
});
