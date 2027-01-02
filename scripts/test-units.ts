import assert from 'node:assert/strict';
import {
  bookingDocId,
  mapApplicationToCandidate,
  mapApplicationToHrRecord,
  mapApplicationToInternshipRecord,
  mapIntakeToBooking,
} from '../server/erpBridge.ts';
import {
  createSignedDocumentToken,
  detectCareerDocumentSignature,
  findDuplicateCareerApplication,
  generateApplicationCode,
  hashCandidateOtp,
  sanitizeCandidateStatusView,
  verifyCandidateOtp,
  verifySignedDocumentToken,
} from '../server/careersCrypto.ts';
import { injectPageMeta, resolvePageMeta } from '../server/seoMeta.ts';
import { SERVICES_CATALOG } from '../src/data/services.ts';
import { EQUIPMENT_CATALOG } from '../src/data/catalog.ts';
import { resolveLegacyServiceRedirectUrl } from '../src/data/serviceCategories.ts';
import { PROMOTION_FORMATS, buildSocialCaption } from '../src/data/promotions.ts';
import { buildJobPostingJsonLd, isJobPubliclyActive } from '../src/data/careers.ts';
import type { CareerApplicationRecord, JobPostingRecord, PendingServerIntake } from '../src/types/erp.ts';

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

// --- Ama Tec Carreiras: Cripto, Magic Bytes, OTP & Deduplicação ---
assert.equal(detectCareerDocumentSignature(Buffer.from('%PDF-1.7\n...'), 'application/pdf'), 'pdf');
assert.equal(
  detectCareerDocumentSignature(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'image/png'),
  'png'
);
assert.equal(
  detectCareerDocumentSignature(Buffer.from('MZfakeexe12345'), 'application/pdf'),
  null,
  'Executável falso tem de ser rejeitado'
);

const exp = Math.floor(Date.now() / 1000) + 300;
const sig = createSignedDocumentToken('cdoc_test_1', exp);
assert.equal(verifySignedDocumentToken('cdoc_test_1', exp, sig), true);
assert.equal(verifySignedDocumentToken('cdoc_test_2', exp, sig), false);
assert.equal(verifySignedDocumentToken('cdoc_test_1', Math.floor(Date.now() / 1000) - 10, sig), false);

const otpHash = hashCandidateOtp('123456', 'salt123');
assert.equal(verifyCandidateOtp('123456', 'salt123', otpHash), true);
assert.equal(verifyCandidateOtp('654321', 'salt123', otpHash), false);
assert.match(generateApplicationCode(), /^AT-CAND-\d{4}-[A-F0-9]{6}$/);

const appSample: CareerApplicationRecord = {
  id: 'cand_1',
  applicationCode: 'AT-CAND-2026-ABCDEF',
  idempotencyKey: 'idem_1',
  applicationKind: 'estagio-curricular',
  interestArea: 'Técnicos de Electrónica',
  channelSource: 'instagram',
  fullName: 'Maria João',
  email: 'maria@example.com',
  phone: '+244923000111',
  whatsapp: '+244923000111',
  province: 'Luanda',
  municipality: 'Kilamba-Kiaxi',
  educationLevel: 'Ensino Médio Técnico',
  courseOrField: 'Electrónica',
  institution: 'IMIL',
  graduationStatus: 'a-frequentar',
  noPriorExperience: true,
  experiences: [],
  technicalSkills: ['Soldadura SMD'],
  behavioralSkills: ['Pontualidade'],
  availability: 'Imediata',
  documents: [],
  applicationConsentAccepted: true,
  talentPoolConsentAccepted: false,
  status: 'Candidatura recebida',
  nextStepNote: 'Em análise',
  candidateMessages: [{ id: 'm1', message: 'Recebido', createdAtIso: new Date().toISOString(), authorLabel: 'RH' }],
  createdAtIso: new Date().toISOString(),
  updatedAtIso: new Date().toISOString(),
};

assert.ok(
  findDuplicateCareerApplication([appSample], {
    email: 'maria@example.com',
    phone: '+244923000111',
    applicationKind: 'estagio-curricular',
    interestArea: 'Técnicos de Electrónica',
  }),
  'Candidatura duplicada nos últimos 7 dias deve ser detectada'
);

const publicView = sanitizeCandidateStatusView(appSample);
assert.equal('email' in publicView, false, 'Vista pública de acompanhamento não deve expor PII');
assert.equal('documents' in publicView, false, 'Vista pública não deve expor documentos');

const erpCand = mapApplicationToCandidate(appSample);
assert.equal(erpCand.lastApplicationCode, 'AT-CAND-2026-ABCDEF');
const erpHr = mapApplicationToHrRecord(appSample, [{ docId: 'd1', kind: 'cv', originalFilename: 'cv.pdf', signedUrl: 'https://amatec.ao/doc' }]);
assert.equal(erpHr.channelSource, 'instagram');
const erpIntern = mapApplicationToInternshipRecord(appSample, []);
assert.equal(erpIntern.internshipType, 'curricular');

// --- Meta por rota & Carreiras SEO / Vaga encerrada 410 ---
const servicesMeta = resolvePageMeta('/servicos');
assert.equal(servicesMeta.status, 200);
assert.equal(servicesMeta.path, '/servicos');
assert.equal(servicesMeta.jsonLd?.['@type'], 'CollectionPage');

for (const s of SERVICES_CATALOG) {
  const m = resolvePageMeta(`/servicos/${s.slug}`);
  assert.equal(m.status, 200);
  assert.equal(m.path, '/servicos', 'Slug legado deve consolidar para canonical /servicos');
  assert.ok(resolveLegacyServiceRedirectUrl(s.slug).startsWith('/servicos#'));
}
for (const e of EQUIPMENT_CATALOG) {
  assert.equal(resolvePageMeta(`/servicos/${e.slug}`).path, '/servicos');
  assert.equal(resolvePageMeta(`/equipamentos/${e.slug}`).path, '/servicos');
  assert.ok(resolveLegacyServiceRedirectUrl(e.slug).startsWith('/servicos#'));
}
assert.equal(resolvePageMeta('/carreiras').status, 200);
assert.equal(resolvePageMeta('/carreiras/acompanhar').noindex, true);
assert.equal(resolvePageMeta('/nao-existe').status, 404, 'Rota desconhecida deve devolver 404');
assert.equal(resolvePageMeta('/galeria').path, '/portfolio');

const activeJob: JobPostingRecord = {
  id: 'j1',
  slug: 'tecnico-eletronica-2026',
  code: 'VAGA-2026-01',
  title: 'Técnico de Electrónica',
  department: 'Técnicos de Electrónica',
  opportunityType: 'emprego',
  workSchedule: 'tempo-integral',
  location: 'Luanda',
  educationLevel: 'Ensino Médio Técnico',
  experienceLevel: '1 a 3 anos',
  description: 'Diagnóstico e reparação de placas inverter.',
  responsibilities: ['Diagnóstico'],
  requirements: ['Curso técnico'],
  headcount: 1,
  closingDate: '2099-12-31',
  status: 'aberta',
  published: true,
};
const closedJob: JobPostingRecord = { ...activeJob, slug: 'vaga-antiga', status: 'encerrada' };

assert.equal(isJobPubliclyActive(activeJob), true);
assert.equal(isJobPubliclyActive(closedJob), false);
assert.equal(buildJobPostingJsonLd(activeJob)['@type'], 'JobPosting');
assert.equal(resolvePageMeta('/carreiras/vaga/tecnico-eletronica-2026', [activeJob]).status, 200);
assert.ok(resolvePageMeta('/carreiras/vaga/tecnico-eletronica-2026', [activeJob]).jsonLd);
assert.equal(resolvePageMeta('/carreiras/vaga/vaga-antiga', [closedJob]).status, 410);
assert.equal(resolvePageMeta('/carreiras/vaga/vaga-antiga', [closedJob]).noindex, true);

const html = '<html><head><title>x</title><meta name="description" content="a" /><meta property="og:title" content="a" /><meta property="og:description" content="a" /><meta property="og:url" content="a" /></head><body></body></html>';
const out = injectPageMeta(html, resolvePageMeta('/servicos'), 'https://amatec.ao');
assert.ok(out.includes(`<title>${servicesMeta.title.replace(/&/g, '&amp;')}</title>`));
assert.ok(out.includes('rel="canonical"') && out.includes('og:image') && out.includes('"@type":"CollectionPage"'));
assert.ok(injectPageMeta(html, resolvePageMeta('/admin'), 'https://amatec.ao').includes('noindex'));

// --- Promoções & Criador de Anúncios ---
assert.equal(PROMOTION_FORMATS.length, 5, 'Devem existir 5 formatos de anúncio (4:5, 1:1, 9:16, 16:9, 16:10)');
const sampleCaption = buildSocialCaption({
  title: 'Reparação de Televisores',
  subtitle: 'Diagnóstico rigoroso em Luanda.',
  highlights: ['Smart TV LED', 'Placas fonte'],
  serviceCategoryId: 'televisores-imagem',
  whatsappNumber: '+244 930 372 597',
  address: 'Golf 2, Rua dos Príncipes, Luanda',
});
assert.ok(sampleCaption.includes('Não cobramos deslocação em Luanda'));
assert.ok(sampleCaption.includes('https://amatec.ao/servicos#televisores-imagem'));

console.log('✓ Ponte ERP, Ama Tec Carreiras, Promoções e meta por rota: testes unitários OK');
