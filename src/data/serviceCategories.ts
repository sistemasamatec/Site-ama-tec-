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
    shortTitle: 'Televisores',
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
    title: 'Reparação de máquinas de café',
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
    legacySlugs: [],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'maquinas-cafe',
  },
  {
    id: 'maquinas-lavar-roupa',
    number: '03',
    title: 'Reparação de máquinas de lavar roupa',
    shortTitle: 'Lavar Roupa',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_washing_dryer_1798819778577.jpg',
    description:
      'Intervenção mecânica e electrónica em máquinas de lavar roupa convencionais e Inverter, ao domicílio em Luanda ou em oficina.',
    coveredEquipments: [
      'Máquinas de lavar roupa Inverter',
      'Modelos de carga frontal e superior',
      'Bombas de drenagem, rolamentos e trincos',
      'Placas electrónicas de potência e sensores',
    ],
    commonProblems: [
      'Não drena água ou apresenta código de erro',
      'Ruído forte e vibração na centrifugação',
      'O tambor não roda ou não inicia o ciclo',
      'Fugas de água pela porta ou mangueiras',
    ],
    seoTitle: 'Reparação de Máquinas de Lavar Roupa em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica especializada em máquinas de lavar roupa em Luanda. Não cobramos deslocação e apresentamos orçamento prévio.',
    legacySlugs: ['lavar-secar-roupa'],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'maquinas-lavar-roupa',
  },
  {
    id: 'maquinas-secar-roupa',
    number: '04',
    title: 'Reparação de máquinas de secar roupa',
    shortTitle: 'Secar Roupa',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_tumble_dryer_1798877107274.jpg',
    description:
      'Diagnóstico e reparação de máquinas de secar roupa de condensação, evacuação e bomba de calor com teste térmico completo.',
    coveredEquipments: [
      'Máquinas de secar por condensação',
      'Secadoras de bomba de calor',
      'Resistências, termóstatos e sensores de humidade',
      'Motores, correias, turbinas e placas de controlo',
    ],
    commonProblems: [
      'Roda mas não aquece ou demora a secar',
      'Desliga por sobreaquecimento ou dispara o disjuntor',
      'Acumulação de água ou falha no condensador',
      'Códigos de erro no visor digital',
    ],
    seoTitle: 'Reparação de Máquinas de Secar Roupa em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica para máquinas de secar roupa de condensação e bomba de calor em Luanda com orçamento antes da execução.',
    legacySlugs: [],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'maquinas-secar-roupa',
  },
  {
    id: 'maquinas-lavar-loica',
    number: '05',
    title: 'Reparação de máquinas de lavar loiça',
    shortTitle: 'Lavar Loiça',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_dishwasher_1798877106769.jpg',
    description:
      'Assistência técnica para máquinas de lavar loiça de encastre e livre instalação, incluindo bombas, resistências, válvulas e electrónica.',
    coveredEquipments: [
      'Máquinas de lavar loiça domésticas de encastre',
      'Modelos de livre instalação',
      'Bombas de circulação, esgoto e electroválvulas',
      'Módulos de comando, sensores e aquecimento',
    ],
    commonProblems: [
      'Não mete água ou não drena no final do ciclo',
      'Não aquece a água e deixa a loiça suja',
      'Fugas de água pela base ou borracha da porta',
      'Luzes a piscar e erro de segurança aqua-stop',
    ],
    seoTitle: 'Reparação de Máquinas de Lavar Loiça em Luanda | Ama Tec',
    seoDescription:
      'Reparação de máquinas de lavar loiça domésticas e de encastre em Luanda. Diagnóstico técnico sem taxa de deslocação.',
    legacySlugs: [],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'maquinas-lavar-loica',
  },
  {
    id: 'micro-ondas',
    number: '06',
    title: 'Reparação de micro-ondas',
    shortTitle: 'Micro-ondas',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_microwave_oven_1798819782121.jpg',
    description:
      'Diagnóstico seguro de circuitos de alta tensão, magnetrão, porta, teclado e placas electrónicas para micro-ondas de bancada e de encastre.',
    coveredEquipments: [
      'Micro-ondas de bancada e de encastre',
      'Micro-ondas com grill e convecção',
      'Magnetrão, transformador, díodo e condensador',
      'Membranas, teclados tácteis e placas de comando',
    ],
    commonProblems: [
      'Liga e gira o prato mas não aquece',
      'Faíscas no interior ou cheiro a queimado',
      'Dispara o disjuntor ao iniciar o aquecimento',
      'Painel táctil ou botões sem resposta',
    ],
    seoTitle: 'Reparação de Micro-ondas em Luanda | Ama Tec',
    seoDescription:
      'Reparação segura de micro-ondas domésticos e de encastre em Luanda com orçamento apresentado antes da execução.',
    legacySlugs: ['micro-ondas-fornos-fritadeiras'],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'micro-ondas',
  },
  {
    id: 'fornos-eletricos',
    number: '07',
    title: 'Reparação de fornos eléctricos',
    shortTitle: 'Fornos Eléctricos',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_electric_oven_1798877107845.jpg',
    description:
      'Assistência técnica para fornos eléctricos de encastre e de bancada: resistências, termóstatos, ventilação de convecção e módulos digitais.',
    coveredEquipments: [
      'Fornos eléctricos de encastre',
      'Fornos de bancada e multifunções',
      'Resistências superiores, inferiores e circulares',
      'Termóstatos, selectores e placas digitais',
    ],
    commonProblems: [
      'Não aquece ou aquece apenas de um lado',
      'Temperatura desregulada ou sobreaquecimento',
      'Dispara o diferencial ao ligar a resistência',
      'Ventoinha de arrefecimento ou visor avariados',
    ],
    seoTitle: 'Reparação de Fornos Eléctricos em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica e reparação de fornos eléctricos de encastre e bancada em Luanda. Não cobramos deslocação.',
    legacySlugs: [],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'fornos-eletricos',
  },
  {
    id: 'air-fryer',
    number: '08',
    title: 'Conserto de fritadeiras eléctricas (Air Fryer)',
    shortTitle: 'Air Fryer',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/assets/aistudio/IMG-20240822-WA0021_991418c0.jpg',
    imageFit: 'contain',
    description:
      'Reparação especializada de fritadeiras eléctricas (Air Fryer) digitais e analógicas em Luanda: aquecimento, sensores térmicos e placas de controlo.',
    coveredEquipments: [
      'Air Fryer digitais e de painel táctil',
      'Air Fryer analógicas de cesto único ou duplo',
      'Resistências, fusíveis térmicos e termóstatos',
      'Placas electrónicas, ventoinhas e sensores de cesto',
    ],
    commonProblems: [
      'Não liga ou apaga sozinha durante o uso',
      'Ventoinha funciona mas não aquece os alimentos',
      'Painel táctil bloqueado ou erros no visor',
      'Cabo, ficha ou contacto de segurança danificado',
    ],
    seoTitle: 'Conserto de Air Fryer (Fritadeiras Eléctricas) em Luanda | Ama Tec',
    seoDescription:
      'Conserto e manutenção de fritadeiras eléctricas (Air Fryer) em Luanda. Não cobramos deslocação — orçamento antes da execução.',
    legacySlugs: [],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'air-fryer',
  },
  {
    id: 'fogoes-eletricos-gas',
    number: '09',
    title: 'Reparação de fogões eléctricos e a gás',
    shortTitle: 'Fogões Eléctricos e Gás',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_gas_stove_1798877107667.jpg',
    description:
      'Manutenção e reparação de fogões eléctricos, a gás e mistos, incluindo ignição electrónica, termopares, resistências e cablagem de potência.',
    coveredEquipments: [
      'Fogões eléctricos, a gás e mistos',
      'Sistemas de ignição electrónica e velas',
      'Termopares, queimadores e comutadores',
      'Fornos integrados e ligações eléctricas de potência',
    ],
    commonProblems: [
      'Isqueiro electrónico não produz faísca',
      'Chama apaga após soltar o botão',
      'Disco eléctrico não aquece ou sobreaquece',
      'Fuga de corrente ou cablagem queimada',
    ],
    seoTitle: 'Reparação de Fogões Eléctricos e a Gás em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica segura para fogões eléctricos, a gás e mistos em Luanda com diagnóstico prévio pela Ama Tec.',
    legacySlugs: [],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'fogoes-eletricos-gas',
  },
  {
    id: 'placas-inducao',
    number: '10',
    title: 'Reparação de placas de indução e vitrocerâmica',
    shortTitle: 'Placas de Indução',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_induction_cooktop_1798877108988.jpg',
    description:
      'Diagnóstico em bancada para placas de indução e vitrocerâmica ao nível de componente: módulos IGBT, fontes, bobinas e sensores tácteis.',
    coveredEquipments: [
      'Placas de indução de encastre',
      'Placas vitrocerâmicas e eléctricas',
      'Placas de potência, ponte rectificadora e IGBTs',
      'Painéis tácteis, bobinas e sensores de temperatura',
    ],
    commonProblems: [
      'Não detecta panelas ou exibe código de erro',
      'Um ou mais bicos deixaram de aquecer',
      'Dispara o disjuntor logo ao ligar à corrente',
      'Teclado táctil não responde ao toque',
    ],
    seoTitle: 'Reparação de Placas de Indução em Luanda | Ama Tec',
    seoDescription:
      'Reparação electrónica de placas de indução e vitrocerâmica em Luanda com orçamento apresentado antes da execução.',
    legacySlugs: [],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'placas-inducao',
  },
  {
    id: 'liquidificadores',
    number: '11',
    title: 'Reparação de liquidificadores e processadores',
    shortTitle: 'Liquidificadores',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_blender_1798877108247.jpg',
    description:
      'Assistência técnica para liquidificadores domésticos e profissionais, incluindo motores, acoplamentos, selectores de velocidade e placas.',
    coveredEquipments: [
      'Liquidificadores domésticos de jarro',
      'Liquidificadores profissionais de bar e pastelaria',
      'Processadores de alimentos e batedeiras',
      'Motores, escovas, acoplamentos e placas',
    ],
    commonProblems: [
      'Motor não arranca ou cheira a queimado',
      'Acoplamento gasto ou lâmina não gira',
      'Velocidades falham ou botão partido',
      'Fugas pela base do jarro ou ruído excessivo',
    ],
    seoTitle: 'Reparação de Liquidificadores em Luanda | Ama Tec',
    seoDescription:
      'Reparação de liquidificadores domésticos e profissionais, processadores e pequenos motores em Luanda.',
    legacySlugs: [],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'liquidificadores',
  },
  {
    id: 'ferros-engomar',
    number: '12',
    title: 'Reparação de ferros e estações de engomar',
    shortTitle: 'Ferros de Engomar',
    group: 'domestica',
    groupLabel: 'Assistência doméstica',
    imageUrl: '/src/assets/images/svc_steam_iron_1798877108240.jpg',
    description:
      'Diagnóstico e reparação de ferros a vapor, estações de caldeira e ferros verticais com teste de segurança térmica e isolamento eléctrico.',
    coveredEquipments: [
      'Ferros de engomar a vapor domésticos',
      'Estações de engomar com caldeira',
      'Resistências, termóstatos e fusíveis térmicos',
      'Bombas de vapor, electroválvulas e cabos',
    ],
    commonProblems: [
      'Não aquece ou dispara o disjuntor',
      'Não deita vapor ou liberta água pela base',
      'Cabo partido ou mau contacto intermitente',
      'Botão de vapor ou placa electrónica sem resposta',
    ],
    seoTitle: 'Reparação de Ferros de Engomar em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica para ferros a vapor e estações de engomar com caldeira em Luanda. Diagnóstico seguro pela Ama Tec.',
    legacySlugs: [],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'ferros-engomar',
  },
  {
    id: 'exaustores',
    number: '13',
    title: 'Reparação de exaustores de cozinha',
    shortTitle: 'Exaustores',
    group: 'domestica',
    groupLabel: 'Assistência doméstica e comercial',
    imageUrl: '/src/assets/images/svc_range_hood_1798877108746.jpg',
    description:
      'Assistência técnica para exaustores residenciais e comerciais: motores de extracção, turbinas, iluminação LED, filtros e placas de comando.',
    coveredEquipments: [
      'Exaustores de parede, ilha e encastre',
      'Exaustores de cozinha comercial',
      'Motores, condensadores e turbinas',
      'Placas de velocidade, botões e iluminação',
    ],
    commonProblems: [
      'Motor fraco, bloqueado ou com ruído anormal',
      'Não liga ou só funciona numa velocidade',
      'Luzes queimadas ou painel táctil avariado',
      'Acumulação de gordura a afectar o circuito',
    ],
    seoTitle: 'Reparação de Exaustores em Luanda | Ama Tec',
    seoDescription:
      'Reparação de exaustores domésticos e comerciais em Luanda: motores, turbinas e placas de velocidade.',
    legacySlugs: ['exaustores-cozinha'],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'exaustores',
  },
  {
    id: 'cozinha-industrial',
    number: '14',
    title: 'Reparação de equipamentos de cozinha industrial',
    shortTitle: 'Cozinha Industrial',
    group: 'industrial',
    groupLabel: 'Assistência comercial e industrial',
    imageUrl: '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg',
    description:
      'Manutenção preventiva e reparação para restaurantes, hotéis, padarias e cantinas: fornos industriais, fogões de grande porte e bancadas de cocção.',
    coveredEquipments: [
      'Fornos industriais e de convecção',
      'Fogões industriais e chapas profissionais',
      'Contactores, resistências e relés trifásicos',
      'Controlos térmicos e quadros de comando',
    ],
    commonProblems: [
      'Fornos profissionais com temperatura instável',
      'Falha em contactores, resistências ou queimadores',
      'Curto-circuitos provocados por gordura e calor',
      'Paragens em horário crítico de serviço',
    ],
    seoTitle: 'Reparação de Cozinha Industrial em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica para fornos e fogões industriais em restaurantes, hotéis e cantinas em Luanda.',
    legacySlugs: ['fornos-industriais', 'fogoes-industriais'],
    defaultBookingService: 'assistencia-industrial',
    defaultBookingEquipment: 'cozinha-industrial',
  },
  {
    id: 'aspiradores',
    number: '15',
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
    legacySlugs: [],
    defaultBookingService: 'reparacao-electrodomesticos',
    defaultBookingEquipment: 'aspiradores',
  },
  {
    id: 'equipamentos-ginasio',
    number: '16',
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
    number: '17',
    title: 'Reparação de placas e equipamentos electrónicos',
    shortTitle: 'Placas Electrónicas',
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
    id: 'computadores',
    number: '18',
    title: 'Reparação de computadores e portáteis',
    shortTitle: 'Computadores',
    group: 'comercial',
    groupLabel: 'Informática e comércio',
    imageUrl: '/src/assets/images/svc_computers_1798877125800.jpg',
    description:
      'Diagnóstico de hardware e electrónica para computadores de secretária e portáteis utilizados em empresas, escritórios e residências.',
    coveredEquipments: [
      'Portáteis empresariais e domésticos',
      'Computadores de secretária (desktops)',
      'Placas-mãe, fontes de alimentação e ecrãs',
      'Armazenamento SSD, memória e arrefecimento',
    ],
    commonProblems: [
      'Computador não liga ou desliga por sobreaquecimento',
      'Ecrã escuro, linhas ou falha de carregamento',
      'Lentidão crítica e erro de arranque do sistema',
      'Danos em portas de carregamento ou teclado',
    ],
    seoTitle: 'Reparação de Computadores e Portáteis em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica para computadores de secretária e portáteis em Luanda com diagnóstico em laboratório.',
    legacySlugs: ['informatica-comercial', 'computadores-impressoras-ups'],
    defaultBookingService: 'informatica-comercial',
    defaultBookingEquipment: 'computadores',
  },
  {
    id: 'impressoras-termicas',
    number: '19',
    title: 'Reparação de impressoras e periféricos',
    shortTitle: 'Impressoras',
    group: 'comercial',
    groupLabel: 'Informática e comércio',
    imageUrl: '/src/assets/images/svc_thermal_printer_1798877127881.jpg',
    description:
      'Manutenção e reparação de impressoras térmicas de talões, impressoras de escritório e periféricos comerciais de utilização diária.',
    coveredEquipments: [
      'Impressoras térmicas de facturação e talões',
      'Impressoras jacto de tinta e laser de escritório',
      'Leitores de códigos de barras e periféricos',
      'Cabeças de impressão, rolos, fontes e portas USB/rede',
    ],
    commonProblems: [
      'Impressão falhada, branca ou com risco vertical',
      'Papel encravado ou falha no cortador automático',
      'Sem comunicação com o computador ou sistema POS',
      'Não liga por falha na fonte ou placa lógica',
    ],
    seoTitle: 'Reparação de Impressoras Térmicas e Periféricos em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica para impressoras térmicas, jacto de tinta, laser e periféricos comerciais em Luanda.',
    legacySlugs: ['perifericos', 'leitores'],
    defaultBookingService: 'informatica-comercial',
    defaultBookingEquipment: 'impressoras-termicas',
  },
  {
    id: 'balancas',
    number: '20',
    title: 'Reparação e calibração de balanças electrónicas',
    shortTitle: 'Balanças',
    group: 'comercial',
    groupLabel: 'Informática e comércio',
    imageUrl: '/src/assets/images/svc_commercial_scale_1798877126199.jpg',
    description:
      'Assistência técnica e calibração de balanças comerciais, etiquetadoras e industriais para supermercados, talhos, farmácias e armazéns.',
    coveredEquipments: [
      'Balanças digitais de balcão e etiquetadoras',
      'Balanças plataforma e de armazém',
      'Células de carga, visores e teclados',
      'Baterias internas e placas de pesagem',
    ],
    commonProblems: [
      'Peso instável ou valores descalibrados',
      'Visor apagado ou segmentos em falta',
      'Bateria não segura carga durante cortes de energia',
      'Impressora de etiquetas encravada ou sem resposta',
    ],
    seoTitle: 'Reparação de Balanças Electrónicas em Luanda | Ama Tec',
    seoDescription:
      'Reparação e calibração de balanças digitais comerciais e etiquetadoras em Luanda pela Ama Tec.',
    legacySlugs: [],
    defaultBookingService: 'informatica-comercial',
    defaultBookingEquipment: 'balancas',
  },
  {
    id: 'equipamentos-pos',
    number: '21',
    title: 'Reparação de terminais POS e caixas',
    shortTitle: 'Terminais POS',
    group: 'comercial',
    groupLabel: 'Informática e comércio',
    imageUrl: '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
    description:
      'Continuidade operacional para lojas, farmácias e restaurantes com reparação de terminais POS tácteis, gavetas de dinheiro e leitores.',
    coveredEquipments: [
      'Terminais POS tácteis e all-in-one',
      'Monitores secundários de cliente',
      'Gavetas de dinheiro e fontes de alimentação',
      'Integração com impressoras e leitores comerciais',
    ],
    commonProblems: [
      'Ecrã táctil descalibrado ou sem resposta',
      'Terminal não arranca ou reinicia continuamente',
      'Falha em portas serie, USB ou rede Ethernet',
      'Avaria eléctrica por picos de tensão',
    ],
    seoTitle: 'Reparação de Terminais POS em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica rápida para terminais POS, gavetas de caixa e equipamentos de loja em Luanda.',
    legacySlugs: [],
    defaultBookingService: 'informatica-comercial',
    defaultBookingEquipment: 'equipamentos-pos',
  },
  {
    id: 'ups',
    number: '22',
    title: 'Reparação de UPS e sistemas de alimentação',
    shortTitle: 'UPS e Energia',
    group: 'comercial',
    groupLabel: 'Informática e comércio',
    imageUrl: '/src/assets/images/svc_ups_power_1798877126559.jpg',
    description:
      'Diagnóstico, substituição de bancos de baterias e reparação de placas inversoras de UPS monofásicas e trifásicas para escritórios e comércio.',
    coveredEquipments: [
      'UPS domésticas, de escritório e servidores',
      'Estabilizadores de tensão e inversores',
      'Substituição e teste de bancos de baterias',
      'Placas carregadoras e circuitos de comutação',
    ],
    commonProblems: [
      'Não segura carga durante falhas de energia',
      'Alarme sonoro contínuo ou indicador de avaria',
      'Baterias inchadas ou descarregamento rápido',
      'Saída sem tensão ou relé colado',
    ],
    seoTitle: 'Reparação de UPS e Estabilizadores em Luanda | Ama Tec',
    seoDescription:
      'Reparação de UPS, troca de baterias e diagnóstico de estabilizadores de tensão em Luanda.',
    legacySlugs: [],
    defaultBookingService: 'informatica-comercial',
  },
  {
    id: 'instalacoes-eletricas',
    number: '23',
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
    legacySlugs: ['instalacao-equipamentos'],
    defaultBookingService: 'instalacoes-eletricas',
  },
  {
    id: 'lavandaria-industrial',
    number: '24',
    title: 'Reparação de equipamentos de lavandaria industrial',
    shortTitle: 'Lavandaria Industrial',
    group: 'industrial',
    groupLabel: 'Assistência industrial',
    imageUrl: '/src/assets/images/svc_industrial_laundry_1798877126678.jpg',
    description:
      'Assistência técnica para hotéis, hospitais e lavandarias comerciais: lavadoras-extratoras, secadoras industriais e quadros de comando.',
    coveredEquipments: [
      'Máquinas de lavar industriais (lavadoras-extratoras)',
      'Secadoras industriais de grande capacidade',
      'Inversores de frequência, contactores e placas',
      'Válvulas pneumáticas, sensores e resistências',
    ],
    commonProblems: [
      'Paragem por erro de inversor ou sobreaquecimento',
      'Desequilíbrio, ruído forte ou vibração no tambor',
      'Falha no aquecimento de água ou ar quente',
      'Curto-circuitos ou falhas no quadro trifásico',
    ],
    seoTitle: 'Reparação de Lavandaria Industrial em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica especializada em lavadoras e secadoras industriais em Luanda para hotéis e lavandarias.',
    legacySlugs: ['maquinas-lavar-industrial', 'secadoras-industriais'],
    defaultBookingService: 'assistencia-industrial',
    defaultBookingEquipment: 'lavandaria-industrial',
  },
  {
    id: 'equipamentos-jardim',
    number: '25',
    title: 'Reparação de equipamentos eléctricos de jardim',
    shortTitle: 'Equipamentos de Jardim',
    group: 'domestica',
    groupLabel: 'Assistência doméstica e comercial',
    imageUrl: '/src/assets/images/svc_garden_equipment_1798877126744.jpg',
    description:
      'Manutenção e reparação de corta-relvas eléctricos, aparadores, corta-sebes e sopradores com foco em motores, baterias e segurança.',
    coveredEquipments: [
      'Corta-relvas eléctricos e a bateria',
      'Corta-sebes, aparadores e roçadoras eléctricas',
      'Sopradores e carregadores de bateria',
      'Motores, gatilhos, cabos e protecções',
    ],
    commonProblems: [
      'Motor não arranca ou perde potência sob esforço',
      'Bateria não carrega ou reduz rapidamente a autonomia',
      'Gatilho de segurança ou interruptor danificado',
      'Sobreaquecimento e desgaste de rolamentos',
    ],
    seoTitle: 'Reparação de Equipamentos de Jardim em Luanda | Ama Tec',
    seoDescription:
      'Assistência técnica para corta-relvas, corta-sebes e máquinas eléctricas de jardim em Luanda.',
    legacySlugs: [],
    defaultBookingService: 'manutencao-correctiva',
    defaultBookingEquipment: 'equipamentos-jardim',
  },
  {
    id: 'lava-carros',
    number: '26',
    title: 'Reparação de máquinas de lavagem automóvel',
    shortTitle: 'Lavagem Automóvel',
    group: 'industrial',
    groupLabel: 'Assistência comercial e industrial',
    imageUrl: '/src/assets/images/svc_pressure_washer_1798877127580.jpg',
    description:
      'Assistência técnica para lavadoras de alta pressão e equipamentos eléctricos de estação de lavagem automóvel com intervenção rápida.',
    coveredEquipments: [
      'Lavadoras de alta pressão comerciais e industriais',
      'Aspiradores profissionais de estação',
      'Motores eléctricos, pressostatos e caixas de arranque',
      'Quadros eléctricos, contactores e cabos',
    ],
    commonProblems: [
      'Perda de pressão ou motor arranca sem bombear',
      'Pressostato não desliga ao soltar a pistola',
      'Disjuntor ou protector térmico a disparar',
      'Falha eléctrica por humidade na caixa de comando',
    ],
    seoTitle: 'Reparação de Máquinas de Lavagem Automóvel em Luanda | Ama Tec',
    seoDescription:
      'Manutenção e reparação de lavadoras de alta pressão e equipamentos de lava-carros em Luanda.',
    legacySlugs: [],
    defaultBookingService: 'assistencia-industrial',
    defaultBookingEquipment: 'lava-carros',
  },
  {
    id: 'manutencao-geral',
    number: '27',
    title: 'Manutenção preventiva e correctiva de equipamentos',
    shortTitle: 'Manutenção Geral',
    group: 'industrial',
    groupLabel: 'Prevenção e continuidade',
    imageUrl: '/src/assets/images/hero_amatec_lab_1796190587336.jpg',
    description:
      'Planos de manutenção preventiva e intervenção correctiva para reduzir paragens inesperadas e prolongar a vida útil de equipamentos residenciais e empresariais.',
    coveredEquipments: [
      'Planos de revisão periódica para empresas e condomínios',
      'Parques de electrodomésticos e equipamentos comerciais',
      'Inspecção técnica preventiva e testes de segurança',
      'Histórico de intervenções registado no Ama Tec 365',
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
  if (clean === 'domestica' || clean === 'domesticos') return 'maquinas-lavar-roupa';
  if (clean === 'comercial' || clean === 'eletronica-informatica') return 'computadores';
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
      'Todos os serviços da Ama Tec em Luanda organizados em abas individuais com link próprio: televisores, máquinas de café, lavar e secar roupa, lavar loiça, micro-ondas, fornos eléctricos, Air Fryer, fogões, placas de indução, liquidificadores, ferros de engomar, exaustores, cozinha industrial, aspiradores, ginásio, placas electrónicas, computadores, impressoras, balanças, POS, UPS, instalações eléctricas, lavandaria industrial, jardim, lava-carros e manutenção.',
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
