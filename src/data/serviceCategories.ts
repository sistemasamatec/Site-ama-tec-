export type ServiceGroupId = 'domestica' | 'comercial' | 'industrial' | 'instalacoes';

export interface UnifiedServiceCategory {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  group: ServiceGroupId;
  groupLabel: string;
  imageUrl: string;
  imageFit?: 'cover' | 'contain';
  description: string;
  coveredEquipments: string[];
  commonProblems: string[];
  seoTitle: string;
  seoDescription: string;
  legacySlugs: string[];
  defaultBookingService?: string;
  defaultBookingEquipment?: string;
}

export const SERVICE_GROUPS: { id: ServiceGroupId; label: string }[] = [
  { id: 'domestica', label: 'Doméstica' },
  { id: 'comercial', label: 'Comercial' },
  { id: 'industrial', label: 'Industrial' },
  { id: 'instalacoes', label: 'Instalações' },
];

export const UNIFIED_SERVICE_CATEGORIES: UnifiedServiceCategory[] = [
  {
    id: 'televisores-imagem',
    number: '01',
    title: 'Reparação de televisores e equipamentos de imagem',
    shortTitle: 'Televisores e Imagem',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_tv_repair_1798819779160.jpg',
    description:
      'Diagnóstico em bancada e reparação electrónica de televisores LED, Smart TV, QLED, OLED e monitores de grande formato com orçamento prévio.',
    coveredEquipments: [
      'Smart TV LED e UHD',
      'Televisores QLED e OLED',
      'Monitores profissionais',
      'Placas fonte, T-Con e barras LED',
    ],
    commonProblems: [
      'Não liga ou pisca o indicador de standby',
      'Imagem escura com som normal',
      'Desligamentos após oscilações de corrente',
      'Falha em entradas HDMI ou reinício contínuo',
    ],
    seoTitle: 'Reparação de Televisores e Equipamentos de Imagem em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica de televisores LED, Smart TV, QLED e placas de alimentação em Luanda. Diagnóstico rigoroso e sem taxa de deslocação.',
    legacySlugs: ['televisores'],
    defaultBookingService: 'assistencia-eletronica',
    defaultBookingEquipment: 'televisores',
  },
  {
    id: 'maquinas-cafe',
    number: '02',
    title: 'Reparação de máquinas de café e acessórios',
    shortTitle: 'Máquinas de Café',
    group: 'comercial',
    groupLabel: 'Assistência comercial e doméstica',
    imageUrl: '/assets/aistudio/IMG-20260622-WA0035_482249f5.jpg',
    imageFit: 'contain',
    description:
      'Manutenção, descalcificação técnica e reparação de máquinas de café domésticas e profissionais de pastelaria, restaurantes e escritórios.',
    coveredEquipments: [
      'Máquinas de café expresso profissionais',
      'Máquinas automáticas e de cápsulas',
      'Moinhos de café e vaporizadores',
      'Bombas, válvulas, caldeiras e placas',
    ],
    commonProblems: [
      'Não aquece ou perde pressão na extracção',
      'Fugas de água ou entupimentos internos',
      'Falhas no moinho ou sensores de temperatura',
      'Erros electrónicos no painel de controlo',
    ],
    seoTitle: 'Reparação de Máquinas de Café em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica e manutenção de máquinas de café domésticas e profissionais em Luanda. Avaliação transparente pela Ama Tec.',
    legacySlugs: ['maquinas-cafe'],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'maquinas-cafe',
  },
  {
    id: 'lavar-secar-roupa',
    number: '03',
    title: 'Reparação de máquinas de lavar e secar roupa',
    shortTitle: 'Lavar e Secar Roupa',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_washing_dryer_1798819778577.jpg',
    description:
      'Intervenção mecânica e electrónica em máquinas de lavar roupa, máquinas de secar e máquinas de lavar loiça, ao domicílio em Luanda ou em oficina.',
    coveredEquipments: [
      'Máquinas de lavar roupa Inverter',
      'Máquinas de secar (condensação e bomba de calor)',
      'Máquinas de lavar loiça',
      'Bombas, rolamentos, trincos e placas de potência',
    ],
    commonProblems: [
      'Não drena água ou apresenta código de erro',
      'Ruído forte e vibração na centrifugação',
      'Não aquece ou o tambor não roda',
      'Fugas de água pela porta ou mangueiras',
    ],
    seoTitle: 'Reparação de Máquinas de Lavar e Secar Roupa em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica especializada em máquinas de lavar e secar roupa e lavar loiça em Luanda. Não cobramos deslocação.',
    legacySlugs: ['maquinas-lavar-roupa', 'maquinas-secar-roupa', 'maquinas-lavar-loica'],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'maquinas-lavar-roupa',
  },
  {
    id: 'micro-ondas-fornos-fritadeiras',
    number: '04',
    title: 'Reparação de micro-ondas, fornos e fritadeiras eléctricas',
    shortTitle: 'Micro-ondas, Fornos e Fritadeiras',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_microwave_oven_1798819782121.jpg',
    description:
      'Verificação de circuitos de aquecimento, segurança eléctrica e módulos de comando para pequenos e médios equipamentos de cozinha residencial.',
    coveredEquipments: [
      'Micro-ondas e fornos eléctricos',
      'Fritadeiras eléctricas (Air Fryer)',
      'Fogões eléctricos, a gás e placas de indução',
      'Liquidificadores e ferros de engomar',
    ],
    commonProblems: [
      'Liga mas não aquece os alimentos',
      'Desliga por sobreaquecimento ou dispara o disjuntor',
      'Teclado ou painel táctil sem resposta',
      'Resistências, termóstatos ou sensores avariados',
    ],
    seoTitle: 'Reparação de Micro-ondas, Fornos e Fritadeiras em Luanda | Ama Tec',
    seoDescription:
      'Reparação segura de micro-ondas, fornos eléctricos, placas de indução e air fryer em Luanda com orçamento antes da execução.',
    legacySlugs: [
      'micro-ondas',
      'fornos-eletricos',
      'fogoes-eletricos-gas',
      'placas-inducao',
      'air-fryer',
      'liquidificadores',
      'ferros-engomar',
    ],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'micro-ondas',
  },
  {
    id: 'exaustores-cozinha',
    number: '05',
    title: 'Reparação de exaustores e equipamentos de cozinha',
    shortTitle: 'Exaustores e Cozinha',
    group: 'comercial',
    groupLabel: 'Assistência doméstica e comercial',
    imageUrl: '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg',
    description:
      'Assistência técnica para exaustores residenciais e equipamentos de cozinha profissional utilizados em restaurantes, hotéis, padarias e cantinas.',
    coveredEquipments: [
      'Exaustores domésticos e industriais',
      'Fornos industriais e de convecção',
      'Fogões industriais e bancadas de cocção',
      'Turbinas, motores, relés e controlos térmicos',
    ],
    commonProblems: [
      'Motor do exaustor fraco, bloqueado ou ruidoso',
      'Fornos profissionais com controlo de temperatura instável',
      'Falha em contactores, resistências ou queimadores',
      'Curto-circuitos provocados por gordura e calor',
    ],
    seoTitle: 'Reparação de Exaustores e Cozinhas Industriais em Luanda | Ama Tec',
    seoDescription:
      'Manutenção e reparação de exaustores, fornos e fogões industriais em Luanda para restaurantes, hotéis e empresas.',
    legacySlugs: ['exaustores', 'cozinha-industrial', 'fornos-industriais', 'fogoes-industriais'],
    defaultBookingService: 'assistencia-industrial',
    defaultBookingEquipment: 'cozinha-industrial',
  },
  {
    id: 'aspiradores',
    number: '06',
    title: 'Reparação de aspiradores',
    shortTitle: 'Aspiradores',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_vacuum_cleaner_1798819782014.jpg',
    description:
      'Diagnóstico e recuperação de aspiradores domésticos e comerciais, incluindo motores de sucção, baterias, placas electrónicas e vedantes.',
    coveredEquipments: [
      'Aspiradores sem saco e ciclónicos',
      'Aspiradores verticais sem fios',
      'Aspiradores industriais de pó e líquidos',
      'Motores, enroladores de cabo e placas de controlo',
    ],
    commonProblems: [
      'Perda de sucção ou ruído anormal do motor',
      'Não carrega ou autonomia reduzida da bateria',
      'Não liga ou desliga após poucos segundos',
      'Botões, gatilho ou placa electrónica danificados',
    ],
    seoTitle: 'Reparação de Aspiradores em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica para aspiradores domésticos, verticais e industriais em Luanda. Diagnóstico rigoroso pela Ama Tec.',
    legacySlugs: ['aspiradores'],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'aspiradores',
  },
  {
    id: 'equipamentos-ginasio',
    number: '07',
    title: 'Reparação de equipamentos de ginásio',
    shortTitle: 'Equipamentos de Ginásio',
    group: 'comercial',
    groupLabel: 'Assistência doméstica e comercial',
    imageUrl: '/src/assets/images/svc_gym_equipment_1798819781104.jpg',
    description:
      'Diagnóstico electrónico e electromecânico de passadeiras e máquinas de cardio para residências, condomínios, hotéis e ginásios em Luanda.',
    coveredEquipments: [
      'Passadeiras / esteiras eléctricas',
      'Bicicletas ergométricas e elípticas',
      'Placas controladoras e inversores de motor',
      'Consolas digitais, sensores de velocidade e inclinação',
    ],
    commonProblems: [
      'Passadeira para repentinamente ou mostra erro no visor',
      'Motor perde força ou cheira a sobreaquecimento',
      'Consola sem alimentação ou teclas sem resposta',
      'Falhas no sistema de inclinação e lubrificação',
    ],
    seoTitle: 'Reparação de Equipamentos de Ginásio em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica electrónica para passadeiras eléctricas, bicicletas ergométricas e consolas de ginásio em Luanda.',
    legacySlugs: [],
    defaultBookingService: 'manutencao-correctiva',
  },
  {
    id: 'equipamentos-eletronicos',
    number: '08',
    title: 'Reparação de equipamentos electrónicos',
    shortTitle: 'Equipamentos Electrónicos',
    group: 'industrial',
    groupLabel: 'Laboratório electrónico',
    imageUrl: '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg',
    description:
      'Intervenção especializada em laboratório ao nível de componente para placas electrónicas, módulos de comando e circuitos de controlo industrial.',
    coveredEquipments: [
      'Placas electrónicas domésticas e industriais',
      'Módulos de comando e painéis de controlo',
      'Fontes de alimentação comutadas e inversores',
      'Sistemas electrónicos de automação',
    ],
    commonProblems: [
      'Componentes queimados por picos de tensão eléctrica',
      'Curto-circuitos, trilhas oxidadas ou solda fria',
      'Falhas intermitentes em relés, sensores e ICs',
      'Sistemas que deixam de comunicar ou inicializar',
    ],
    seoTitle: 'Reparação de Equipamentos e Placas Electrónicas em Luanda | Ama Tec',
    seoDescription:
      'Laboratório técnico de electrónica e reparação de placas ao nível de componente em Luanda. Diagnóstico com instrumentação profissional.',
    legacySlugs: [
      'assistencia-eletronica',
      'reparacao-placas-eletronicas',
      'placas-eletronicas',
      'modulos-comando',
      'sistemas-eletronicos',
      'eletronica-industrial',
      'sistemas-comando',
    ],
    defaultBookingService: 'reparacao-placas-eletronicas',
    defaultBookingEquipment: 'placas-eletronicas',
  },
  {
    id: 'computadores-impressoras-ups',
    number: '09',
    title: 'Reparação de computadores, impressoras e UPS',
    shortTitle: 'Computadores, Impressoras e UPS',
    group: 'comercial',
    groupLabel: 'Informática e comércio',
    imageUrl: '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
    description:
      'Continuidade operacional para lojas, farmácias, escritórios e supermercados com assistência em equipamentos informáticos, POS, balanças e UPS.',
    coveredEquipments: [
      'Computadores de secretária e portáteis',
      'Impressoras térmicas e periféricos',
      'Balanças electrónicas e leitores comerciais',
      'Terminais POS e UPS / sistemas de alimentação',
    ],
    commonProblems: [
      'Computador lento, sem imagem ou falha de arranque',
      'Impressora térmica encravada ou sem comunicação',
      'UPS não segura carga ou apresenta alarme contínuo',
      'Balança descalibrada ou terminal POS avariado',
    ],
    seoTitle: 'Reparação de Computadores, Impressoras, POS e UPS em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica informática e comercial em Luanda: computadores, impressoras térmicas, balanças, POS e UPS.',
    legacySlugs: [
      'informatica-comercial',
      'computadores',
      'perifericos',
      'impressoras-termicas',
      'balancas',
      'leitores',
      'equipamentos-pos',
    ],
    defaultBookingService: 'informatica-comercial',
    defaultBookingEquipment: 'computadores',
  },
  {
    id: 'instalacoes-eletricas',
    number: '10',
    title: 'Instalações eléctricas',
    shortTitle: 'Instalações Eléctricas',
    group: 'instalacoes',
    groupLabel: 'Instalações e segurança',
    imageUrl: '/src/assets/images/about_amatec_workshop_1796190589840.jpg',
    description:
      'Execução e revisão de instalações eléctricas, montagem e configuração de equipamentos com protecções adequadas e testes de funcionamento.',
    coveredEquipments: [
      'Quadros eléctricos, disjuntores e diferenciais',
      'Protecções contra picos de tensão',
      'Alimentação dedicada para equipamentos de potência',
      'Montagem, configuração e testes finais',
    ],
    commonProblems: [
      'Disjuntores a disparar frequentemente em carga',
      'Oscilações ou quedas de tensão nos equipamentos',
      'Necessidade de linha dedicada para novos aparelhos',
      'Ligações eléctricas antigas sem protecção de terra',
    ],
    seoTitle: 'Instalações Eléctricas e Montagem de Equipamentos em Luanda | Ama Tec',
    seoDescription:
      'Instalações eléctricas seguras, revisão de quadros e instalação técnica de equipamentos domésticos e comerciais em Luanda.',
    legacySlugs: ['instalacoes-eletricas', 'instalacao-equipamentos'],
    defaultBookingService: 'instalacoes-eletricas',
  },
  {
    id: 'manutencao-geral',
    number: '11',
    title: 'Manutenção de equipamentos domésticos, comerciais e industriais',
    shortTitle: 'Manutenção Geral',
    group: 'industrial',
    groupLabel: 'Prevenção e continuidade',
    imageUrl: '/src/assets/images/hero_amatec_lab_1796190587336.jpg',
    description:
      'Planos de manutenção preventiva e intervenção correctiva para reduzir paragens inesperadas e prolongar a vida útil de equipamentos residenciais e empresariais.',
    coveredEquipments: [
      'Lavandaria industrial (lavadoras e secadoras)',
      'Equipamentos de jardim e lavagem automóvel',
      'Electrodomésticos e parques empresariais',
      'Inspecções periódicas e relatórios no ERP',
    ],
    commonProblems: [
      'Paragens imprevistas de equipamentos essenciais',
      'Desgaste acelerado por falta de revisão técnica',
      'Necessidade de acompanhamento histórico por equipamento',
      'Avarias recorrentes em unidades comerciais ou industriais',
    ],
    seoTitle: 'Manutenção Preventiva e Correctiva em Luanda | Ama Tec',
    seoDescription:
      'Manutenção preventiva e correctiva de equipamentos domésticos, comerciais e industriais em Luanda com registo no Ama Tec 365.',
    legacySlugs: [
      'reparacao-electrodomesticos',
      'manutencao-preventiva',
      'manutencao-correctiva',
      'assistencia-industrial',
      'lavandaria-industrial',
      'maquinas-lavar-industrial',
      'secadoras-industriais',
      'equipamentos-jardim',
      'lava-carros',
    ],
    defaultBookingService: 'manutencao-preventiva',
  },
];

const SLUG_TO_CATEGORY_ID: Record<string, string> = {};
for (const cat of UNIFIED_SERVICE_CATEGORIES) {
  SLUG_TO_CATEGORY_ID[cat.id] = cat.id;
  for (const legacySlug of cat.legacySlugs) {
    SLUG_TO_CATEGORY_ID[legacySlug] = cat.id;
  }
}

export function resolveLegacyServiceCategoryId(slug?: string | null): string | null {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase();
  if (SLUG_TO_CATEGORY_ID[clean]) return SLUG_TO_CATEGORY_ID[clean];
  // Backwards-compatible mapping for old ?area= or ?categoria= parameters
  if (clean === 'domestica' || clean === 'domesticos') return 'lavar-secar-roupa';
  if (clean === 'comercial' || clean === 'eletronica-informatica') return 'computadores-impressoras-ups';
  if (clean === 'industrial' || clean === 'comerciais-industriais') return 'equipamentos-eletronicos';
  if (clean === 'instalacoes' || clean === 'instalacao') return 'instalacoes-eletricas';
  if (clean === 'manutencao') return 'manutencao-geral';
  return null;
}

export function resolveLegacyServiceRedirectUrl(slug?: string | null): string {
  const catId = resolveLegacyServiceCategoryId(slug);
  return catId ? `/servicos#${catId}` : '/servicos';
}

export function buildServicesJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Serviços de Assistência Técnica — Ama Tec Luanda',
    url: 'https://amatec.ao/servicos',
    description:
      'Todos os serviços da Ama Tec em Luanda organizados numa única página: reparação de televisores, máquinas de café, lavar e secar, micro-ondas, exaustores, aspiradores, ginásio, electrónica, informática/UPS, instalações eléctricas e manutenção.',
    inLanguage: 'pt-AO',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: UNIFIED_SERVICE_CATEGORIES.length,
      itemListElement: UNIFIED_SERVICE_CATEGORIES.map((cat, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `https://amatec.ao/servicos#${cat.id}`,
        item: {
          '@type': 'Service',
          name: cat.title,
          description: cat.seoDescription,
          areaServed: [
            { '@type': 'City', name: 'Luanda' },
            { '@type': 'Country', name: 'Angola' },
          ],
          provider: {
            '@type': 'LocalBusiness',
            name: 'Ama Tec',
            url: 'https://amatec.ao',
            telephone: '+244930372597',
          },
        },
      })),
    },
  };
}
