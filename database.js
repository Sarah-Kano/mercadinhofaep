const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'mercadinho.db'));

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Criar tabelas
db.exec(`
  CREATE TABLE IF NOT EXISTS categorias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    icone TEXT DEFAULT '📦',
    ordem INTEGER DEFAULT 0,
    ativo INTEGER DEFAULT 1,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS produtos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    descricao TEXT,
    preco REAL NOT NULL,
    preco_promocional REAL,
    categoria_id INTEGER NOT NULL,
    imagem TEXT,
    estoque INTEGER DEFAULT 0,
    unidade TEXT DEFAULT 'un',
    destaque INTEGER DEFAULT 0,
    ativo INTEGER DEFAULT 1,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
  );

  CREATE TABLE IF NOT EXISTS pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_nome TEXT NOT NULL,
    cliente_telefone TEXT NOT NULL,
    cliente_endereco TEXT NOT NULL,
    subtotal REAL NOT NULL,
    taxa_entrega REAL NOT NULL,
    total REAL NOT NULL,
    status TEXT DEFAULT 'pendente',
    pagamento_id TEXT,
    pagamento_status TEXT DEFAULT 'pendente',
    metodo_pagamento TEXT DEFAULT 'pix',
    observacoes TEXT,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS pedido_itens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    produto_id INTEGER NOT NULL,
    produto_nome TEXT NOT NULL,
    quantidade INTEGER NOT NULL,
    preco_unitario REAL NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
    FOREIGN KEY (produto_id) REFERENCES produtos(id)
  );

  CREATE TABLE IF NOT EXISTS configuracoes (
    chave TEXT PRIMARY KEY,
    valor TEXT NOT NULL
  );
`);

// Seed de categorias se vazio
const count = db.prepare('SELECT COUNT(*) as c FROM categorias').get();
if (count.c === 0) {
  const insertCat = db.prepare('INSERT INTO categorias (nome, icone, ordem) VALUES (?, ?, ?)');
  const categorias = [
    ['Frutas e Verduras', '🍎', 1],
    ['Carnes e Aves', '🥩', 2],
    ['Laticínios', '🧀', 3],
    ['Padaria', '🍞', 4],
    ['Bebidas', '🥤', 5],
    ['Limpeza', '🧹', 6],
    ['Higiene', '🧴', 7],
    ['Congelados', '🧊', 8],
    ['Mercearia', '🛒', 9],
    ['Doces e Snacks', '🍫', 10],
  ];
  const insertMany = db.transaction((cats) => {
    for (const c of cats) insertCat.run(...c);
  });
  insertMany(categorias);

  // Seed de produtos
  const insertProd = db.prepare(`
    INSERT INTO produtos (nome, descricao, preco, preco_promocional, categoria_id, estoque, unidade, destaque)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const produtos = [
    ['Banana Prata', 'Banana prata madura, cacho com ~6 unidades', 4.99, 3.99, 1, 50, 'kg', 1],
    ['Maçã Fuji', 'Maçã fuji nacional, crocante e doce', 8.99, null, 1, 40, 'kg', 1],
    ['Tomate Italiano', 'Tomate italiano orgânico', 7.49, 5.99, 1, 30, 'kg', 0],
    ['Alface Crespa', 'Alface crespa fresca do dia', 2.99, null, 1, 25, 'un', 0],
    ['Laranja Pêra', 'Laranja pêra para suco, doce', 5.99, null, 1, 60, 'kg', 1],
    ['Picanha Bovina', 'Picanha bovina premium, peça inteira', 69.90, 59.90, 2, 15, 'kg', 1],
    ['Peito de Frango', 'Peito de frango sem osso e sem pele', 18.90, 15.90, 2, 30, 'kg', 1],
    ['Linguiça Toscana', 'Linguiça toscana artesanal', 22.90, null, 2, 20, 'kg', 0],
    ['Carne Moída', 'Carne moída de primeira', 29.90, 24.90, 2, 25, 'kg', 0],
    ['Leite Integral', 'Leite integral UHT 1L', 5.49, 4.79, 3, 100, 'un', 1],
    ['Queijo Mussarela', 'Queijo mussarela fatiado', 39.90, null, 3, 20, 'kg', 0],
    ['Iogurte Natural', 'Iogurte natural integral 170g', 3.99, null, 3, 40, 'un', 0],
    ['Manteiga com Sal', 'Manteiga com sal 200g', 8.90, 7.50, 3, 30, 'un', 1],
    ['Pão Francês', 'Pão francês fresquinho', 14.90, null, 4, 100, 'kg', 1],
    ['Pão de Forma', 'Pão de forma integral 450g', 7.99, null, 4, 25, 'un', 0],
    ['Bolo de Chocolate', 'Bolo de chocolate caseiro 500g', 18.90, null, 4, 10, 'un', 0],
    ['Coca-Cola 2L', 'Coca-Cola original 2 litros', 9.99, 7.99, 5, 60, 'un', 1],
    ['Água Mineral 500ml', 'Água mineral sem gás', 2.49, null, 5, 100, 'un', 0],
    ['Suco Natural Laranja 1L', 'Suco de laranja 100% natural', 12.90, 10.90, 5, 20, 'un', 1],
    ['Cerveja Pilsen 350ml', 'Cerveja pilsen lata gelada', 3.99, 2.99, 5, 80, 'un', 0],
    ['Detergente Neutro', 'Detergente neutro 500ml', 2.49, null, 6, 50, 'un', 0],
    ['Sabão em Pó 1kg', 'Sabão em pó multiação', 12.90, 9.90, 6, 30, 'un', 1],
    ['Papel Higiênico 12un', 'Papel higiênico folha dupla', 15.90, null, 7, 40, 'un', 1],
    ['Sabonete', 'Sabonete em barra 90g', 2.49, null, 7, 60, 'un', 0],
    ['Pizza Congelada', 'Pizza de mussarela congelada', 16.90, 13.90, 8, 15, 'un', 1],
    ['Hambúrguer Congelado', 'Hambúrguer bovino 56g 12un', 19.90, null, 8, 20, 'un', 0],
    ['Arroz 5kg', 'Arroz branco tipo 1', 24.90, 21.90, 9, 40, 'un', 1],
    ['Feijão Carioca 1kg', 'Feijão carioca tipo 1', 8.99, 7.49, 9, 50, 'un', 1],
    ['Açúcar 1kg', 'Açúcar cristal', 4.99, null, 9, 60, 'un', 0],
    ['Óleo de Soja 900ml', 'Óleo de soja refinado', 7.49, 5.99, 9, 45, 'un', 0],
    ['Chocolate ao Leite', 'Barra de chocolate ao leite 90g', 6.99, null, 10, 30, 'un', 1],
    ['Biscoito Recheado', 'Biscoito recheado chocolate 130g', 3.49, 2.79, 10, 50, 'un', 0],
  ];
  const insertManyProds = db.transaction((prods) => {
    for (const p of prods) insertProd.run(...p);
  });
  insertManyProds(produtos);
}

module.exports = db;
