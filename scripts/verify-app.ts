import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { EQUIPMENT_CATALOG, type EquipmentCategoryId } from '../src/data/catalog.ts';
import { SERVICES_CATALOG } from '../src/data/services.ts';
import { UNIFIED_SERVICE_CATEGORIES, resolveLegacyServiceRedirectUrl } from '../src/data/serviceCategories.ts';
import { CAREER_AREAS } from '../src/data/careers.ts';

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
  console.log('✓ Serviços verificados: 10 registos base ERP completos');

  // 2b. Unified /servicos architecture (27 individual service tabs, unique photos, full legacy mapping)
  assert.equal(UNIFIED_SERVICE_CATEGORIES.length, 27, `Esperadas 27 categorias individuais, encontradas ${UNIFIED_SERVICE_CATEGORIES.length}`);
  const seenCatIds = new Set<string>();
  const seenCatImages = new Set<string>();
  for (const cat of UNIFIED_SERVICE_CATEGORIES) {
    assert.ok(cat.id && !seenCatIds.has(cat.id), `ID de categoria duplicado ou vazio: ${cat.id}`);
    seenCatIds.add(cat.id);
    assert.ok(
      cat.imageUrl.startsWith('/src/assets/images/') || cat.imageUrl.startsWith('/assets/aistudio/'),
      `Imagem inválida em ${cat.id}`
    );
    assert.ok(!seenCatImages.has(cat.imageUrl), `Imagem duplicada em ${cat.id}: ${cat.imageUrl}`);
    seenCatImages.add(cat.imageUrl);
    const relPath = cat.imageUrl.replace(/^\/+/, '');
    const imgPath = cat.imageUrl.startsWith('/assets/')
      ? path.resolve(process.cwd(), 'public', relPath)
      : path.resolve(process.cwd(), relPath);
    assert.ok(fs.existsSync(imgPath), `Ficheiro de imagem ausente em disco: ${cat.imageUrl}`);
    assert.ok(cat.coveredEquipments.length >= 3, `Equipamentos insuficientes em ${cat.id}`);
    assert.ok(cat.seoTitle.length > 10 && cat.seoDescription.length > 20, `SEO em falta em ${cat.id}`);
  }
  for (const s of SERVICES_CATALOG) {
    assert.ok(resolveLegacyServiceRedirectUrl(s.slug).startsWith('/servicos#'), `Serviço legado sem mapeamento: ${s.slug}`);
  }
  for (const e of EQUIPMENT_CATALOG) {
    assert.ok(resolveLegacyServiceRedirectUrl(e.slug).startsWith('/servicos#'), `Equipamento legado sem mapeamento: ${e.slug}`);
  }
  console.log('✓ Área /servicos verificada: 27 abas individuais, 27 fotos únicas e 100% dos slugs legados mapeados');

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
    '/galeria',
    '/resultados',
    '/blog',
    '/contactos',
    '/faq',
    '/politica-de-privacidade',
    '/cookies',
    '/portal-cliente',
    '/carreiras',
    '/carreiras/quem-somos',
    '/carreiras/vagas',
    '/carreiras/vaga/:slug',
    '/carreiras/estagios',
    '/carreiras/candidatura',
    '/carreiras/candidatura/:slug',
    '/carreiras/acompanhar',
    '/gestao-amatec',
    '/gestão-amatec',
  ];
  for (const route of requiredRoutes) {
    assert.ok(appSource.includes(`path="${route}"`), `Rota em falta em App.tsx: ${route}`);
  }
  console.log(`✓ Rotas verificadas: ${requiredRoutes.length} rotas declaradas em App.tsx`);

  // 4. Exhaustive static link integrity check across src/
  const srcFiles: string[] = [];
  const walkSrc = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walkSrc(full);
      } else if (/\.(ts|tsx)$/.test(entry.name)) {
        srcFiles.push(full);
      }
    }
  };
  walkSrc(path.resolve(process.cwd(), 'src'));

  const staticAllowedRoutes = new Set(requiredRoutes.filter((r) => !r.includes(':')));
  let checkedStaticLinks = 0;

  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    // Check zero javascript:/vbscript: hrefs
    assert.ok(!/href\s*=\s*["']\s*(javascript|vbscript):/i.test(content), `Href inseguro encontrado em ${file}`);

    // Match static to="/..." attributes and literal { to: '/...' } route entries
    const toMatches = [
      ...content.matchAll(/\bto\s*=\s*["']([^"']+)["']/g),
      ...content.matchAll(/\bto\s*:\s*["']([^"']+)["']/g),
    ];
    for (const m of toMatches) {
      const rawTarget = m[1];
      if (!rawTarget.startsWith('/')) continue;
      const pathname = rawTarget.split('?')[0].split('#')[0] || '/';
      checkedStaticLinks += 1;

      if (pathname.startsWith('/servicos/')) {
        assert.ok(
          file.endsWith('navServices.ts') ||
            file.endsWith('EquipmentDetailPage.tsx') ||
            file.endsWith('ServiceDetailPage.tsx'),
          `Ligação interna profunda /servicos/:slug não permitida (${rawTarget}) em ${file}`
        );
      } else if (pathname.startsWith('/equipamentos/')) {
        assert.ok(false, `Ligação interna legada /equipamentos/:slug não permitida (${rawTarget}) em ${file}`);
      } else if (pathname.startsWith('/blog/')) {
        assert.ok(pathname.length > '/blog/'.length, `Ligação de artigo inválida (${rawTarget}) em ${file}`);
      } else if (pathname.startsWith('/carreiras/vaga/')) {
        assert.ok(pathname.length > '/carreiras/vaga/'.length, `Ligação de vaga inválida (${rawTarget}) em ${file}`);
      } else if (pathname.startsWith('/carreiras/candidatura/')) {
        assert.ok(pathname.length > '/carreiras/candidatura/'.length, `Ligação de candidatura inválida (${rawTarget}) em ${file}`);
      } else {
        assert.ok(
          staticAllowedRoutes.has(pathname),
          `Rota interna não registada em App.tsx: ${rawTarget} (em ${file})`
        );
      }
    }
  }
  assert.equal(CAREER_AREAS.length, 12, 'Esperadas 12 áreas profissionais oficiais na Ama Tec Carreiras');
  console.log(`✓ Integridade de links validada: ${checkedStaticLinks} referências internas verificadas em src/`);

  // 5. YouTube & Google Maps parser validation
  const {
    extractYouTubeVideoId,
    getYouTubeEmbedUrl,
    parseGoogleMapsUrl,
    safeGoogleMapsHref,
    buildGoogleMapsDirectionsUrl,
  } = await import('../src/lib/mediaHelpers.ts');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('javascript:alert(1)'), null);
  assert.equal(extractYouTubeVideoId('https://evil.example.com/watch?v=dQw4w9WgXcQ'), null);
  assert.ok(getYouTubeEmbedUrl('dQw4w9WgXcQ').startsWith('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'));

  const gmPlace = parseGoogleMapsUrl('https://www.google.com/maps/place/Ama+Tec+Luanda/@-8.8758,13.2682,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d-8.8759!4d13.2683');
  assert.equal(gmPlace.valid, true);
  assert.deepEqual(gmPlace.coordinates, { lat: -8.8759, lng: 13.2683 });
  assert.equal(gmPlace.placeLabel, 'Ama Tec Luanda');
  assert.equal(safeGoogleMapsHref('https://maps.app.goo.gl/abc123XYZ') !== null, true);
  assert.equal(safeGoogleMapsHref('https://evil.example.com/maps/@-8.87,13.26'), null);
  assert.equal(safeGoogleMapsHref('javascript:alert(1)'), null);
  assert.ok(
    buildGoogleMapsDirectionsUrl({ coordinates: { lat: -8.8758, lng: 13.2682 } }).includes('destination=-8.8758,13.2682')
  );
  console.log('✓ Validadores de links YouTube e Google Maps verificados');

  // 6. Optional live server check if dev server is running on port 3000
  const baseUrl = 'http://127.0.0.1:3000';
  let healthRes: Response | null = null;
  try {
    healthRes = await fetch(`${baseUrl}/api/health`);
  } catch {
    console.log('ℹ Servidor local não está activo na porta 3000 durante este teste offline; verificações estáticas concluídas.');
  }

  if (healthRes && healthRes.ok) {
    const health = (await healthRes.json()) as { ok: boolean };
    assert.equal(health.ok, true, '/api/health deve devolver ok: true');

    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    const robotsTxt = await robotsRes.text();
    assert.ok(/^Sitemap:\s+https?:\/\/.+\/sitemap\.xml$/m.test(robotsTxt), 'robots.txt inválido');

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    const sitemapXml = await sitemapRes.text();
    for (const route of ['/portfolio', '/cookies', '/contactos', '/faq', '/blog', '/agendamento', '/carreiras', '/carreiras/vagas', '/carreiras/estagios']) {
      assert.ok(sitemapXml.includes(route), `Rota ausente no sitemap: ${route}`);
    }
    assert.ok(sitemapXml.includes('/servicos</loc>'), 'Rota canónica /servicos ausente no sitemap');
    assert.ok(!sitemapXml.includes('/servicos/'), 'sitemap.xml não deve conter subpáginas antigas /servicos/:slug');
    assert.ok(!sitemapXml.includes('/equipamentos'), 'sitemap.xml não deve conter rotas antigas /equipamentos');
    assert.ok(robotsTxt.includes('Disallow: /carreiras/acompanhar'), 'robots.txt deve proteger /carreiras/acompanhar');

    // Verify real HTTP 301 redirects for legacy URLs
    const redirectChecks: Array<[string, string]> = [
      ['/servicos/televisores', '/servicos#televisores-imagem'],
      ['/servicos/reparacao-electrodomesticos', '/servicos#manutencao-geral'],
      ['/servicos/air-fryer', '/servicos#air-fryer'],
      ['/servicos/micro-ondas', '/servicos#micro-ondas'],
      ['/servicos/fornos-eletricos', '/servicos#fornos-eletricos'],
      ['/servicos/maquinas-secar-roupa', '/servicos#maquinas-secar-roupa'],
      ['/servicos/maquinas-lavar-loica', '/servicos#maquinas-lavar-loica'],
      ['/servicos/ups', '/servicos#ups'],
      ['/equipamentos', '/servicos'],
      ['/equipamentos/balancas', '/servicos#balancas'],
    ];
    for (const [fromPath, expectedLocation] of redirectChecks) {
      const r = await fetch(`${baseUrl}${fromPath}`, { redirect: 'manual' });
      assert.equal(r.status, 301, `${fromPath} deve devolver HTTP 301 (recebeu ${r.status})`);
      assert.equal(
        r.headers.get('location'),
        expectedLocation,
        `${fromPath} deve redireccionar para ${expectedLocation} (recebeu ${r.headers.get('location')})`
      );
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

  console.log('=== Todas as verificações concluídas com sucesso ===');
}

runVerification().catch((err) => {
  console.error('Erro na verificação:', err);
  process.exit(1);
});
