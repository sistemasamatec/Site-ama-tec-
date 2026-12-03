# Site Ama Tec — arquitectura e ligação ao ERP (Ama Tec 365)

## Princípio
O **Ama Tec 365 é a fonte oficial** de pedidos, clientes e Ordens de Serviço. O site é só
interface pública + gestão de conteúdo. Não existe base de dados paralela de pedidos.

## Fluxo de um pedido
1. Visitante preenche `/agendamento` → `POST /api/erp/requests` (servidor).
2. Servidor valida (honeypot, tempo, limite por IP, Turnstile se configurado, campos).
3. Servidor grava em `bookings` do Firestore do ERP com **Admin SDK**, `status: "pendente"`.
   - ID do documento determinístico (`sha1(idempotencyKey)`): reenvios nunca duplicam.
   - Se o ERP não responder → HTTP 503 ao cliente (nunca "sucesso" falso) e **retry em segundo plano** a cada 60 s.
   - Em produção, sem `ERP_FIREBASE_*` → 503 (falha fechada).
4. O assistente IA (`elevateRequestToErp`) usa o mesmo caminho, com validação e idempotência.
5. Acompanhamento: `/portal-cliente` do site redireciona para o Portal do Cliente do ERP.

**Mapeamento de campos:** um único sítio — `mapIntakeToBooking()` em `server/erpBridge.ts`.
Se o schema de `bookings` do ERP usar outros nomes, ajustar só essa função (o pedido completo
vai também em `site`).

## Firestore do site (separado, só conteúdo)
`site_settings`, `portfolio_items`, `blog_posts`, `video_gallery`, `admins`, `audit_logs`.
`firestore.rules` não contém `clients`, `service_requests` nem `work_orders` (verificado por `npm test`).

## Deploy
O site é um servidor Node (Express). **Não corre como site estático** (precisa de `/api/*`).
- `Dockerfile` incluído (Render, Fly.io, Railway, Cloud Run, VPS).
- Montar um volume em `/data` (`DATA_DIR`): métricas, mensagens de contacto e imagens enviadas vivem aí.
- Variáveis: ver `.env.example`. Verificar `GET /api/health` (`erpConfigured`, `erpPending`, `captcha`, `persistentDataDir`).

## SEO
O servidor injeta `title`, `description`, `canonical`, `og:*` e JSON-LD (`Service`) no HTML inicial de cada
rota (`server/seoMeta.ts`), para WhatsApp/Facebook/Google. Rotas desconhecidas devolvem HTTP 404.

## Comandos
`npm run dev` · `npm run build` · `npm start` · `npm test` · `npm run typecheck`
