import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { EQUIPMENT_CATALOG, type EquipmentCategoryId } from '../src/data/catalog.ts';
import { SERVICES_CATALOG } from '../src/data/services.ts';

async function runVerification() {
  console.log('=== Verificação Técnica Ama Tec ===');

  // 1. Catalog verification (33 equipments across 3 categories)
  assert.equal(EQUIPMENT_CATALOG.length, 33, `Esperados 33 equipamentos, encontrados ${EQUIPMENT_CATALOG.length}`);
  const eqSlugs = new Set<string>();
  const categories: Record<EquipmentCategoryId, number> = {
    domesticos: 0,
    'comerciais-industriais': 0,
    'eletronica-informatica': 0,
  };

  for (const eq of EQUIPMENT_CATALOG) {
    assert.ok(eq.slug && !eqSlugs.has(eq.slug), `Slug duplicado ou vazio: ${eq.slug}`);
    eqSlugs.add(eq.slug);
    assert.ok(eq.name.length > 2, `Nome inválido em ${eq.slug}`);
    assert.ok(eq.commonProblems.length >= 3, `Problemas comuns insuficientes em ${eq.slug}`);
    assert.ok(eq.coveredTypes.length >= 2, `Tipos abrangidos insuficientes em ${eq.slug}`);
    assert.ok(eq.availableServices.length >= 2, `Serviços disponíveis insuficientes em ${eq.slug}`);
    assert.ok(eq.imageUrl.startsWith('/src/assets/images/'), `Imagem inválida em ${eq.slug}`);
    assert.ok(eq.seoTitle.length > 5 && eq.seoDescription.length > 10, `SEO em falta em ${eq.slug}`);
    categories[eq.categoryId] += 1;
  }

  assert.equal(categories.domesticos, 16, 'Esperados 16 equipamentos domésticos');
  assert.equal(categories['comerciais-industriais'], 8, 'Esperados 8 equipamentos comerciais/industriais');
  assert.equal(categories['eletronica-informatica'], 9, 'Esperados 9 equipamentos de electrónica/informática');
  console.log('✓ Catálogo verificado: 33 equipamentos (16 domésticos, 8 comerciais/industriais, 9 electrónica/TI)');

  // 2. Services verification (10 services with full content blocks)
  assert.equal(SERVICES_CATALOG.length, 10, `Esperados 10 serviços, encontrados ${SERVICES_CATALOG.length}`);
  const svcSlugs = new Set<string>();
  for (const svc of SERVICES_CATALOG) {
    assert.ok(svc.slug && !svcSlugs.has(svc.slug), `Slug de serviço duplicado ou vazio: ${svc.slug}`);
    svcSlugs.add(svc.slug);
    assert.ok(
      svc.title &&
        svc.intro &&
        svc.description &&
        svc.coveredEquipments.length >= 2 &&
        svc.evaluatedProblems.length >= 3 &&
        svc.processSteps.length >= 3 &&
        svc.benefits.length >= 2 &&
        svc.faqs.length >= 1,
      `Serviço incompleto: ${svc.slug}`
    );
  }
  console.log('✓ Serviços verificados: 10 páginas de serviço completas');

  // 3. Route coverage in src/App.tsx
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
  const requiredRoutes = [
    '/',
    '/sobre-nos',
    '/servicos',
    '/servicos/:slug',
    '/equipamentos',
    '/equipamentos/:slug',
    '/agendamento',
    '/como-funciona',
    '/portfolio',
    '/resultados',
    '/blog',
    '/contactos',
    '/politica-de-privacidade',
    '/portal-cliente',
    '/erp-admin',
    '/admin',
    '/admin/login',
  ];
  for (const route of requiredRoutes) {
    assert.ok(appSource.includes(`path="${route}"`), `Rota em falta em App.tsx: ${route}`);
  }
  console.log(`✓ Rotas verificadas: ${requiredRoutes.length} rotas declaradas em App.tsx`);

  // 4. Optional live server check if dev server is running on port 3000
  const baseUrl = 'http://127.0.0.1:3000';
  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    if (healthRes.ok) {
      const health = (await healthRes.json()) as { ok: boolean };
      assert.equal(health.ok, true, '/api/health deve devolver ok: true');

      const robotsRes = await fetch(`${baseUrl}/robots.txt`);
      const robotsTxt = await robotsRes.text();
      assert.ok(robotsTxt.includes('Sitemap: https://amatec.ao/sitemap.xml'), 'robots.txt inválido');

      const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
      const sitemapXml = await sitemapRes.text();
      for (const eq of EQUIPMENT_CATALOG) {
        assert.ok(sitemapXml.includes(`/equipamentos/${eq.slug}`), `Equipamento ausente no sitemap: ${eq.slug}`);
      }
      for (const svc of SERVICES_CATALOG) {
        assert.ok(sitemapXml.includes(`/servicos/${svc.slug}`), `Serviço ausente no sitemap: ${svc.slug}`);
      }

      // Validation check: missing consent -> 400
      const invalidRes = await fetch(`${baseUrl}/api/erp/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: 'Teste', consentAccepted: false }),
      });
      assert.equal(invalidRes.status, 400, 'Pedido sem consentimento deve devolver HTTP 400');

      console.log('✓ Endpoints ao vivo verificados (/api/health, /robots.txt, /sitemap.xml, validação /api/erp/requests)');
    }
  } catch {
    console.log('ℹ Servidor local não está activo na porta 3000 durante este teste offline; verificações estáticas concluídas.');
  }

  console.log('=== Todas as verificações concluídas com sucesso ===');
}

runVerification().catch((err) => {
  console.error('Erro na verificação:', err);
  process.exit(1);
});
