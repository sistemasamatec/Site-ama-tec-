import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Ama Tec Firestore Security Rules & "Dirty Dozen" Payload Invariant Suite
 * Mirrors firestore.rules and validates the 12 security invariants defined in security_spec.md.
 * Run with: npx tsx firestore.rules.test.ts
 */

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

const VALID_REQUEST_KEYS = new Set([
  'requestCode',
  'idempotencyKey',
  'source',
  'clientUid',
  'fullName',
  'phone',
  'whatsapp',
  'email',
  'clientType',
  'companyName',
  'equipmentSlug',
  'equipmentName',
  'equipmentCategory',
  'brand',
  'model',
  'serialNumber',
  'problemDescription',
  'attachmentNames',
  'attachmentUrls',
  'serviceMode',
  'province',
  'municipality',
  'neighborhood',
  'address',
  'preferredDate',
  'preferredPeriod',
  'notes',
  'status',
  'proposedDate',
  'assignedTechnician',
  'linkedWorkOrderCode',
  'consentAccepted',
  'createdAt',
  'updatedAt',
]);

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

function isBootstrappedAdmin(auth: MockAuth | null, adminIds: Set<string>): boolean {
  if (!auth || !auth.email_verified) return false;
  return auth.email === 'amatec.electronica@gmail.com' || adminIds.has(auth.uid);
}

function canReadClient(auth: MockAuth | null, existingUid: string, adminIds: Set<string>): boolean {
  if (!auth || !auth.email_verified) return false;
  return auth.uid === existingUid || isBootstrappedAdmin(auth, adminIds);
}

function canCreateServiceRequest(
  auth: MockAuth | null,
  requestId: string,
  incoming: Record<string, unknown>,
  adminIds: Set<string>
): boolean {
  if (!auth || !auth.email_verified) return false;
  if (!isValidId(requestId)) return false;
  const keys = Object.keys(incoming);
  if (keys.some((k) => !VALID_REQUEST_KEYS.has(k))) return false;
  if (typeof incoming.requestCode !== 'string' || !isValidId(incoming.requestCode)) return false;
  if (typeof incoming.idempotencyKey !== 'string' || !isValidId(incoming.idempotencyKey)) return false;
  if (typeof incoming.fullName !== 'string' || incoming.fullName.length < 2 || incoming.fullName.length > 120) return false;
  if (incoming.consentAccepted !== true) return false;

  if (isBootstrappedAdmin(auth, adminIds)) return true;
  if (incoming.clientUid !== auth.uid) return false;
  if (incoming.status !== 'Pendente de confirmação') return false;
  if ('assignedTechnician' in incoming || 'linkedWorkOrderCode' in incoming) return false;
  return true;
}

function canUpdateServiceRequest(
  auth: MockAuth | null,
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>,
  adminIds: Set<string>
): boolean {
  if (!auth || !auth.email_verified) return false;
  if (incoming.clientUid !== existing.clientUid) return false;
  if (incoming.createdAt !== existing.createdAt) return false;
  if (isBootstrappedAdmin(auth, adminIds)) return true;
  if (auth.uid !== existing.clientUid) return false;
  if (existing.status === 'Concluído' || existing.status === 'Cancelado') return false;

  const changedKeys = Object.keys(incoming).filter((k) => incoming[k] !== existing[k]);
  const clientEditAllowed = new Set(['notes', 'preferredDate', 'preferredPeriod', 'updatedAt']);
  const clientCancelAllowed = new Set(['status', 'notes', 'updatedAt']);

  return (
    changedKeys.every((k) => clientEditAllowed.has(k)) ||
    (incoming.status === 'Cancelado' && changedKeys.every((k) => clientCancelAllowed.has(k)))
  );
}

function runSecuritySuite() {
  console.log('=== Auditoria de Regras & Dirty Dozen Payloads (Ama Tec) ===');

  // A. Static assertions against firestore.rules source
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');
  const requiredClauses = [
    'allow read, write: if false;',
    'function isValidId(id)',
    'function isVerifiedUser()',
    'function isOwner(uid)',
    'function isAdmin()',
    ".data.role == 'admin'",
    "request.auth.token.email == 'amatec.electronica@gmail.com'",
    'incoming().createdAt == existing().createdAt',
    'incoming().clientUid == existing().clientUid',
    'resource.data.published == true',
    "incoming().status == 'Pendente de confirmação'",
  ];
  for (const clause of requiredClauses) {
    assert.ok(rulesText.includes(clause), `Cláusula obrigatória ausente em firestore.rules: ${clause}`);
  }
  console.log(`✓ ${requiredClauses.length} cláusulas estruturais verificadas em firestore.rules`);

  const adminIds = new Set(['admin-uid-1']);
  const clientA: MockAuth = { uid: 'client-a', email: 'clientea@example.com', email_verified: true };
  const clientB: MockAuth = { uid: 'client-b', email: 'clienteb@example.com', email_verified: true };
  const unverifiedClient: MockAuth = { uid: 'client-u', email: 'unverified@example.com', email_verified: false };
  const adminUser: MockAuth = { uid: 'admin-uid-1', email: 'amatec.electronica@gmail.com', email_verified: true };

  const baseValidReq: Record<string, unknown> = {
    requestCode: 'AT-2026-100001',
    idempotencyKey: 'req_100001',
    source: 'WEBSITE',
    clientUid: 'client-a',
    fullName: 'João Manuel',
    phone: '+244930000000',
    email: 'clientea@example.com',
    clientType: 'particular',
    equipmentSlug: 'televisores',
    equipmentName: 'Televisores',
    problemDescription: 'Não liga após oscilação eléctrica.',
    serviceMode: 'oficina',
    preferredDate: '2026-12-10',
    preferredPeriod: 'manha',
    status: 'Pendente de confirmação',
    consentAccepted: true,
    createdAt: 1700000000,
    updatedAt: 1700000000,
  };

  // Positive baselines
  assert.equal(canReadClient(clientA, 'client-a', adminIds), true, 'Owner read must pass');
  assert.equal(
    canCreateServiceRequest(clientA, 'req_100001', baseValidReq, adminIds),
    true,
    'Valid client request create must pass'
  );
  assert.equal(
    canUpdateServiceRequest(
      clientA,
      baseValidReq,
      { ...baseValidReq, preferredDate: '2026-12-12', notes: 'Mudança de data', updatedAt: 1700000050 },
      adminIds
    ),
    true,
    'Client date/notes reschedule update must pass'
  );

  // Dirty Dozen assertions (All 12 MUST be DENIED)
  // 1. Unauthenticated read on /clients/{clientId}
  assert.equal(canReadClient(null, 'client-a', adminIds), false, 'DD-1 violated');

  // 2. Authenticated non-owner read/list on another user's client/service_request
  assert.equal(canReadClient(clientB, 'client-a', adminIds), false, 'DD-2 violated');

  // 3. Shadow field injection
  assert.equal(
    canCreateServiceRequest(clientA, 'req_100001', { ...baseValidReq, adminOverride: true }, adminIds),
    false,
    'DD-3 violated'
  );

  // 4. Bypassing initial 'Pendente de confirmação'
  assert.equal(
    canCreateServiceRequest(clientA, 'req_100001', { ...baseValidReq, status: 'Concluído' }, adminIds),
    false,
    'DD-4 violated'
  );

  // 5. Spoofed clientUid != request.auth.uid
  assert.equal(
    canCreateServiceRequest(clientB, 'req_100001', { ...baseValidReq, clientUid: 'client-a' }, adminIds),
    false,
    'DD-5 violated'
  );

  // 6. Unverified email attempting write
  assert.equal(
    canCreateServiceRequest(unverifiedClient, 'req_u', { ...baseValidReq, clientUid: 'client-u' }, adminIds),
    false,
    'DD-6 violated'
  );

  // 7. Client attempting to update assignedTechnician or force status 'Confirmado'
  assert.equal(
    canUpdateServiceRequest(
      clientA,
      baseValidReq,
      { ...baseValidReq, status: 'Confirmado', assignedTechnician: 'Fake Tech', updatedAt: 1700000050 },
      adminIds
    ),
    false,
    'DD-7 violated'
  );

  // 8. Client attempting to create or modify work_orders directly (must be admin)
  assert.equal(isBootstrappedAdmin(clientA, adminIds), false, 'DD-8 violated');

  // 9. Non-admin attempting to elevate or access admin collection
  assert.equal(isBootstrappedAdmin(clientB, adminIds), false, 'DD-9 violated');
  assert.equal(isBootstrappedAdmin(adminUser, adminIds), true, 'Verified admin check failed');

  // 10. Oversized 20KB string into requestId or fullName
  const bigStr = 'A'.repeat(20480);
  assert.equal(
    canCreateServiceRequest(clientA, bigStr, { ...baseValidReq, fullName: bigStr }, adminIds),
    false,
    'DD-10 violated'
  );

  // 11. Unauthenticated or non-admin write to site_settings
  assert.equal(isBootstrappedAdmin(null, adminIds), false, 'DD-11a violated');
  assert.equal(isBootstrappedAdmin(clientA, adminIds), false, 'DD-11b violated');

  // 12. Modifying immutable createdAt or clientUid on update
  assert.equal(
    canUpdateServiceRequest(
      clientA,
      baseValidReq,
      { ...baseValidReq, createdAt: 9999999999, updatedAt: 1700000050 },
      adminIds
    ),
    false,
    'DD-12a violated'
  );
  assert.equal(
    canUpdateServiceRequest(
      clientA,
      baseValidReq,
      { ...baseValidReq, clientUid: 'client-b', updatedAt: 1700000050 },
      adminIds
    ),
    false,
    'DD-12b violated'
  );

  console.log('✓ Todos os 12 payloads "Dirty Dozen" rejeitados com sucesso');
}

runSecuritySuite();
