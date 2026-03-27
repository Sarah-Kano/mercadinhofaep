# Mercadinho Fresh - Documentação Completa

## Índice

1. [Visão Geral](#visão-geral)
2. [Stack Tecnológico](#stack-tecnológico)
3. [Estrutura de Diretórios](#estrutura-de-diretórios)
4. [Instalação e Execução](#instalação-e-execução)
5. [Variáveis de Ambiente](#variáveis-de-ambiente)
6. [Banco de Dados](#banco-de-dados)
7. [Backend - Rotas e APIs](#backend---rotas-e-apis)
8. [Frontend - Páginas e Componentes](#frontend---páginas-e-componentes)
9. [Sistema de Carrinho](#sistema-de-carrinho)
10. [Fluxo de Checkout e Pagamento](#fluxo-de-checkout-e-pagamento)
11. [Integração Abacate Pay (PIX)](#integração-abacate-pay-pix)
12. [Painel Administrativo](#painel-administrativo)
13. [Upload de Imagens](#upload-de-imagens)
14. [Design e Estilização](#design-e-estilização)
15. [Middlewares e Helpers](#middlewares-e-helpers)
16. [Dados Iniciais (Seed)](#dados-iniciais-seed)

---

## Visão Geral

O **Mercadinho Fresh** é uma plataforma e-commerce completa para mercado/mercearia, inspirada no estilo do iFood. Possui vitrine de produtos com categorias, sistema de carrinho, checkout com pagamento PIX real via Abacate Pay, e painel administrativo completo para gerenciar produtos, categorias e pedidos.

**Principais funcionalidades:**

- Vitrine responsiva com categorias, busca e produtos em destaque
- Carrinho de compras persistente (localStorage)
- Checkout com pagamento PIX integrado ao Abacate Pay
- Painel administrativo com dashboard, CRUD de produtos/categorias e gestão de pedidos
- Banco de dados local SQLite
- Upload de imagens de produtos
- Design mobile-first profissional

---

## Stack Tecnológico

| Camada | Tecnologia | Versão |
|--------|-----------|--------|
| Runtime | Node.js | - |
| Framework | Express.js | 5.2.1 |
| Template Engine | EJS | 5.0.1 |
| Banco de Dados | SQLite (better-sqlite3) | 12.8.0 |
| Sessões | express-session | 1.19.0 |
| Upload de arquivos | multer | 2.1.1 |
| Variáveis de ambiente | dotenv | 17.3.1 |
| Pagamento | Abacate Pay API | v1 |
| Frontend | HTML, CSS, JavaScript vanilla | - |

---

## Estrutura de Diretórios

```
Mercadinho/
├── server.js                    # Servidor Express principal
├── database.js                  # Setup do SQLite e seed de dados
├── package.json                 # Dependências e scripts
├── .env                         # Configurações e chaves de API
├── .gitignore                   # Arquivos ignorados pelo Git
├── mercadinho.db                # Banco SQLite (criado automaticamente)
├── uploads/                     # Imagens de produtos (upload do admin)
│
├── public/                      # Arquivos estáticos
│   ├── css/
│   │   ├── style.css            # Estilos da loja (vitrine)
│   │   └── admin.css            # Estilos do painel admin
│   └── js/
│       ├── app.js               # Interações gerais da UI
│       ├── cart.js              # Gerenciamento do carrinho (localStorage)
│       └── checkout.js          # Fluxo de checkout e pagamento
│
└── views/                       # Templates EJS
    ├── index.ejs                # Página inicial
    ├── categoria.ejs            # Página de categoria
    ├── produto.ejs              # Detalhe do produto
    ├── carrinho.ejs             # Carrinho de compras
    ├── checkout.ejs             # Página de checkout
    ├── busca.ejs                # Resultados de busca
    ├── 404.ejs                  # Página de erro 404
    ├── partials/
    │   ├── header.ejs           # Header com nav, busca e carrinho
    │   ├── footer.ejs           # Footer com info da loja
    │   └── product-card.ejs     # Card de produto reutilizável
    └── admin/
        ├── layout-top.ejs       # Layout admin (topo)
        ├── layout-bottom.ejs    # Layout admin (rodapé)
        ├── login.ejs            # Login do admin
        ├── dashboard.ejs        # Dashboard com métricas
        ├── produtos.ejs         # Tabela de produtos
        ├── produto-form.ejs     # Formulário add/editar produto
        ├── categorias.ejs       # Gestão de categorias
        ├── pedidos.ejs          # Lista de pedidos
        ├── pedido-detalhe.ejs   # Detalhe do pedido
        └── configuracoes.ejs    # Configurações da loja
```

---

## Instalação e Execução

### Pré-requisitos

- Node.js instalado

### Passos

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar em modo produção
npm start

# 3. Ou iniciar em modo desenvolvimento (auto-reload)
npm run dev
```

### URLs

| URL | Descrição |
|-----|-----------|
| `http://localhost:3000` | Loja (vitrine) |
| `http://localhost:3000/admin` | Painel administrativo |

### Credenciais Admin

- **Usuário:** admin
- **Senha:** admin123

---

## Variáveis de Ambiente

Arquivo `.env` na raiz do projeto:

| Variável | Descrição | Valor padrão |
|----------|-----------|--------------|
| `PORT` | Porta do servidor | 3000 |
| `SESSION_SECRET` | Chave secreta das sessões | mercadinho_secret_key_2024 |
| `ADMIN_USER` | Usuário do painel admin | admin |
| `ADMIN_PASS` | Senha do painel admin | admin123 |
| `ABACATE_PAY_API_URL` | URL base da API do Abacate Pay | https://api.abacatepay.com/v1 |
| `ABACATE_PAY_API_KEY` | Chave de API do Abacate Pay | (chave dev) |
| `STORE_NAME` | Nome da loja | Mercadinho Fresh |
| `STORE_PHONE` | Telefone da loja | (11) 99999-9999 |
| `STORE_ADDRESS` | Endereço da loja | Rua das Frutas, 123 - Centro |
| `STORE_DELIVERY_FEE` | Taxa de entrega (R$) | 5.99 |
| `STORE_MIN_ORDER` | Pedido mínimo (R$) | 15.00 |

---

## Banco de Dados

O projeto usa **SQLite** com a biblioteca `better-sqlite3`. O banco é criado automaticamente no primeiro uso (`mercadinho.db`).

### Tabelas

#### `categorias`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | INTEGER PK | ID auto-incremento |
| nome | TEXT | Nome da categoria |
| icone | TEXT | Emoji da categoria |
| ordem | INTEGER | Ordem de exibição |
| ativo | INTEGER | 1 = ativo, 0 = inativo |
| criado_em | DATETIME | Data de criação |

#### `produtos`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | INTEGER PK | ID auto-incremento |
| nome | TEXT | Nome do produto |
| descricao | TEXT | Descrição |
| preco | REAL | Preço normal |
| preco_promocional | REAL | Preço com desconto (nullable) |
| categoria_id | INTEGER FK | Referência à categoria |
| imagem | TEXT | Caminho da imagem |
| estoque | INTEGER | Quantidade em estoque |
| unidade | TEXT | Unidade: un, kg, L, pct |
| destaque | INTEGER | 1 = destaque na home |
| ativo | INTEGER | 1 = ativo |
| criado_em | DATETIME | Data de criação |

#### `pedidos`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | INTEGER PK | ID auto-incremento |
| cliente_nome | TEXT | Nome do cliente |
| cliente_telefone | TEXT | Telefone |
| cliente_endereco | TEXT | Endereço de entrega |
| subtotal | REAL | Subtotal dos itens |
| taxa_entrega | REAL | Taxa de entrega |
| total | REAL | Valor total |
| status | TEXT | Status do pedido |
| pagamento_id | TEXT | ID do pagamento no Abacate Pay |
| pagamento_status | TEXT | pendente, aprovado, etc. |
| metodo_pagamento | TEXT | Método (pix) |
| observacoes | TEXT | Observações do cliente |
| criado_em | DATETIME | Data de criação |

**Status possíveis do pedido:** `pendente`, `confirmado`, `preparando`, `saiu_entrega`, `entregue`, `cancelado`

#### `pedido_itens`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | INTEGER PK | ID auto-incremento |
| pedido_id | INTEGER FK | Referência ao pedido |
| produto_id | INTEGER FK | Referência ao produto |
| produto_nome | TEXT | Nome do produto (snapshot) |
| quantidade | INTEGER | Quantidade |
| preco_unitario | REAL | Preço unitário (snapshot) |
| subtotal | REAL | Quantidade × preço |

#### `configuracoes`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| chave | TEXT PK | Chave da configuração |
| valor | TEXT | Valor |

---

## Backend - Rotas e APIs

### Rotas da Loja (Frontend)

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/` | Homepage com destaques, promoções e categorias |
| GET | `/categoria/:id` | Produtos filtrados por categoria |
| GET | `/produto/:id` | Página de detalhe do produto |
| GET | `/busca?q=termo` | Resultados de busca (nome e descrição) |
| GET | `/carrinho` | Página do carrinho |
| GET | `/checkout` | Página de checkout |

### API Pública (JSON)

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/produtos/:id` | Retorna dados do produto em JSON |
| POST | `/api/pedidos` | Cria um pedido (valida itens e deduz estoque) |
| POST | `/api/pagamento` | Gera QR code PIX via Abacate Pay |
| GET | `/api/pagamento/status/:id` | Consulta status do pagamento |
| POST | `/api/pagamento/simular` | Simula pagamento aprovado (modo dev) |
| POST | `/api/pagamento/confirmar` | Confirma pagamento (legado) |
| GET | `/api/pedido/:id/status` | Consulta status do pedido |

### Rotas do Admin

| Método | Rota | Descrição |
|--------|------|-----------|
| GET/POST | `/admin/login` | Página de login |
| GET | `/admin/logout` | Encerra sessão |
| GET | `/admin` | Dashboard com métricas |
| GET | `/admin/produtos` | Lista de produtos |
| GET/POST | `/admin/produtos/novo` | Criar produto |
| GET/POST | `/admin/produtos/:id/editar` | Editar produto |
| POST | `/admin/produtos/:id/excluir` | Excluir produto (soft delete) |
| POST | `/admin/produtos/:id/toggle` | Ativar/desativar produto |
| GET/POST | `/admin/categorias` | Gestão de categorias |
| POST | `/admin/categorias/:id/editar` | Editar categoria |
| POST | `/admin/categorias/:id/excluir` | Excluir categoria (soft delete) |
| GET | `/admin/pedidos` | Lista de pedidos |
| GET | `/admin/pedidos/:id` | Detalhe do pedido |
| POST | `/admin/pedidos/:id/status` | Atualizar status do pedido |
| GET | `/admin/configuracoes` | Configurações da loja |

---

## Frontend - Páginas e Componentes

### Página Inicial (`index.ejs`)

- **Hero section** com botões de ação
- **Grid de categorias** com ícones emoji
- **Seção de promoções** (produtos com preço promocional)
- **Produtos em destaque** (flag destaque=1)
- **Como funciona** - cards informativos do fluxo de compra

### Página de Categoria (`categoria.ejs`)

- Breadcrumb de navegação
- Título da categoria com emoji
- Contador de produtos
- Grid de produtos da categoria (ordenados por destaque e nome)

### Detalhe do Produto (`produto.ejs`)

- Breadcrumb de navegação
- Imagem grande do produto
- Categoria, nome e descrição
- Preço (com cálculo de % desconto se promocional)
- Indicador de disponibilidade em estoque
- Seletor de quantidade (botões −/+, com máximo = estoque)
- Botão "Adicionar ao Carrinho" (desabilitado se sem estoque)
- Produtos relacionados (4 produtos da mesma categoria)

### Carrinho (`carrinho.ejs`)

- Estado vazio (quando carrinho está vazio)
- Lista de itens: imagem, nome, preço, seletor de quantidade, subtotal
- Botão de remover item
- Resumo: subtotal, taxa de entrega, total
- Validação de pedido mínimo
- Botão "Finalizar Pedido"

### Checkout (`checkout.ejs`)

- **Passo 1:** Formulário com nome, telefone (com máscara), endereço, observações
- **Passo 2:** QR Code PIX + Código Copia e Cola com botão copiar
- **Passo 3:** Confirmação com número do pedido

### Busca (`busca.ejs`)

- Exibe o termo buscado
- Contador de resultados
- Grid de produtos encontrados
- Estado vazio se sem resultados

### Página 404 (`404.ejs`)

- Mensagem de erro centralizada
- Link para voltar à home

### Componentes Parciais

| Componente | Arquivo | Descrição |
|------------|---------|-----------|
| Header | `partials/header.ejs` | Logo, barra de busca, botão carrinho com badge, barra de categorias, menu mobile |
| Footer | `partials/footer.ejs` | Info da loja, contato, horários |
| Card de Produto | `partials/product-card.ejs` | Card reutilizável com imagem, nome, preço, botão "Adicionar", badge de promoção |

---

## Sistema de Carrinho

### Implementação

O carrinho é gerenciado **100% no client-side** usando `localStorage`. Não depende de sessão do servidor.

### Estrutura do Item no Carrinho

```javascript
{
  id: number,        // ID do produto
  nome: string,      // Nome do produto
  preco: number,     // Preço unitário
  imagem: string,    // URL da imagem
  unidade: string,   // Unidade (un, kg, L, pct)
  qty: number        // Quantidade
}
```

### Funções Principais (`public/js/cart.js`)

| Função | Descrição |
|--------|-----------|
| `Cart.addItem()` | Adiciona item ou incrementa quantidade |
| `Cart.removeItem()` | Remove item do carrinho |
| `Cart.updateQty()` | Atualiza quantidade de um item |
| `Cart.clear()` | Limpa carrinho (após finalizar pedido) |
| `Cart.getTotal()` | Calcula subtotal |
| `Cart.getCount()` | Retorna quantidade total de itens |
| `Cart.updateBadge()` | Atualiza badge no header |

### Características

- Persistente entre navegações de página
- Notificações toast ao adicionar item
- Validação de pedido mínimo (R$ 15,00)
- Taxa de entrega configurável (R$ 5,99)
- Seletor de quantidade com validação min/max

---

## Fluxo de Checkout e Pagamento

### Passo a Passo

```
1. Cliente monta o carrinho
       ↓
2. Clica em "Finalizar Pedido"
       ↓
3. Preenche dados pessoais (nome, telefone, endereço)
       ↓
4. POST /api/pedidos → Cria pedido no banco + deduz estoque
       ↓
5. POST /api/pagamento → Gera QR Code PIX via Abacate Pay
       ↓
6. Cliente paga via PIX (QR Code ou Copia e Cola)
       ↓
7. Frontend faz polling a cada 5s: GET /api/pagamento/status/:id
       ↓
8. Quando status = PAID → Atualiza pedido para "confirmado"
       ↓
9. Tela de confirmação + limpa carrinho
```

### Criação do Pedido (`POST /api/pedidos`)

**Request Body:**
```json
{
  "cliente": {
    "nome": "João Silva",
    "telefone": "(11) 98765-4321",
    "endereco": "Rua X, 100"
  },
  "itens": [
    { "id": 1, "qty": 2 },
    { "id": 5, "qty": 1 }
  ],
  "observacoes": "Sem cebola"
}
```

**O que acontece no backend:**
1. Valida se todos os produtos existem e estão ativos
2. Verifica estoque disponível para cada item
3. Calcula subtotal, taxa de entrega e total
4. Cria registro na tabela `pedidos`
5. Cria registros na tabela `pedido_itens`
6. Deduz estoque dos produtos
7. Retorna `{ pedido_id, total }`

---

## Integração Abacate Pay (PIX)

### Configuração

A integração usa a API REST do Abacate Pay com autenticação Bearer Token.

- **URL base:** `https://api.abacatepay.com/v1`
- **Autenticação:** Header `Authorization: Bearer {API_KEY}`

### Criar Pagamento PIX

**Endpoint interno:** `POST /api/pagamento`

**Request:**
```json
{ "pedido_id": 1 }
```

**O que acontece:**
1. Busca o pedido no banco
2. Chama `POST /pixQrCode` na API do Abacate Pay com:
   - Valor do pedido
   - Descrição: "Pedido #X - Mercadinho Fresh"
   - Expiração: 3600 segundos (1 hora)
3. Salva o `pagamento_id` no pedido
4. Retorna QR Code (base64) e código Copia e Cola

**Response:**
```json
{
  "pagamento_id": "abc_...",
  "pix_code": "00020126...",
  "pix_qrcode_base64": "data:image/png;base64,...",
  "total": 45.97,
  "status": "PENDING",
  "dev_mode": true
}
```

### Consultar Status

**Endpoint interno:** `GET /api/pagamento/status/:pagamento_id`

**Response:**
```json
{ "status": "PENDING" }
```

**Status possíveis:** `PENDING`, `PAID`, `EXPIRED`, `CANCELLED`, `REFUNDED`

### Simular Pagamento (Dev)

**Endpoint:** `POST /api/pagamento/simular`

Marca o pagamento como aprovado no banco local sem depender da API. Útil para testes em desenvolvimento.

---

## Painel Administrativo

### Autenticação

- Login via sessão (express-session)
- Credenciais definidas no `.env`
- Middleware `requireAdmin` protege todas as rotas `/admin/*`
- Logout destrói a sessão e redireciona ao login

### Dashboard

Exibe métricas em tempo real:

| Métrica | Descrição |
|---------|-----------|
| Total de Produtos | Produtos ativos cadastrados |
| Total de Pedidos | Todos os pedidos |
| Pedidos Hoje | Pedidos recebidos no dia |
| Receita Total | Soma dos pedidos com pagamento aprovado |
| Últimos Pedidos | Lista dos 10 pedidos mais recentes com badges de status |

### Gestão de Produtos

- **Listagem:** Tabela com imagem miniatura, nome, preço, estoque, status
- **Criar:** Formulário com todos os campos + upload de imagem
- **Editar:** Mesmo formulário preenchido + preview da imagem atual
- **Excluir:** Soft delete (marca como inativo, não apaga do banco)
- **Toggle:** Botão para ativar/desativar produto via AJAX
- **Estoque:** Destaque visual para estoque baixo

### Gestão de Categorias

- Adicionar categoria com nome, emoji e ordem
- Editar via modal inline
- Soft delete
- Contador de produtos por categoria

### Gestão de Pedidos

- **Lista:** Tabela de pedidos ordenados do mais recente ao mais antigo
- **Detalhe:** Informações do cliente, itens do pedido com preços, status
- **Atualizar status:** Dropdown com opções: pendente → confirmado → preparando → saiu para entrega → entregue / cancelado
- **Resumo financeiro:** Subtotal, taxa de entrega e total

### Configurações

- Exibe informações da loja carregadas do `.env`
- Mostra se o Abacate Pay está configurado
- Template de exemplo do `.env`

---

## Upload de Imagens

### Configuração (Multer)

| Parâmetro | Valor |
|-----------|-------|
| Destino | `uploads/` |
| Nome do arquivo | `product_{timestamp}.{extensão}` |
| Extensões permitidas | .jpg, .jpeg, .png, .webp, .gif |
| Tamanho máximo | 5 MB |

### Uso

- Formulário de criar/editar produto no admin
- Campo de file input com preview
- Imagens servidas como estáticos via Express
- Produtos sem imagem usam placeholder

---

## Design e Estilização

### Paleta de Cores

```
--primary:       #2DC071  (verde - cor principal)
--primary-dark:  #25a35f  (verde escuro - hover)
--primary-light: #e8f8f0  (verde claro - backgrounds)
--secondary:     #FF6B35  (laranja - badges de promoção)
--accent:        #FFD23F  (amarelo - destaques)
--bg:            #f5f5f5  (fundo geral)
--bg-white:      #ffffff  (fundo cards)
--text:          #1a1a2e  (texto principal)
--text-light:    #6b7280  (texto secundário)
--text-muted:    #9ca3af  (texto desabilitado)
```

### Características do Design

- **Mobile-first** - responsivo para todos os tamanhos de tela
- **Estilo iFood** - design moderno com cards e grid
- **Header fixo** com barra de busca e badge do carrinho
- **Barra de categorias** com scroll horizontal
- **Menu mobile** sidebar (hamburger menu)
- **Grid responsivo** para produtos e categorias
- **Cards com hover effects** - elevação e sombra
- **Admin com sidebar escura** - layout profissional
- **Toast notifications** - feedback visual de ações
- **Máscara de telefone** - formatação automática
- **Modais** para edição de categorias

### Breakpoints Responsivos

| Breakpoint | Comportamento |
|-----------|---------------|
| Desktop (> 768px) | Grid com múltiplas colunas, sidebar admin visível |
| Tablet (768px) | Grid adaptado, sidebar colapsável |
| Mobile (< 768px) | Layout em coluna única, menu hamburger |

---

## Middlewares e Helpers

### Middlewares

| Middleware | Descrição |
|-----------|-----------|
| `express.json()` | Parse de requisições JSON |
| `express.urlencoded()` | Parse de formulários |
| `express.static('public')` | Arquivos estáticos da pasta public/ |
| `express.static('uploads')` | Imagens de produtos |
| `express-session` | Gerenciamento de sessões |
| `multer` | Upload de arquivos |
| Global `res.locals` | Injeta config da loja em todas as views |

### Funções Helper

| Função | Arquivo | Descrição |
|--------|---------|-----------|
| `formatPrice()` | server.js | Formata número para moeda BR (troca . por ,) |
| `requireAdmin()` | server.js | Middleware de proteção das rotas admin |
| `abacateRequest()` | server.js | Wrapper para chamadas à API do Abacate Pay |
| `showToast()` | app.js | Exibe notificação toast na tela |
| `openMobileMenu()` | app.js | Abre menu lateral mobile |
| `closeMobileMenu()` | app.js | Fecha menu lateral mobile |
| Phone mask | app.js | Formatação automática do campo telefone |

---

## Dados Iniciais (Seed)

Na primeira execução, o `database.js` popula o banco com dados de exemplo:

### 10 Categorias

| Categoria | Emoji |
|-----------|-------|
| Frutas e Verduras | 🥬 |
| Carnes e Aves | 🥩 |
| Laticínios | 🧀 |
| Padaria | 🍞 |
| Bebidas | 🥤 |
| Limpeza | 🧹 |
| Higiene | 🧴 |
| Mercearia | 🏪 |
| Congelados | 🧊 |
| Doces e Snacks | 🍫 |

### 32 Produtos de Exemplo

Distribuídos entre todas as categorias, com:
- Preços realistas
- Alguns com preço promocional
- Estoque variado
- Produtos em destaque selecionados
- Descrições completas
- Unidades adequadas (un, kg, L, pct)

---

## Scripts NPM

```json
{
  "start": "node server.js",
  "dev": "node --watch server.js"
}
```

| Comando | Descrição |
|---------|-----------|
| `npm start` | Inicia em produção |
| `npm run dev` | Inicia em desenvolvimento com auto-reload |

---

## Considerações Finais

- O banco SQLite é criado automaticamente na primeira execução
- Imagens são armazenadas localmente na pasta `uploads/`
- A chave do Abacate Pay no `.env` é de desenvolvimento (prefixo `abc_dev_`)
- O `.gitignore` exclui `node_modules/`, `.env` e `mercadinho.db`
- Para produção, alterar `SESSION_SECRET` e `ADMIN_PASS`
