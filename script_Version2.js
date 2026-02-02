/* script.js
   Como personalizar:
   - Substitua os itens do array `menuItems` com seu cardápio real (nome, descrição, preço e opcional imagem).
   - Para ativar envio direto por WhatsApp, defina storePhone com o número do estabelecimento no formato internacional sem + (ex: "5511999999999").
   - As cores estão em styles.css nas variáveis :root.
*/

/* ======= CONFIGURAÇÕES ======= */
const deliveryFeeValue = 2.00; // taxa fixa em reais
const storePhone = ""; // ex: "5511999999999" (se informado, botão abrirá WhatsApp)

/* ======= CARDÁPIO (substitua com seu cardápio) =======
  Exemplo:
  { id: "t1", name: "Torta de Frango com Catupiry", desc: "Saborosa...", price: 18.5, img: "" }
*/
const menuItems = [
  { id: "t1", name: "Torta de Frango", desc: "Frango desfiado, tempero caseiro", price: 18.50, img: "" },
  { id: "t2", name: "Torta de Palmito", desc: "Palmito, creme especial", price: 19.00, img: "" },
  { id: "t3", name: "Torta de Calabresa", desc: "Calabresa, cebola caramelizada", price: 17.50, img: "" }
];

///// Não precisa mudar abaixo /////
const $ = sel => document.querySelector(sel);
const menuGrid = $('#menu-grid');
const cartList = $('#cart-list');
const subtotalEl = $('#subtotal');
const deliveryFeeEl = $('#delivery-fee');
const totalEl = $('#total');
const fulfillmentSelect = $('#fulfillment');
const addressField = $('#address');
const address2Field = $('#address-2');
const nameField = $('#customer-name');
const phoneField = $('#customer-phone');
const paymentSelect = $('#payment-method');
const copyWAButton = $('#copy-whatsapp');
const mailtoButton = $('#mailto-button');
const confirmButton = $('#confirm-button');

let cart = {}; // id -> qty

function formatMoney(v){
  return 'R$ ' + v.toFixed(2).replace('.', ',');
}

function renderMenu(){
  menuGrid.innerHTML = '';
  menuItems.forEach(item => {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
      <div class="item-image">${item.img ? `<img src="${item.img}" alt="${item.name}" />` : 'Imagem'}</div>
      <h4 class="item-title">${item.name}</h4>
      <p class="item-desc">${item.desc || ''}</p>
      <div class="item-row">
        <span class="price">${formatMoney(item.price)}</span>
        <div class="qty-control" data-id="${item.id}">
          <button class="dec">−</button>
          <div class="qty-num">0</div>
          <button class="inc">+</button>
        </div>
      </div>
    `;
    menuGrid.appendChild(card);

    const dec = card.querySelector('.dec');
    const inc = card.querySelector('.inc');
    const qtyNum = card.querySelector('.qty-num');
    inc.addEventListener('click', () => {
      changeQty(item.id, 1);
      qtyNum.textContent = cart[item.id] || 0;
    });
    dec.addEventListener('click', () => {
      changeQty(item.id, -1);
      qtyNum.textContent = cart[item.id] || 0;
    });
  });
}

function changeQty(id, delta){
  const prev = cart[id] || 0;
  const next = Math.max(0, prev + delta);
  if(next === 0) delete cart[id]; else cart[id] = next;
  renderCart();
}

function cartItems(){
  return Object.keys(cart).map(id => {
    const item = menuItems.find(m => m.id === id);
    return { ...item, qty: cart[id], lineTotal: item.price * cart[id] };
  });
}

function renderCart(){
  const items = cartItems();
  cartList.innerHTML = '';
  if(items.length === 0){
    cartList.innerHTML = '<p class="empty">Nenhum item no pedido</p>';
  } else {
    items.forEach(it => {
      const el = document.createElement('div');
      el.className = 'cart-item';
      el.innerHTML = `<div>
          <div class="name">${it.name} <small>× ${it.qty}</small></div>
          <div class="muted">${it.qty} x ${formatMoney(it.price)}</div>
        </div>
        <div class="line-price">${formatMoney(it.lineTotal)}</div>`;
      cartList.appendChild(el);
    });
  }

  const sub = items.reduce((s, i) => s + i.lineTotal, 0);
  const isDelivery = fulfillmentSelect.value === 'delivery';
  const delivery = (isDelivery && items.length > 0) ? deliveryFeeValue : 0;
  subtotalEl.textContent = formatMoney(sub);
  deliveryFeeEl.textContent = formatMoney(delivery);
  deliveryFeeEl.parentElement.style.display = isDelivery ? 'flex' : 'none';
  totalEl.textContent = formatMoney(sub + delivery);
}

function buildMessage(){
  const items = cartItems();
  if(items.length === 0) return null;
  const isDelivery = fulfillmentSelect.value === 'delivery';
  const lines = [];
  lines.push(`Pedido - Céu de Forno`);
  lines.push(`Localidade: Valparaíso-SP`);
  lines.push('');
  lines.push('Itens:');
  items.forEach(i => lines.push(`- ${i.name} x ${i.qty} = ${formatMoney(i.lineTotal)}`));
  const sub = items.reduce((s,i)=>s+i.lineTotal,0);
  lines.push('');
  lines.push(`Subtotal: ${formatMoney(sub)}`);
  if(isDelivery) lines.push(`Taxa de entrega: ${formatMoney(deliveryFeeValue)}`);
  const total = sub + (isDelivery ? deliveryFeeValue : 0);
  lines.push(`Total: ${formatMoney(total)}`);
  lines.push('');
  lines.push('Dados do cliente:');
  lines.push(`Nome: ${nameField.value || ''}`);
  lines.push(`Telefone: ${phoneField.value || ''}`);
  if(isDelivery){
    lines.push(`Endereço: ${addressField.value || ''}`);
    if(address2Field.value) lines.push(`Complemento: ${address2Field.value}`);
  } else {
    lines.push('Retirada na loja');
  }
  lines.push(`Forma pagamento: ${paymentSelect.value}`);
  return lines.join('\n');
}

copyWAButton.addEventListener('click', () => {
  const msg = buildMessage();
  if(!msg){ alert('Adicione itens ao pedido antes de copiar.'); return; }
  navigator.clipboard.writeText(msg).then(() => {
    alert('Mensagem copiada. Cole no WhatsApp para enviar.');
  }).catch(()=> alert('Não foi possível copiar. Copie manualmente o pedido.'));
});

mailtoButton.addEventListener('click', () => {
  const msg = buildMessage();
  if(!msg){ alert('Adicione itens ao pedido antes de enviar.'); return; }
  const subject = encodeURIComponent('Pedido - Céu de Forno');
  const body = encodeURIComponent(msg);
  window.location.href = `mailto:?subject=${subject}&body=${body}`;
});

confirmButton.addEventListener('click', () => {
  const msg = buildMessage();
  if(!msg){ alert('Adicione itens ao pedido antes de confirmar.'); return; }
  if(!nameField.value.trim()){ alert('Por favor, informe seu nome.'); nameField.focus(); return; }
  if(fulfillmentSelect.value === 'delivery' && !addressField.value.trim()){
    alert('Por favor, informe o endereço para entrega.');
    addressField.focus(); return;
  }

  // Se storePhone estiver configurado, abrir WhatsApp direto
  if(storePhone && storePhone.trim().length > 7){
    const text = encodeURIComponent(msg);
    window.open(`https://wa.me/${storePhone}?text=${text}`, '_blank');
    return;
  }

  // Senão, abrir mailto como fallback
  const doMail = confirm('Número do WhatsApp do estabelecimento não está configurado. Deseja enviar por e-mail? (ou copie a mensagem)');
  if(doMail){
    const subject = encodeURIComponent('Pedido - Céu de Forno');
    const body = encodeURIComponent(msg);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  } else {
    navigator.clipboard.writeText(msg).then(()=> alert('Mensagem copiada. Cole no WhatsApp ou envie manualmente.'));
  }
});

fulfillmentSelect.addEventListener('change', renderCart);

/* initial render */
renderMenu();
renderCart();