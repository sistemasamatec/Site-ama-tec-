import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Verificação estática do firestore.rules (corre sem emulador).
 * Garante que o site não volta a ter base de dados paralela de pedidos/clientes/OS
 * e que nenhuma regra abre escrita pública.
 */
const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');

for (const forbidden of ['clients', 'service_requests', 'work_orders']) {
  assert.ok(
    !new RegExp(`match\\s+/${forbidden}/`).test(rules),
    `firestore.rules não deve ter a colecção operacional "${forbidden}" (fonte oficial: ERP)`
  );
}

assert.ok(
  /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/.test(rules),
  'Falta a regra global de negação'
);

const openWrite = rules.split('\n').filter((l) => /allow\s+[^;]*(write|create|update|delete)[^;]*:\s*if\s+true/.test(l));
assert.equal(openWrite.length, 0, `Escrita pública encontrada: ${openWrite.join(' | ')}`);

const allowedPublicRead = ['site_settings'];
for (const m of rules.matchAll(/match \/(\w+)\/\{\w+\}\s*\{([\s\S]*?)\n    \}/g)) {
  const [, name, body] = m;
  if (/allow (get|list|get, list|read)[^;]*:\s*if\s+true/.test(body)) {
    assert.ok(allowedPublicRead.includes(name), `Leitura pública não prevista em "${name}"`);
  }
}

console.log('✓ firestore.rules: sem colecções operacionais, sem escrita pública');
