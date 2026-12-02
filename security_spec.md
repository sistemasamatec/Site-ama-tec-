# Ama Tec ERP Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership Isolation (PII)**: `clients` and `service_requests` and `work_orders` contain customer PII and operational state. A signed-in user can ONLY read, list, create, or update records where `clientUid == request.auth.uid`, unless `isAdmin()` is true.
2. **No Self-Assigned Roles**: No non-admin user can create or modify documents in `/admins/{adminId}` or elevate privileges.
3. **Strict Request Initial State**: When a client creates a `service_requests` document, `status` MUST equal `'Pendente de confirmação'`, `source` MUST be `'WEBSITE'` or `'AI_AGENT'`, `consentAccepted` MUST be `true`, and `assignedTechnician` / `linkedWorkOrderCode` must NOT be spoofed.
4. **No Duplicate Work Orders**: Only `isAdmin()` can create or mutate `work_orders`, preventing visitors or clients from fabricating OS numbers or approving their own quotes without proper action paths.
5. **Immutable Audit & Timestamps**: `createdAt` and `updatedAt` are strictly validated against `request.time` on Firestore writes; `createdAt` and `clientUid` cannot change on update.
6. **Zero PII on Public Collections**: `portfolio_items` and `blog_posts` only allow public `get`/`list` when `resource.data.published == true`.

## 2. Dirty Dozen Payloads (Verified Denied)
1. Unauthenticated read on `/clients/{clientId}` -> DENIED
2. Authenticated non-owner read/list on another user's `/service_requests` -> DENIED
3. Shadow field injection (`isVerified: true` or `adminOverride: true`) on `/service_requests` create -> DENIED
4. Creating a `service_request` with `status: "Concluído"` bypassing initial `"Pendente de confirmação"` -> DENIED
5. Creating a `service_request` with spoofed `clientUid` != `request.auth.uid` -> DENIED
6. Unverified email (`email_verified == false`) attempting write on `/clients` or `/service_requests` -> DENIED
7. Client attempting to update `assignedTechnician` or `status: "Confirmado"` on `/service_requests` -> DENIED
8. Client attempting to create or modify `/work_orders/{orderId}` directly -> DENIED
9. Non-admin attempting to read `/admins/{adminId}` or register themselves as admin -> DENIED
10. Injecting oversized 20KB string into `requestId` or `fullName` -> DENIED
11. Unauthenticated or non-admin write to `/site_settings/general` -> DENIED
12. Modifying immutable `createdAt` or `clientUid` on update -> DENIED
