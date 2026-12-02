# Documentação Técnica — Plataforma Web & Integração ERP Ama Tec

## 1. Visão Geral da Arquitectura

A plataforma digital da **AMA TEC PRESTAÇÃO DE SERVIÇOS & COMÉRCIO GERAL (SU)** (NIF `5001399837`) integra o website institucional público com o núcleo operacional ERP baseado em **Firebase Firestore + Firebase Authentication** e gateway **Express (`server.ts`)**.

### Camadas do Sistema
- **Frontend SPA (`React 19 + Vite + TypeScript + Tailwind CSS v4`)**:
  - 12 rotas institucionais e operacionais (`/`, `/sobre-nos`, `/servicos`, `/equipamentos`, `/agendamento`, `/como-funciona`, `/portfolio`, `/resultados`, `/blog`, `/contactos`, `/politica-de-privacidade`, `/portal-cliente`).
  - 33 páginas individuais de equipamentos (`/equipamentos/:slug`) distribuídas em 3 categorias (Domésticos, Comerciais & Industriais, Electrónica & Informática).
  - 10 páginas individuais de serviços (`/servicos/:slug`) e artigos individuais de blog (`/blog/:slug`).
  - Consola administrativa ERP & Controlo Total do Site (`/admin`, `/admin/login`, `/erp-admin`).
  - Assistente Técnico IA flutuante integrado ao ERP.
- **Gateway Server-Side (`server.ts`, porta `3000`)**:
  - Proxy de IA Gemini (`POST /api/ai/assistant`) com `@google/genai` e *Function Calling*.
  - Entrada segura e idempotente de pedidos de visitantes (`POST /api/erp/requests`), fila de sincronização (`GET /api/erp/intake`, `POST /api/erp/intake/:id/mark-synced`), contactos (`POST /api/contact`) e telemetria agregada sem cookies invasivos (`/api/metrics/track`, `/api/metrics/summary`).
  - Geração dinâmica de `/sitemap.xml` e `/robots.txt` para `https://amatec.ao`.
- **Base de Dados & Segurança (`Firebase Firestore + Firebase Auth`)**:
  - Colecções principais: `/clients`, `/service_requests`, `/work_orders`, `/admins`, `/audit_logs`, `/portfolio_items`, `/blog_posts`, `/site_settings`.
  - Regras de segurança validadas com `@firebase/eslint-plugin-security-rules` (`firestore.rules`).

---

## 2. Fluxo de Agendamento e Integração ao ERP

1. **Origem (`source`)**: Todo o pedido indica explicitamente `WEBSITE` (formulário `/agendamento`) ou `AI_AGENT` (elevado pelo Assistente Técnico IA).
2. **Idempotência (`idempotencyKey`)**:
   - Submissões repetidas com a mesma chave não criam clientes, pedidos nem Ordens de Serviço duplicadas.
   - O estado inicial é sempre `"Pendente de confirmação"`.
3. **Visitantes Autenticados vs. Não Autenticados**:
   - **Autenticados (email verificado)**: gravam directamente em `/clients/{uid}`, `/service_requests/{id}` e `/audit_logs/{id}` respeitando o isolamento estrito `clientUid == request.auth.uid`.
   - **Visitantes anónimos**: submetem via `POST /api/erp/requests` (validado, sanitizado, com honeypot e rate-limiting). Ficam na fila segura do servidor e são sincronizados para o Firestore pela equipa técnica em `/admin` com 1 clique.
4. **Conversão para Ordem de Serviço**:
   - Apenas utilizadores autenticados listados em `/admins` ou com o email administrativo autorizado podem converter um pedido em Ordem de Serviço (`OS-YYYY-XXXXXX`) e atribuir técnico, diagnóstico, notas ou orçamento.

---

## 3. Assistente Técnico IA (`/api/ai/assistant`)

- Executa exclusivamente no servidor (`GEMINI_API_KEY` nunca exposta no cliente).
- **Ferramentas disponíveis**:
  - `searchEquipmentCatalog`: consulta o catálogo oficial de 33 equipamentos e 10 serviços.
  - `elevateRequestToErp`: regista o pedido completo no ERP com `source: "AI_AGENT"` apenas após recolha dos campos obrigatórios e consentimento explícito (`consentAccepted === true`).

---

## 4. Portal do Cliente (`/portal-cliente`)

- Acesso isolado por conta Firebase Auth (`clientUid == request.auth.uid`).
- Permite acompanhar pedidos e datas agendadas, alterar data/notas ou cancelar pedido pendente, consultar Ordens de Serviço, aprovar ou recusar orçamentos pendentes e actualizar telefone/endereço de contacto.

---

## 5. Verificação e Comandos

- Desenvolvimento local: `npm run dev` (porta `3000`)
- Verificação de tipos: `npm run lint` (`tsc --noEmit`)
- Compilação de produção: `npm run build` (`vite build`)
- Auditoria de regras Firestore: `npx eslint firestore.rules`
- Validação de invariantes de segurança: `npx tsx firestore.rules.test.ts`
- Verificação automatizada de catálogo, rotas e endpoints: `npx tsx scripts/verify-app.ts`
