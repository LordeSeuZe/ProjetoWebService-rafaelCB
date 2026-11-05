# Projeto Integrador — Web Services (Parte 2)

Sistema distribuído composto por dois microsserviços independentes em TypeScript + Express:
- **catalogo-service (`:3001`)**: gerencia produtos, preços e reservas de estoque.
- **pedidos-service (`:3000`)**: valida pedidos, reserva estoque via HTTP no Catálogo, calcula o total e registra o pedido.

## Arquitetura

`Cliente (Thunder Client)` -> `pedidos-service (:3000)` -> `catalogo-service (:3001)`

## Como rodar

1. Em `catalogo-service/`:
   - Copie `.env.example` para `.env` (`PORT=3001`).
   - Execute `npm install` e `npm run dev`.
2. Em `pedidos-service/`:
   - Copie `.env.example` para `.env` (`PORT=3000` e `CATALOG_URL=http://localhost:3001`).
   - Execute `npm install` e `npm run dev`.

## Contratos principais

- `POST /produtos/:id/reservas` (`:3001`): recebe `{ "quantidade": 2 }` e retorna `200` com `produtoId`, `reservado`, `precoUnitario` e `estoqueRestante`.
- `POST /pedidos` (`:3000`): recebe `{ "produtoId": 1, "quantidade": 2, "clienteEmail": "aluno@estudante.ifms.edu.br" }` e retorna `201` após confirmar a reserva.
- `GET /pedidos` e `GET /pedidos/:id` (`:3000`): consultam os pedidos confirmados.

## Cenários testados

- Pedido válido -> `201` + estoque reduzido no Catálogo.
- Body incompleto / quantidade `<= 0` -> `400`.
- Produto inexistente -> `404`.
- Estoque insuficiente -> `409`.
- Catálogo desligado -> `502` controlado (nenhum pedido salvo).