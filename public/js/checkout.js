// ============================================
// CHECKOUT SYSTEM - Abacate Pay Integration
// ============================================

let currentPedidoId = null;
let currentPagamentoId = null;
let pollingInterval = null;

document.addEventListener('DOMContentLoaded', () => {
  renderCheckoutItems();
});

function renderCheckoutItems() {
  const items = Cart.getItems();
  const container = document.getElementById('checkoutItems');
  if (!container) return;

  if (items.length === 0) {
    window.location.href = '/carrinho';
    return;
  }

  container.innerHTML = items.map(item => `
    <div style="display:flex;gap:10px;padding:10px 0;border-bottom:1px solid var(--border);align-items:center;">
      <div style="width:50px;height:50px;border-radius:8px;overflow:hidden;background:var(--bg);flex-shrink:0;">
        ${item.imagem ? `<img src="${item.imagem}" style="width:100%;height:100%;object-fit:cover;">` : '<div style="display:flex;align-items:center;justify-content:center;height:100%;">📷</div>'}
      </div>
      <div style="flex:1;min-width:0;">
        <div style="font-weight:600;font-size:0.85rem;">${item.nome}</div>
        <div style="font-size:0.8rem;color:var(--text-light);">${item.qty}x R$ ${fmtPrice(item.preco)}</div>
      </div>
      <div style="font-weight:700;font-size:0.9rem;">R$ ${fmtPrice(item.preco * item.qty)}</div>
    </div>
  `).join('');

  const subtotal = Cart.getTotal();
  const total = subtotal + 5.99;

  const checkSubtotal = document.getElementById('checkSubtotal');
  const checkDelivery = document.getElementById('checkDelivery');
  const checkTotal = document.getElementById('checkTotal');

  if (checkSubtotal) checkSubtotal.textContent = `R$ ${fmtPrice(subtotal)}`;
  if (checkDelivery) checkDelivery.textContent = `R$ 5,99`;
  if (checkTotal) checkTotal.textContent = `R$ ${fmtPrice(total)}`;
}

async function submitOrder(e) {
  e.preventDefault();

  const btn = document.getElementById('btnSubmitOrder');
  btn.disabled = true;
  btn.textContent = 'Processando...';

  const items = Cart.getItems();
  const payload = {
    cliente_nome: document.getElementById('clienteNome').value.trim(),
    cliente_telefone: document.getElementById('clienteTelefone').value.trim(),
    cliente_endereco: document.getElementById('clienteEndereco').value.trim(),
    observacoes: document.getElementById('observacoes').value.trim(),
    metodo_pagamento: document.querySelector('input[name="metodo"]:checked')?.value || 'pix',
    itens: items.map(i => ({ produto_id: i.id, quantidade: i.qty }))
  };

  try {
    // 1. Create order
    const res = await fetch('/api/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Erro ao criar pedido');
    }

    currentPedidoId = data.pedido_id;

    // 2. Create PIX payment via Abacate Pay
    const payRes = await fetch('/api/pagamento', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pedido_id: data.pedido_id })
    });
    const payData = await payRes.json();

    if (!payRes.ok || !payData.success) {
      throw new Error(payData.error || 'Erro ao gerar pagamento PIX');
    }

    currentPagamentoId = payData.pagamento_id;

    // 3. Show payment step with real PIX data
    document.getElementById('stepInfo').style.display = 'none';
    document.getElementById('stepPayment').style.display = 'block';

    // QR Code - use base64 from Abacate Pay API
    const qrImg = document.getElementById('pixQrCode');
    if (payData.pix_qrcode_base64) {
      qrImg.src = payData.pix_qrcode_base64;
    }

    document.getElementById('pixCode').textContent = payData.pix_code;
    document.getElementById('paymentTotal').textContent = `R$ ${fmtPrice(payData.total)}`;
    document.getElementById('paymentPedidoId').textContent = data.pedido_id;

    // Show dev mode badge if applicable
    if (payData.dev_mode) {
      const devBadge = document.getElementById('devModeBadge');
      if (devBadge) devBadge.style.display = 'inline-block';
    }

    // 4. Start polling for payment confirmation (every 5 seconds)
    startPaymentPolling();

  } catch (err) {
    showToast(err.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Confirmar Pedido';
  }
}

function startPaymentPolling() {
  if (pollingInterval) clearInterval(pollingInterval);

  pollingInterval = setInterval(async () => {
    if (!currentPagamentoId) return;

    try {
      const res = await fetch(`/api/pagamento/status/${currentPagamentoId}`);
      const data = await res.json();

      if (data.status === 'PAID') {
        clearInterval(pollingInterval);
        onPaymentConfirmed();
      } else if (data.status === 'EXPIRED' || data.status === 'CANCELLED') {
        clearInterval(pollingInterval);
        showToast('Pagamento expirado ou cancelado', 'error');
      }
    } catch (err) {
      // silently retry
    }
  }, 5000);
}

function onPaymentConfirmed() {
  Cart.clear();
  document.getElementById('stepPayment').style.display = 'none';
  document.getElementById('stepConfirmation').style.display = 'block';
  document.getElementById('confirmPedidoId').textContent = currentPedidoId;
  showToast('Pagamento confirmado!', 'success');
}

function copyPixCode() {
  const code = document.getElementById('pixCode').textContent;
  navigator.clipboard.writeText(code).then(() => {
    showToast('Código PIX copiado!');
  }).catch(() => {
    const ta = document.createElement('textarea');
    ta.value = code;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast('Código PIX copiado!');
  });
}

// Simulate payment (dev mode only - calls Abacate Pay simulate endpoint)
async function simulatePayment() {
  if (!currentPagamentoId) return;

  const btn = event.target;
  btn.disabled = true;
  btn.textContent = 'Simulando...';

  try {
    const res = await fetch('/api/pagamento/simular', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pagamento_id: currentPagamentoId })
    });
    const data = await res.json();

    if (data.success || data.status === 'PAID') {
      clearInterval(pollingInterval);
      onPaymentConfirmed();
    } else {
      throw new Error(data.error || 'Erro ao simular');
    }
  } catch (err) {
    showToast(err.message, 'error');
    btn.disabled = false;
    btn.textContent = '✅ Simular Pagamento Aprovado';
  }
}
