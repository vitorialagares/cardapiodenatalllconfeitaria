// cart.js - versão limpa, tenta ../img/ primeiro para localizar imagens
(function(){
  // Número da loja (formato internacional BR sem +): 55 11 98165-4497 -> 5511981654497
  const WA_PHONE = '5511981654497';

  const LS_KEY = 'll_cart';

  // Elements
  const cartContainer = document.getElementById('cart-items');
  const subtotalEl = document.getElementById('subtotal');
  const feeEl = document.getElementById('fee');
  const totalEl = document.getElementById('cart-total');
  const clearBtn = document.getElementById('clear-cart');
  const finalizeBtn = document.getElementById('finalize-btn');

  // Helpers storage
  function getCart(){
    try {
      const raw = localStorage.getItem(LS_KEY);
      if(!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch(e){
      localStorage.removeItem(LS_KEY);
      return [];
    }
  }
  function saveCart(c){
    try {
      const arr = Array.isArray(c) ? c : [];
      localStorage.setItem(LS_KEY, JSON.stringify(arr));
    } catch(e){
      // fail silently
    }
    renderCart();
    updateHeaderCount();
  }

  function updateHeaderCount(){
    const headerCount = document.getElementById('cart-count');
    if(!headerCount) return;
    const totalQty = getCart().reduce((s,i)=>s + (Number(i.qty) || 0), 0);
    headerCount.textContent = totalQty;
  }

  function formatBRL(v){ return 'R$' + Number(v || 0).toFixed(2).replace('.', ','); }

  // Build attempts: priority -> ../img/filename then fallbacks
  function buildImageAttempts(origPath){
    const p = origPath ? String(origPath).trim() : '';
    // extract filename portion (last segment)
    const filename = p ? p.split('/').filter(Boolean).pop() : '';
    const attempts = [];

    // If origPath already equals a ../img/... keep it first
    if(p && p.match(/^\.\.\/img\//)) attempts.push(p);

    // Priority: ../img/filename
    if(filename) attempts.push('../img/' + filename);

    // then try provided path as-is (if not duplicate)
    if(p && attempts.indexOf(p) === -1) attempts.push(p);

    // then ../../img/filename (one more level up)
    if(filename) attempts.push('../../img/' + filename);

    // root-based and site img folder
    if(filename) attempts.push('/img/' + filename);
    if(filename) attempts.push('img/' + filename);

    // remove duplicates & falsy
    return attempts.filter((v,i,a) => v && a.indexOf(v) === i);
  }

  // Render cart with image attempts
  function renderCart(){
    const cart = getCart();
    cartContainer.innerHTML = '';

    if(!cart || cart.length === 0){
      cartContainer.innerHTML = '<p class="centered">Seu carrinho está vazio.</p>';
      subtotalEl.textContent = 'R$0,00';
      feeEl.textContent = 'R$0,00';
      totalEl.textContent = 'R$0,00';
      return;
    }

    let subtotal = 0;

    for(let idx = 0; idx < cart.length; idx++){
      const item = cart[idx];
      const priceNum = Number(item.price || 0);
      const qtyNum = Number(item.qty || 0);
      subtotal += priceNum * qtyNum;

      const row = document.createElement('div');
      row.className = 'cart-row';

      // placeholder final (prioriza pasta ../img)
      const placeholder = '../img/placeholder.jpg';

      // image element
      const imgEl = document.createElement('img');
      imgEl.alt = item.name || '';
      imgEl.style.width = '92px';
      imgEl.style.height = '92px';
      imgEl.style.objectFit = 'cover';

      const attempts = buildImageAttempts(item.img || '');
      if(attempts.length === 0){
        // fallback to a reasonable filename if item.img was empty
        const fallbackName = (item.id && String(item.id).split('-').pop()) || 'brigadeiro.jpg';
        attempts.push('../img/' + fallbackName);
        attempts.push('img/' + fallbackName);
      }

      // set first attempt
      let attemptIndex = 0;
      imgEl.src = attempts[attemptIndex];

      imgEl.onerror = function(){
        attemptIndex++;
        if(attemptIndex < attempts.length){
          imgEl.src = attempts[attemptIndex];
        } else {
          imgEl.onerror = null;
          imgEl.src = placeholder;
        }
      };

      // info and controls
      const infoDiv = document.createElement('div');
      infoDiv.style.flex = '1';
      infoDiv.innerHTML = `
        <h4 style="margin:0 0 6px 0">${item.name}</h4>
        <p style="margin:0">${formatBRL(priceNum)}</p>
      `;

      const qtyDiv = document.createElement('div');
      qtyDiv.className = 'qty-controls';
      qtyDiv.innerHTML = `<button class="dec">-</button><span class="qty">${qtyNum}</span><button class="inc">+</button><button class="remove">Remover</button>`;

      const rightDiv = document.createElement('div');
      rightDiv.style.minWidth = '100px';
      rightDiv.style.textAlign = 'right';
      rightDiv.innerHTML = `<p style="margin:0">Subtotal</p><p style="margin:6px 0 0 0;font-weight:700">${formatBRL(priceNum * qtyNum)}</p>`;

      row.appendChild(imgEl);
      infoDiv.appendChild(qtyDiv);
      row.appendChild(infoDiv);
      row.appendChild(rightDiv);

      // events (capture current index)
      (function(localIdx){
        qtyDiv.querySelector('.inc').addEventListener('click', function(){
          const cartNow = getCart();
          if(cartNow[localIdx]) { cartNow[localIdx].qty = Number(cartNow[localIdx].qty || 0) + 1; saveCart(cartNow); }
        });
        qtyDiv.querySelector('.dec').addEventListener('click', function(){
          const cartNow = getCart();
          if(!cartNow[localIdx]) return;
          if(Number(cartNow[localIdx].qty) > 1) cartNow[localIdx].qty = Number(cartNow[localIdx].qty) - 1;
          else cartNow.splice(localIdx,1);
          saveCart(cartNow);
        });
        qtyDiv.querySelector('.remove').addEventListener('click', function(){
          const cartNow = getCart();
          if(cartNow[localIdx]) cartNow.splice(localIdx,1);
          saveCart(cartNow);
        });
      })(idx);

      cartContainer.appendChild(row);
    }

    const fee = 0.00;
    subtotalEl.textContent = formatBRL(subtotal);
    feeEl.textContent = formatBRL(fee);
    totalEl.textContent = formatBRL(subtotal + fee);
  }

  // limpar carrinho
  clearBtn?.addEventListener('click', ()=>{
    if(!confirm('Limpar todo o carrinho?')) return;
    localStorage.removeItem(LS_KEY);
    renderCart();
    updateHeaderCount();
  });

  // finalizar pedido -> monta mensagem corretamente e usa encodeURIComponent
  finalizeBtn?.addEventListener('click', ()=>{
    const cart = getCart();
    if(!cart || cart.length === 0){ alert('Seu carrinho está vazio'); return; }

    const lines = cart.map(item => {
      const qty = Number(item.qty) || 0;
      const price = Number(item.price) || 0;
      const priceStr = price.toFixed(2).replace('.', ',');
      return `${qty}x ${item.name} - R$${priceStr}`;
    });

    const totalValue = cart.reduce((s,i) => s + (Number(i.price || 0) * Number(i.qty || 0)), 0);
    const totalStr = totalValue.toFixed(2).replace('.', ',');

    const address = 'Rua Itauba, 310 - Jardim Petroni';
    const messagePlain = `Olá! Gostaria de fazer um pedido:\n${lines.join('\n')}\nTotal: R$${totalStr}`;
    const encoded = encodeURIComponent(messagePlain);
    const waUrl = `https://wa.me/${WA_PHONE}?text=${encoded}`;
    window.open(waUrl, '_blank');
  });

  // inicialização
  renderCart();
  updateHeaderCount();

})();
