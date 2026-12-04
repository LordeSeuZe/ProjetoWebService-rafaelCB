# Projeto Integrador — Web Services (Sistema Distribuído de Pedidos)

## 1. Visão Geral
Sistema distribuído composto por três microsserviços independentes em TypeScript, Express, Prisma ORM 7 e PostgreSQL:
- **catalogo-service (`:3001`)**: gerencia produtos, preços e reservas de estoque (`catalogo_db`).
- **pedidos-service (`:3000`)**: orquestra a criação de pedidos, valida entrada, reserva estoque no Catálogo, persiste o pedido (`pedidos_db`) e aciona Notificações.
- **notificacoes-service (`:3002`)**: registra o histórico de notificações de pedidos confirmados (`notificacoes_db`).

## 2. Arquitetura
`Cliente` -> `pedidos-service (:3000)` -> `catalogo-service (:3001)` (dependência crítica)  
`pedidos-service (:3000)` -> `notificacoes-service (:3002)` (dependência secundária)

Cada serviço possui banco lógico próprio no PostgreSQL e nunca acessa tabelas de outro serviço diretamente.

## 3. Como Rodar
1. Suba o PostgreSQL e crie os três bancos:
   ```bash
   docker compose up -d
   docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE catalogo_db;"
   docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE pedidos_db;"
   docker exec -it webservices-postgres psql -U postgres -c "CREATE DATABASE notificacoes_db;"