# Inventory Management System — MVP

Sistema de gerenciamento de produtos, estoque e pedidos, com foco na integridade dos dados, consistência transacional e controle de concorrência.

## Domínios e módulos

A divisão inicial segue a abordagem **Decompose by Business Capability**, implementada como um monólito modular.

| Módulo    | Capacidade de negócio | Subdomínio proposto |
| --------- | --------------------- | ------------------- |
| Products  | Product Management    | Supporting          |
| Inventory | Inventory Management  | Core                |
| Orders    | Order Management      | Supporting          |

## 1. Products

Responsável pelo catálogo e pela disponibilidade comercial dos produtos.

### Entidades

**Product**

- id
- sku (único)
- name
- description (opcional)
- price
- isActive
- createdAt
- updatedAt

### Use cases

- [x] `CreateProduct` — cadastrar um produto.
- [x] `UpdateProduct` — atualizar informações e preço.
- [ ] `ActivateProduct` — reativar a comercialização.
- [ ] `DeactivateProduct` — desativar a comercialização.
- [ ] `GetProduct` — consultar um produto.
- [ ] `ListProducts` — listar produtos com paginação e filtros.

### Regras de negócio

- SKU único e obrigatório.
- Preço não negativo.
- Produtos inativos não podem ser comercializados.
- Preservar o histórico dos produtos associados a pedidos.

## 2. Inventory

Responsável pelo controle das quantidades disponíveis e pelo histórico de movimentações de estoque.

### Entidades

**Stock**

- id
- productId (único)
- quantity
- createdAt
- updatedAt
- version (opcional, caso seja adotado Optimistic Locking)

**StockMovement**

- id
- stockId
- orderId (opcional)
- type (`STOCK_IN`, `STOCK_OUT`, `ORDER_PLACED`, `ORDER_CANCELED`)
- quantity
- reason (opcional)
- createdAt

### Use cases

- [ ] `IncreaseStock` — registrar entrada de estoque.
- [ ] `DecreaseStock` — registrar saída manual de estoque.
- [ ] `GetStock` — consultar o estoque de um produto.
- [ ] `ListStocks` — listar os níveis de estoque.
- [ ] `ListStockMovements` — consultar o histórico de movimentações.

### Regras de negócio

- Cada produto possui um registro de estoque, inicialmente com quantidade zero.
- O estoque nunca pode ser negativo.
- Quantidades movimentadas devem ser inteiros positivos.
- Toda alteração de quantidade deve gerar uma movimentação na mesma transação.
- Movimentações não devem ser editadas ou excluídas pelas operações normais.

## 3. Orders

Responsável pelo registro, consulta e cancelamento de pedidos.

### Entidades

**Order (Aggregate Root)**

- id
- status (`CONFIRMED`, `CANCELED`)
- total
- items
- createdAt
- updatedAt
- canceledAt (opcional)

**OrderItem**

- id
- orderId
- productId
- quantity
- unitPrice

### Use cases

- [ ] `CreateOrder` — registrar um pedido e reduzir o estoque atomicamente.
- [ ] `CancelOrder` — cancelar um pedido e restituir o estoque atomicamente.
- [ ] `GetOrder` — consultar os detalhes de um pedido.
- [ ] `ListOrders` — listar pedidos com paginação e filtros.

### Regras de negócio

- Um pedido deve conter pelo menos um item, com quantidade inteira positiva.
- Todos os produtos devem estar ativos e possuir estoque suficiente.
- O preço unitário deve ser preservado conforme o momento da compra.
- O total deve corresponder à soma dos valores dos itens.
- A criação do pedido, a redução do estoque e as movimentações devem ser atômicas.
- O cancelamento deve restituir o estoque uma única vez, inclusive sob concorrência.
- Pedidos cancelados não podem ser confirmados novamente.

## Comunicação entre módulos

- **Products → Inventory:** coordenar a inicialização do estoque ao cadastrar um produto.
- **Orders → Products:** consultar informações comerciais dos produtos.
- **Orders → Inventory:** solicitar redução ou restituição de estoque.

A comunicação deve ocorrer por contratos públicos, sem acesso direto aos repositórios internos de outros módulos. Operações que precisam ser atômicas devem compartilhar a mesma transação.

## Cenários prioritários de teste

- [ ] Duas compras simultâneas para um produto com uma unidade disponível.
- [ ] Cem compras simultâneas para dez unidades disponíveis.
- [ ] Rollback após falha no registro do pedido.
- [ ] Rollback de pedido com múltiplos produtos quando um deles não possui estoque suficiente.
- [ ] Rollback após falha no registro de movimentação.
- [ ] Cancelamento de pedido e restituição do estoque.
- [ ] Dois cancelamentos simultâneos do mesmo pedido.
- [ ] Tentativa de movimentação que resulte em estoque negativo.
- [ ] Cadastro concorrente de produtos com o mesmo SKU.
- [ ] Tentativa de compra de produto inativo.
- [ ] Preservação do preço original do pedido após atualização do produto.

## Fora do escopo inicial

Pagamentos, clientes, fornecedores, categorias, múltiplos armazéns, reservas temporárias de estoque e mensageria. Autenticação e autorização podem ser adicionadas posteriormente.

## Resumo

- **3 módulos de negócio**
- **5 entidades**
- **15 use cases**
