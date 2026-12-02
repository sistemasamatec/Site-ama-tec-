import type { BlogPostRecord, PortfolioItemRecord, SiteSettingsRecord } from '../types/erp';

export const AMA_TEC_INFO = {
  legalName: 'AMA TEC PRESTAÇÃO DE SERVIÇOS & COMÉRCIO GERAL (SU)',
  brandName: 'Ama Tec',
  nif: '5001399837',
  foundedYear: 2019,
  address: 'Golf 2, Rua dos Príncipes, Luanda, Angola',
  website: 'https://amatec.ao',
  email: 'geral@amatec.ao',
  whatsappPrimary: '+244 930 372 597',
  whatsappUrl: 'https://wa.me/244930372597',
  phoneSecondary: '+244 951 158 866',
  coordinates: {
    lat: -8.8758,
    lng: 13.2682,
  },
};

export const DEFAULT_SITE_SETTINGS: SiteSettingsRecord = {
  businessHoursWeekdays: 'Segunda a Sexta: 08h00 – 17h30',
  businessHoursSaturday: 'Sábado: 08h30 – 13h00',
  businessHoursSunday: 'Domingo e Feriados: Encerrado',
  whatsappNumber: '+244 930 372 597',
  phoneSecondary: '+244 951 158 866',
  email: 'geral@amatec.ao',
  address: 'Golf 2, Rua dos Príncipes, Luanda, Angola',
  announcementText: '',
  heroBadge: 'Luanda, Angola · Desde 2019 · NIF 5001399837',
  heroTitle: 'Assistência Técnica Profissional. Soluções que devolvem vida aos seus equipamentos.',
  heroSubtitle: 'Reparação, manutenção e instalação de equipamentos domésticos, comerciais e industriais.',
  ctaTitle: 'Tem um equipamento avariado? A Ama Tec está pronta para ajudar.',
  ctaSubtitle: 'Registe o seu pedido em poucos minutos com integração directa ao nosso ERP.',
  heroImageUrl: '/src/assets/images/hero_amatec_lab_1796190587336.jpg',
  aboutImageUrl: '/src/assets/images/about_amatec_workshop_1796190589840.jpg',
  catDomesticImageUrl: '/src/assets/images/cat_home_appliances_1796190587702.jpg',
  catIndustrialImageUrl: '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg',
  catElectronicsImageUrl: '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
  equipmentImagesJson: '{}',
  logoUrl: '',
  logoFooterUrl: '',
  youtubeUrl: '',
  facebookUrl: '',
  instagramUrl: '',
  tiktokUrl: '',
  linkedinUrl: '',
};

export const ANGOLA_PROVINCES = [
  'Luanda',
  'Bengo',
  'Benguela',
  'Bié',
  'Cabinda',
  'Cuando Cubango',
  'Cuanza Norte',
  'Cuanza Sul',
  'Cunene',
  'Huambo',
  'Huíla',
  'Lunda Norte',
  'Lunda Sul',
  'Malanje',
  'Moxico',
  'Namibe',
  'Uíge',
  'Zaire',
];

export const LUANDA_MUNICIPALITIES = [
  'Belas',
  'Cacuaco',
  'Cazenga',
  'Icolo e Bengo',
  'Kilamba Kiaxi',
  'Luanda',
  'Quiçama',
  'Talatona',
  'Viana',
];

export const BLOG_CATEGORIES = [
  'Dicas de manutenção',
  'Cuidados com electrodomésticos',
  'Problemas frequentes',
  'Tecnologia',
  'Informática',
  'Equipamentos industriais',
  'Segurança eléctrica',
  'Inovação',
  'Novidades Ama Tec',
] as const;

export const VIDEO_CATEGORIES = [
  'Reparações & Bancada',
  'Electrónica & Placas',
  'Equipamentos Industriais',
  'Informática & POS',
  'Dicas & Segurança',
  'Institucional Ama Tec',
] as const;

export const VIDEO_SOCIAL_PLATFORMS = [
  'YouTube',
  'Instagram',
  'TikTok',
  'Facebook',
  'LinkedIn',
] as const;

export const DEFAULT_BLOG_POSTS: BlogPostRecord[] = [
  {
    id: 'art-1',
    slug: 'protecao-eletrica-para-placas-inverter-em-luanda',
    title: 'Como proteger placas inverter contra oscilações de corrente eléctrica',
    category: 'Segurança eléctrica',
    excerpt:
      'Entenda porque as variações de tensão danificam placas electrónicas de máquinas de lavar e placas de indução e que medidas preventivas reduzem riscos.',
    content:
      'Equipamentos modernos com tecnologia inverter oferecem maior eficiência energética, mas integram módulos electrónicos sensíveis a picos de tensão e subtensões prolongadas.\n\n1. Utilize protectores de tensão dimensionados para a potência real do aparelho, evitando extensões múltiplas improvisadas em máquinas de lavar, fornos ou placas de indução.\n\n2. Verifique a existência de ligação à terra funcional no quadro eléctrico, sobretudo em equipamentos com carcaça metálica ou contacto com água.\n\n3. Em caso de corte de energia seguido de retorno instável, aguarde alguns minutos antes de religar equipamentos industriais ou electrodomésticos com compressor.\n\nSe o equipamento apresentar código de erro ou deixar de ligar após uma variação eléctrica, solicite uma avaliação técnica antes de insistir na ligação.',
    authorName: 'Equipa Técnica Ama Tec',
    imageUrl: '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg',
    published: true,
    createdAt: '2026-09-12T09:00:00Z',
    updatedAt: '2026-09-12T09:00:00Z',
  },
  {
    id: 'art-2',
    slug: 'cuidados-essenciais-maquinas-lavar-roupa',
    title: '5 cuidados simples que prolongam a vida da sua máquina de lavar roupa',
    category: 'Cuidados com electrodomésticos',
    excerpt:
      'Limpeza de filtro de drenagem, dosagem correcta de detergente e nivelamento ajudam a evitar avarias mecânicas e electrónicas comuns.',
    content:
      'Grande parte das chamadas de assistência técnica em máquinas de lavar roupa está relacionada com obstruções evitáveis ou sobrecarga mecânica.\n\n1. Limpe o filtro da bomba de drenagem mensalmente para remover moedas, botões e fibras acumuladas.\n\n2. Evite excesso de detergente: a espuma em demasia atinge sensores de nível e pode infiltrar-se em módulos eléctricos.\n\n3. Respeite o peso máximo indicado pelo fabricante para preservar os rolamentos e amortecedores do tambor.\n\n4. Confirme que os pés da máquina estão bem nivelados sobre piso firme.\n\n5. Deixe a porta entreaberta após a lavagem para arejar a borracha e prevenir odores.',
    authorName: 'Equipa Técnica Ama Tec',
    imageUrl: '/src/assets/images/cat_home_appliances_1796190587702.jpg',
    published: true,
    createdAt: '2026-10-03T10:30:00Z',
    updatedAt: '2026-10-03T10:30:00Z',
  },
  {
    id: 'art-3',
    slug: 'manutencao-preventiva-cozinhas-lavandarias-industriais',
    title: 'Porque a manutenção preventiva reduz paragens em cozinhas e lavandarias industriais',
    category: 'Equipamentos industriais',
    excerpt:
      'Em operações comerciais, uma paragem inesperada custa mais do que uma revisão programada. Veja os pontos verificados numa inspecção técnica.',
    content:
      'Restaurantes, hotéis, padarias e lavandarias industriais dependem da disponibilidade contínua de fornos combinados, lavadoras extractoras e quadros de comando.\n\nNuma inspecção preventiva periódica, a equipa técnica verifica: consumo eléctrico por fase, estado de contactores e relés térmicos, limpeza de turbinas de arrefecimento em variadores de frequência, estanquicidade de válvulas de água e vapor, e calibração de sondas térmicas.\n\nIdentificar um contactor desgastado ou uma ventilação obstruída durante uma revisão agendada evita a queima de módulos electrónicos de potência em pleno horário de serviço.',
    authorName: 'Engenharia & Operações Ama Tec',
    imageUrl: '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg',
    published: true,
    createdAt: '2026-11-01T08:15:00Z',
    updatedAt: '2026-11-01T08:15:00Z',
  },
  {
    id: 'art-4',
    slug: 'boas-praticas-equipamentos-pos-impressoras-termicas',
    title: 'Manutenção de terminais POS, balanças e impressoras térmicas no retalho',
    category: 'Informática',
    excerpt:
      'Poeira, papel inadequado e ausência de UPS comprometem caixas comerciais. Saiba como manter o ponto de venda estável.',
    content:
      'O ponto de venda (POS) reúne equipamentos electrónicos que trabalham de forma contínua durante todo o expediente comercial.\n\nUtilize sempre rolos térmicos de qualidade para evitar desgaste prematuro da cabeça de impressão e execute limpeza suave do rolete e do sensor de papel.\n\nProteja o terminal POS, a impressora térmica e a balança comercial com uma UPS devidamente dimensionada, evitando corrupção de sistema operativo e avarias nas fontes externas de 24V.',
    authorName: 'Equipa Técnica Ama Tec',
    imageUrl: '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
    published: true,
    createdAt: '2026-11-18T14:00:00Z',
    updatedAt: '2026-11-18T14:00:00Z',
  },
];

export const DEFAULT_PORTFOLIO_ITEMS: PortfolioItemRecord[] = [
  {
    id: 'pf-1',
    equipmentName: 'Placa Electrónica Inverter — Máquina de Lavar Roupa',
    brand: 'Linha Branca Doméstica',
    problemIdentified: 'Equipamento inoperacional após sobretensão eléctrica; fonte primária da placa sem tensão nos reguladores.',
    interventionExecuted: 'Diagnóstico em bancada com substituição de circuito integrado oscilador, díodo rectificador, resistência fusível e revisão de soldaduras.',
    resultSummary: 'Placa restabelecida em bancada e validada em funcionamento completo de lavagem e centrifugação.',
    serviceDate: '2026-10',
    beforeNote: 'Sem alimentação no painel frontal; estágio primário em curto.',
    afterNote: 'Tensões de 5V e 12V estabilizadas e ciclo completo testado.',
    imageUrl: '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg',
    published: true,
  },
  {
    id: 'pf-2',
    equipmentName: 'Sistema de Comando — Lavandaria Industrial',
    brand: 'Equipamento Comercial',
    problemIdentified: 'Paragem intermitente no arranque da extracção por sobreaquecimento do quadro de comando e contactor deteriorado.',
    interventionExecuted: 'Substituição de contactor de potência, limpeza técnica do variador de frequência, revisão de terminais e teste térmico em carga.',
    resultSummary: 'Equipamento devolvido à operação comercial contínua com redução da temperatura de trabalho no quadro.',
    serviceDate: '2026-11',
    beforeNote: 'Contactos carbonizados e bloqueio intermitente de arranque.',
    afterNote: 'Quadro normalizado, corrente por fase equilibrada e operação estável.',
    imageUrl: '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg',
    published: true,
  },
  {
    id: 'pf-3',
    equipmentName: 'Conjunto POS e Impressora Térmica 80mm',
    brand: 'Comércio & Retalho',
    problemIdentified: 'Impressora térmica sem corte automático e terminal POS com reinícios por falha de alimentação e sobreaquecimento.',
    interventionExecuted: 'Limpeza técnica e substituição da guilhotina da impressora, manutenção térmica do terminal POS e revisão da fonte de 24V.',
    resultSummary: 'Posto de facturação restabelecido com impressão nítida e operação contínua em balcão.',
    serviceDate: '2026-11',
    beforeNote: 'Encravamento recorrente de talões e reinícios aleatórios.',
    afterNote: 'Corte automático operacional e temperatura controlada.',
    imageUrl: '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
    published: true,
  },
];
