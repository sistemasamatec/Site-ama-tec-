import assert from 'node:assert/strict';
import { bookingDocId, mapIntakeToBooking } from '../server/erpBridge.ts';
import { injectPageMeta, resolvePageMeta } from '../server/seoMeta.ts';
import { SERVICES_CATALOG } from '../src/data/services.ts';
import { EQUIPMENT_CATALOG } from '../src/data/catalog.ts';
import type { PendingServerIntake } from '../src/types/erp.ts';

// --- Ponte ERP ---
assert.equal(bookingDocId('abc'), bookingDocId('abc'), 'ID tem de ser determinístico');
assert.notEqual(bookingDocId('abc'), bookingDocId('abd'));
assert.equal(bookingDocId('abc').length, 20);

const sample = {
  requestCode: 'AT-TEST01', idempotencyKey: 'k1', source: 'WEBSITE', fullName: 'Cliente Teste',
  phone: '+244930000000', whatsapp: '+244930000000', email: 't@example.com', clientType: 'particular',
  equipmentSlug: 'televisores', equipmentName: 'Televisores', equipmentCategory: 'Doméstico',
  brand: 'X', model: 'Y', serialNumber: '', problemDescription: 'Não liga',
  attachmentNames: [], attachmentUrls: [], serviceMode: 'oficina', province: 'Luanda',
  municipality: 'Kilamba Kiaxi', neighborhood: 'Golf 2', address: '', preferredDate: '2026-12-10',
  preferredPeriod: 'manha', notes: '', consentAccepted: true, status: 'Pendente de confirmação',
  createdAtIso: new Date().toISOString(),
} as unknown as PendingServerIntake;
const booking = mapIntakeToBooking(sample);
assert.equal(booking.status, 'pendente', 'Status inicial no ERP tem de ser "pendente"');
assert.equal(booking.siteRequestCode, 'AT-TEST01');
assert.ok(booking.site, 'O pedido completo tem de seguir em "site"');

// --- Meta por rota ---
for (const s of SERVICES_CATALOG) {
  const m = resolvePageMeta(`/servicos/${s.slug}`);
  assert.equal(m.status, 200);
  assert.equal(m.title, s.seoTitle);
}
for (const e of EQUIPMENT_CATALOG) assert.equal(resolvePageMeta(`/equipamentos/${e.slug}`).status, 200);
assert.equal(resolvePageMeta('/nao-existe').status, 404, 'Rota desconhecida deve devolver 404');
assert.equal(resolvePageMeta('/galeria').path, '/portfolio');

const html = '<html><head><title>x</title><meta name="description" content="a" /><meta property="og:title" content="a" /><meta property="og:description" content="a" /><meta property="og:url" content="a" /></head><body></body></html>';
const out = injectPageMeta(html, resolvePageMeta(`/servicos/${SERVICES_CATALOG[0].slug}`), 'https://amatec.ao');
assert.ok(out.includes(`<title>${SERVICES_CATALOG[0].seoTitle.replace(/&/g, '&amp;')}</title>`));
assert.ok(out.includes('rel="canonical"') && out.includes('og:image') && out.includes('"@type":"Service"'));
assert.ok(injectPageMeta(html, resolvePageMeta('/admin'), 'https://amatec.ao').includes('noindex'));

console.log('✓ Ponte ERP e meta por rota: testes unitários OK');
