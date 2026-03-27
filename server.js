require('dotenv').config();
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Multer config for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `product_${Date.now()}${ext}`);
  }
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
  limits: { fileSize: 5 * 1024 * 1024 }
});

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback_secret',
  resave: false,
  saveUninitialized: false,
}));

// Globals for views
app.use((req, res, next) => {
  res.locals.storeName = process.env.STORE_NAME || 'Mercadinho Fresh';
  res.locals.storePhone = process.env.STORE_PHONE || '';
  res.locals.storeAddress = process.env.STORE_ADDRESS || '';
  res.locals.deliveryFee = parseFloat(process.env.STORE_DELIVERY_FEE || '5.99');
  res.locals.minOrder = parseFloat(process.env.STORE_MIN_ORDER || '15.00');
  res.locals.isAdmin = req.session && req.session.isAdmin;
  next();
});

// Helper
function formatPrice(v) {
  return parseFloat(v).toFixed(2).replace('.', ',');
}
app.locals.formatPrice = formatPrice;

// ============ STORE ROUTES ============

app.get('/', (req, res) => {
  const categorias = db.prepare('SELECT * FROM categorias WHERE ativo = 1 ORDER BY ordem').all();
  const destaques = db.prepare('SELECT p.*, c.nome as categoria_nome FROM produtos p JOIN categorias c ON p.categoria_id = c.id WHERE p.destaque = 1 AND p.ativo = 1 LIMIT 12').all();
  const promocoes = db.prepare('SELECT p.*, c.nome as categoria_nome FROM produtos p JOIN categorias c ON p.categoria_id = c.id WHERE p.preco_promocional IS NOT NULL AND p.ativo = 1 LIMIT 8').all();
  res.render('index', { categorias, destaques, promocoes });
});

app.get('/categoria/:id', (req, res) => {
  const categoria = db.prepare('SELECT * FROM categorias WHERE id = ? AND ativo = 1').get(req.params.id);
  if (!categoria) return res.status(404).render('404');
  const categorias = db.prepare('SELECT * FROM categorias WHERE ativo = 1 ORDER BY ordem').all();
  const produtos = db.prepare('SELECT * FROM produtos WHERE categoria_id = ? AND ativo = 1 ORDER BY destaque DESC, nome').all(req.params.id);
  res.render('categoria', { categoria, categorias, produtos });
});

app.get('/produto/:id', (req, res) => {
  const produto = db.prepare('SELECT p.*, c.nome as categoria_nome FROM produtos p JOIN categorias c ON p.categoria_id = c.id WHERE p.id = ? AND p.ativo = 1').get(req.params.id);
  if (!produto) return res.status(404).render('404');
  const relacionados = db.prepare('SELECT * FROM produtos WHERE categoria_id = ? AND id != ? AND ativo = 1 LIMIT 4').all(produto.categoria_id, produto.id);
  res.render('produto', { produto, relacionados });
});

app.get('/busca', (req, res) => {
  const q = req.query.q || '';
  const categorias = db.prepare('SELECT * FROM categorias WHERE ativo = 1 ORDER BY ordem').all();
  const produtos = q
    ? db.prepare("SELECT p.*, c.nome as categoria_nome FROM produtos p JOIN categorias c ON p.categoria_id = c.id WHERE p.ativo = 1 AND (p.nome LIKE ? OR p.descricao LIKE ?)").all(`%${q}%`, `%${q}%`)
    : [];
  res.render('busca', { q, categorias, produtos });
});

app.get('/carrinho', (req, res) => {
  const categorias = db.prepare('SELECT * FROM categorias WHERE ativo = 1 ORDER BY ordem').all();
  res.render('carrinho', { categorias });
});

app.get('/checkout', (req, res) => {
  res.render('checkout');
});

// ============ API ROUTES ============

app.get('/api/produtos/:id', (req, res) => {
  const produto = db.prepare('SELECT * FROM produtos WHERE id = ? AND ativo = 1').get(req.params.id);
  if (!produto) return res.status(404).json({ error: 'Produto não encontrado' });
  res.json(produto);
});

app.post('/api/pedidos', (req, res) => {
  const { cliente_nome, cliente_telefone, cliente_endereco, itens, observacoes, metodo_pagamento } = req.body;

  if (!cliente_nome || !cliente_telefone || !cliente_endereco || !itens || !itens.length) {
    return res.status(400).json({ error: 'Dados incompletos' });
  }

  let subtotal = 0;
  const itensValidados = [];
  for (const item of itens) {
    const produto = db.prepare('SELECT * FROM produtos WHERE id = ? AND ativo = 1').get(item.produto_id);
    if (!produto) return res.status(400).json({ error: `Produto ${item.produto_id} não encontrado` });
    const preco = produto.preco_promocional || produto.preco;
    const sub = preco * item.quantidade;
    subtotal += sub;
    itensValidados.push({ ...item, produto, preco, subtotal: sub });
  }

  const taxaEntrega = parseFloat(process.env.STORE_DELIVERY_FEE || '5.99');
  const total = subtotal + taxaEntrega;

  const result = db.prepare(`
    INSERT INTO pedidos (cliente_nome, cliente_telefone, cliente_endereco, subtotal, taxa_entrega, total, observacoes, metodo_pagamento)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(cliente_nome, cliente_telefone, cliente_endereco, subtotal, taxaEntrega, total, observacoes || '', metodo_pagamento || 'pix');

  const pedidoId = result.lastInsertRowid;

  const insertItem = db.prepare(`
    INSERT INTO pedido_itens (pedido_id, produto_id, produto_nome, quantidade, preco_unitario, subtotal)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const item of itensValidados) {
    insertItem.run(pedidoId, item.produto_id, item.produto.nome, item.quantidade, item.preco, item.subtotal);
    // Decrementar estoque
    db.prepare('UPDATE produtos SET estoque = estoque - ? WHERE id = ?').run(item.quantidade, item.produto_id);
  }

  res.json({ success: true, pedido_id: pedidoId, total });
});

// ============ ABACATE PAY - REAL INTEGRATION ============

const ABACATE_API = process.env.ABACATE_PAY_API_URL || 'https://api.abacatepay.com/v1';
const ABACATE_KEY = process.env.ABACATE_PAY_API_KEY;

async function abacateRequest(endpoint, method = 'GET', body = null) {
  const options = {
    method,
    headers: {
      'Authorization': `Bearer ${ABACATE_KEY}`,
      'Content-Type': 'application/json',
    },
  };
  if (body) options.body = JSON.stringify(body);
  const res = await fetch(`${ABACATE_API}${endpoint}`, options);
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data.error || `Abacate Pay error: ${res.status}`);
  }
  return data.data;
}

// Create PIX payment via Abacate Pay
app.post('/api/pagamento', async (req, res) => {
  try {
    const { pedido_id } = req.body;
    const pedido = db.prepare('SELECT * FROM pedidos WHERE id = ?').get(pedido_id);
    if (!pedido) return res.status(404).json({ error: 'Pedido não encontrado' });

    // Amount in centavos (integer)
    const amountCentavos = Math.round(pedido.total * 100);

    // Create PIX QR Code via Abacate Pay API
    const pixData = await abacateRequest('/pixQrCode/create', 'POST', {
      amount: amountCentavos,
      expiresIn: 3600, // 1 hour
      description: `Pedido #${pedido_id}`.slice(0, 37),
    });

    // Save payment ID in database
    db.prepare('UPDATE pedidos SET pagamento_id = ?, pagamento_status = ? WHERE id = ?')
      .run(pixData.id, 'aguardando', pedido_id);

    res.json({
      success: true,
      pagamento_id: pixData.id,
      pix_code: pixData.brCode,
      pix_qrcode_base64: pixData.brCodeBase64,
      total: pedido.total,
      status: 'aguardando',
      dev_mode: pixData.devMode || false,
    });
  } catch (err) {
    console.error('Erro Abacate Pay:', err.message);
    res.status(500).json({ error: 'Erro ao gerar pagamento: ' + err.message });
  }
});

// Check payment status via Abacate Pay
app.get('/api/pagamento/status/:pagamento_id', async (req, res) => {
  try {
    const pixData = await abacateRequest(`/pixQrCode/check?id=${req.params.pagamento_id}`);
    const status = pixData.status; // PENDING, PAID, EXPIRED, CANCELLED, REFUNDED

    // If paid, update order in database
    if (status === 'PAID') {
      db.prepare("UPDATE pedidos SET pagamento_status = 'aprovado', status = 'confirmado' WHERE pagamento_id = ?")
        .run(req.params.pagamento_id);
    }

    res.json({ success: true, status });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Simulate payment (dev mode only) via Abacate Pay
app.post('/api/pagamento/simular', async (req, res) => {
  try {
    const { pagamento_id } = req.body;
    await abacateRequest(`/pixQrCode/simulate-payment?id=${pagamento_id}`, 'POST', {});

    // Update order status
    db.prepare("UPDATE pedidos SET pagamento_status = 'aprovado', status = 'confirmado' WHERE pagamento_id = ?")
      .run(pagamento_id);

    res.json({ success: true, status: 'PAID' });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao simular pagamento: ' + err.message });
  }
});

// Legacy confirm endpoint (redirects to simulate)
app.post('/api/pagamento/confirmar', async (req, res) => {
  try {
    const { pedido_id } = req.body;
    const pedido = db.prepare('SELECT * FROM pedidos WHERE id = ?').get(pedido_id);
    if (!pedido || !pedido.pagamento_id) return res.status(404).json({ error: 'Pedido não encontrado' });

    // Simulate via Abacate Pay dev mode
    await abacateRequest(`/pixQrCode/simulate-payment?id=${pedido.pagamento_id}`, 'POST', {});

    db.prepare("UPDATE pedidos SET pagamento_status = 'aprovado', status = 'confirmado' WHERE id = ?")
      .run(pedido_id);

    res.json({ success: true, status: 'aprovado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/pedido/:id/status', (req, res) => {
  const pedido = db.prepare('SELECT * FROM pedidos WHERE id = ?').get(req.params.id);
  if (!pedido) return res.status(404).json({ error: 'Pedido não encontrado' });
  res.json({ status: pedido.status, pagamento_status: pedido.pagamento_status });
});

// ============ ADMIN ROUTES ============

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  res.redirect('/admin/login');
}

app.get('/admin/login', (req, res) => {
  res.render('admin/login', { error: null });
});

app.post('/admin/login', (req, res) => {
  const { usuario, senha } = req.body;
  if (usuario === process.env.ADMIN_USER && senha === process.env.ADMIN_PASS) {
    req.session.isAdmin = true;
    return res.redirect('/admin');
  }
  res.render('admin/login', { error: 'Usuário ou senha inválidos' });
});

app.get('/admin/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

app.get('/admin', requireAdmin, (req, res) => {
  const totalProdutos = db.prepare('SELECT COUNT(*) as c FROM produtos WHERE ativo = 1').get().c;
  const totalPedidos = db.prepare('SELECT COUNT(*) as c FROM pedidos').get().c;
  const pedidosHoje = db.prepare("SELECT COUNT(*) as c FROM pedidos WHERE date(criado_em) = date('now')").get().c;
  const faturamento = db.prepare("SELECT COALESCE(SUM(total), 0) as t FROM pedidos WHERE pagamento_status = 'aprovado'").get().t;
  const ultimosPedidos = db.prepare('SELECT * FROM pedidos ORDER BY criado_em DESC LIMIT 10').all();
  res.render('admin/dashboard', { totalProdutos, totalPedidos, pedidosHoje, faturamento, ultimosPedidos });
});

app.get('/admin/produtos', requireAdmin, (req, res) => {
  const produtos = db.prepare('SELECT p.*, c.nome as categoria_nome FROM produtos p JOIN categorias c ON p.categoria_id = c.id ORDER BY p.id DESC').all();
  const categorias = db.prepare('SELECT * FROM categorias ORDER BY ordem').all();
  res.render('admin/produtos', { produtos, categorias });
});

app.get('/admin/produtos/novo', requireAdmin, (req, res) => {
  const categorias = db.prepare('SELECT * FROM categorias WHERE ativo = 1 ORDER BY ordem').all();
  res.render('admin/produto-form', { produto: null, categorias });
});

app.post('/admin/produtos/novo', requireAdmin, upload.single('imagem'), (req, res) => {
  const { nome, descricao, preco, preco_promocional, categoria_id, estoque, unidade, destaque } = req.body;
  const imagem = req.file ? `/uploads/${req.file.filename}` : null;
  db.prepare(`
    INSERT INTO produtos (nome, descricao, preco, preco_promocional, categoria_id, imagem, estoque, unidade, destaque)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(nome, descricao, parseFloat(preco), preco_promocional ? parseFloat(preco_promocional) : null, parseInt(categoria_id), imagem, parseInt(estoque || 0), unidade || 'un', destaque ? 1 : 0);
  res.redirect('/admin/produtos');
});

app.get('/admin/produtos/:id/editar', requireAdmin, (req, res) => {
  const produto = db.prepare('SELECT * FROM produtos WHERE id = ?').get(req.params.id);
  if (!produto) return res.redirect('/admin/produtos');
  const categorias = db.prepare('SELECT * FROM categorias WHERE ativo = 1 ORDER BY ordem').all();
  res.render('admin/produto-form', { produto, categorias });
});

app.post('/admin/produtos/:id/editar', requireAdmin, upload.single('imagem'), (req, res) => {
  const { nome, descricao, preco, preco_promocional, categoria_id, estoque, unidade, destaque } = req.body;
  const produto = db.prepare('SELECT * FROM produtos WHERE id = ?').get(req.params.id);
  const imagem = req.file ? `/uploads/${req.file.filename}` : produto.imagem;
  db.prepare(`
    UPDATE produtos SET nome=?, descricao=?, preco=?, preco_promocional=?, categoria_id=?, imagem=?, estoque=?, unidade=?, destaque=?
    WHERE id=?
  `).run(nome, descricao, parseFloat(preco), preco_promocional ? parseFloat(preco_promocional) : null, parseInt(categoria_id), imagem, parseInt(estoque || 0), unidade || 'un', destaque ? 1 : 0, req.params.id);
  res.redirect('/admin/produtos');
});

app.post('/admin/produtos/:id/excluir', requireAdmin, (req, res) => {
  db.prepare('UPDATE produtos SET ativo = 0 WHERE id = ?').run(req.params.id);
  res.redirect('/admin/produtos');
});

app.post('/admin/produtos/:id/toggle', requireAdmin, (req, res) => {
  const produto = db.prepare('SELECT ativo FROM produtos WHERE id = ?').get(req.params.id);
  db.prepare('UPDATE produtos SET ativo = ? WHERE id = ?').run(produto.ativo ? 0 : 1, req.params.id);
  res.json({ success: true });
});

app.get('/admin/categorias', requireAdmin, (req, res) => {
  const categorias = db.prepare('SELECT c.*, (SELECT COUNT(*) FROM produtos WHERE categoria_id = c.id) as total_produtos FROM categorias c ORDER BY c.ordem').all();
  res.render('admin/categorias', { categorias });
});

app.post('/admin/categorias', requireAdmin, (req, res) => {
  const { nome, icone, ordem } = req.body;
  db.prepare('INSERT INTO categorias (nome, icone, ordem) VALUES (?, ?, ?)').run(nome, icone || '📦', parseInt(ordem || 0));
  res.redirect('/admin/categorias');
});

app.post('/admin/categorias/:id/editar', requireAdmin, (req, res) => {
  const { nome, icone, ordem, ativo } = req.body;
  db.prepare('UPDATE categorias SET nome=?, icone=?, ordem=?, ativo=? WHERE id=?')
    .run(nome, icone, parseInt(ordem || 0), ativo ? 1 : 0, req.params.id);
  res.redirect('/admin/categorias');
});

app.post('/admin/categorias/:id/excluir', requireAdmin, (req, res) => {
  db.prepare('UPDATE categorias SET ativo = 0 WHERE id = ?').run(req.params.id);
  res.redirect('/admin/categorias');
});

app.get('/admin/pedidos', requireAdmin, (req, res) => {
  const pedidos = db.prepare('SELECT * FROM pedidos ORDER BY criado_em DESC').all();
  res.render('admin/pedidos', { pedidos });
});

app.get('/admin/pedidos/:id', requireAdmin, (req, res) => {
  const pedido = db.prepare('SELECT * FROM pedidos WHERE id = ?').get(req.params.id);
  if (!pedido) return res.redirect('/admin/pedidos');
  const itens = db.prepare('SELECT * FROM pedido_itens WHERE pedido_id = ?').all(req.params.id);
  res.render('admin/pedido-detalhe', { pedido, itens });
});

app.post('/admin/pedidos/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE pedidos SET status = ? WHERE id = ?').run(status, req.params.id);
  res.redirect(`/admin/pedidos/${req.params.id}`);
});

app.get('/admin/configuracoes', requireAdmin, (req, res) => {
  res.render('admin/configuracoes');
});

// 404
app.use((req, res) => {
  res.status(404).render('404');
});

app.listen(PORT, () => {
  console.log(`🛒 Mercadinho rodando em http://localhost:${PORT}`);
  console.log(`👤 Admin: http://localhost:${PORT}/admin`);
});
