export interface ServicePageData {
  slug: string;
  number: string;
  title: string;
  shortTitle: string;
  intro: string;
  description: string;
  defaultBannerImageUrl: string;
  defaultVideoCategories: string[];
  matchKeywords: string[];
  coveredEquipments: string[];
  relatedEquipmentSlugs: string[];
  evaluatedProblems: string[];
  processSteps: string[];
  benefits: string[];
  faqs: { question: string; answer: string }[];
  seoTitle: string;
  seoDescription: string;
}

export const SERVICES_CATALOG: ServicePageData[] = [
  {
    slug: 'reparacao-electrodomesticos',
    number: '01',
    title: 'Reparação de electrodomésticos',
    shortTitle: 'Reparação',
    intro: 'Assistência técnica rigorosa para recuperar electrodomésticos domésticos com segurança e transparência.',
    description:
      'Avaliamos avarias eléctricas, electrónicas e mecânicas em máquinas de lavar, secadoras, fogões, fornos, micro-ondas, televisores e pequenos aparelhos. Todo o trabalho inicia com diagnóstico técnico e só avança após aprovação do orçamento pelo cliente.',
    defaultBannerImageUrl: '/src/assets/images/cat_home_appliances_1796190587702.jpg',
    defaultVideoCategories: ['Reparações & Bancada', 'Dicas & Segurança'],
    matchKeywords: ['electrodomést', 'lavar', 'secar', 'loiça', 'fogão', 'forno', 'micro-ondas', 'televisor', 'tv', 'indução'],
    coveredEquipments: ['Televisores', 'Máquinas de lavar roupa', 'Máquinas de secar e loiça', 'Micro-ondas, fornos, fogões e placas de indução'],
    relatedEquipmentSlugs: ['televisores', 'maquinas-lavar-roupa', 'micro-ondas', 'placas-inducao'],
    evaluatedProblems: [
      'Falha total de arranque após picos de energia',
      'Códigos de erro electrónicos e bloqueios de ciclo',
      'Problemas de aquecimento, drenagem ou centrifugação',
      'Ruídos anormais, fugas de água e falhas de comandos',
    ],
    processSteps: [
      'Registo do pedido online ou via equipa de atendimento',
      'Avaliação técnica em oficina ou ao domicílio',
      'Apresentação de orçamento claro antes da execução',
      'Execução da reparação e testes finais de funcionamento',
    ],
    benefits: [
      'Diagnóstico técnico objectivo sem falsas promessas',
      'Orçamento apresentado antes de qualquer intervenção',
      'Acompanhamento de estado directamente no Portal do Cliente',
    ],
    faqs: [
      {
        question: 'Todos os modelos têm reparação garantida?',
        answer: 'Não. A viabilidade e disponibilidade de peças são confirmadas apenas após a avaliação técnica do equipamento.',
      },
      {
        question: 'Atendem ao domicílio em Luanda?',
        answer: 'Sim. Equipamentos de grande porte podem ser avaliados ao domicílio, enquanto placas e aparelhos portáteis são analisados na nossa oficina no Golf 2.',
      },
    ],
    seoTitle: 'Reparação de Electrodomésticos em Luanda | Ama Tec',
    seoDescription: 'Reparação de máquinas de lavar, televisores, fogões, micro-ondas e placas de indução em Luanda com orçamento prévio.',
  },
  {
    slug: 'manutencao-preventiva',
    number: '02',
    title: 'Manutenção preventiva',
    shortTitle: 'Manutenção preventiva',
    intro: 'Reduza paragens inesperadas e prolongue a vida útil dos equipamentos da sua casa ou empresa.',
    description:
      'A manutenção preventiva programa inspecções técnicas periódicas, limpeza interna, verificação de isolamento eléctrico, aperto de ligações, calibração de sensores e substituição antecipada de peças de desgaste.',
    defaultBannerImageUrl: '/src/assets/images/about_amatec_workshop_1796190589840.jpg',
    defaultVideoCategories: ['Dicas & Segurança', 'Equipamentos Industriais'],
    matchKeywords: ['preventiv', 'limpeza', 'calibra', 'inspec', 'revisão', 'manutenção'],
    coveredEquipments: ['Cozinhas e lavandarias industriais', 'Equipamentos POS e informáticos', 'Sistemas de comando e electrodomésticos de uso intensivo'],
    relatedEquipmentSlugs: ['cozinha-industrial', 'lavandaria-industrial', 'computadores', 'equipamentos-pos'],
    evaluatedProblems: [
      'Sobreaquecimento por acumulação de poeiras e gorduras',
      'Desgaste prematuro de rolamentos, correias e vedações',
      'Oxidação de contactos eléctricos em ambientes húmidos',
    ],
    processSteps: [
      'Levantamento dos equipamentos abrangidos',
      'Definição de periodicidade e plano de visita',
      'Execução de checklist técnica e relatório de condição',
      'Recomendação preventiva de peças críticas',
    ],
    benefits: [
      'Menor risco de paragem em horários de maior movimento',
      'Previsibilidade de custos operacionais para empresas',
      'Maior eficiência energética e segurança eléctrica',
    ],
    faqs: [
      {
        question: 'A manutenção preventiva destina-se apenas a empresas?',
        answer: 'Atendemos tanto empresas, restaurantes, hotéis e instituições como clientes particulares com equipamentos de uso frequente.',
      },
    ],
    seoTitle: 'Manutenção Preventiva de Equipamentos em Luanda | Ama Tec',
    seoDescription: 'Planos de manutenção preventiva para empresas, restaurantes, lavandarias e residências em Luanda.',
  },
  {
    slug: 'manutencao-correctiva',
    number: '03',
    title: 'Manutenção correctiva',
    shortTitle: 'Manutenção correctiva',
    intro: 'Resposta técnica estruturada quando um equipamento avaria e precisa de voltar a operar em segurança.',
    description:
      'Realizamos intervenções correctivas planeadas ou urgentes para repor a operacionalidade de equipamentos domésticos, comerciais e industriais, identificando não só o sintoma mas a causa raiz da avaria.',
    defaultBannerImageUrl: '/src/assets/images/hero_amatec_lab_1796190587336.jpg',
    defaultVideoCategories: ['Reparações & Bancada', 'Equipamentos Industriais'],
    matchKeywords: ['correctiv', 'avaria', 'bomba', 'motor', 'forno', 'lavadora', 'balança'],
    coveredEquipments: ['Fornos e fogões industriais', 'Lavadoras industriais', 'Sistemas POS e balanças', 'Electrodomésticos residenciais'],
    relatedEquipmentSlugs: ['fornos-industriais', 'maquinas-lavar-industrial', 'balancas', 'fogoes-eletricos-gas'],
    evaluatedProblems: [
      'Paragem súbita de equipamento produtivo',
      'Componentes de potência ou aquecimento danificados',
      'Falhas mecânicas em bombas, motores e transmissões',
    ],
    processSteps: [
      'Abertura de pedido de assistência com descrição da avaria',
      'Triagem técnica e atribuição de técnico especialista',
      'Diagnóstico, aprovação de orçamento e intervenção',
      'Registo histórico na Ordem de Serviço do ERP',
    ],
    benefits: [
      'Identificação da causa raiz para evitar reincidência',
      'Comunicação clara em cada etapa do atendimento',
      'Histórico técnico completo por equipamento',
    ],
    faqs: [
      {
        question: 'Quanto tempo demora uma manutenção correctiva?',
        answer: 'Depende da complexidade da avaria e da disponibilidade do componente. Informamos o prazo estimado junto com o orçamento.',
      },
    ],
    seoTitle: 'Manutenção Correctiva em Luanda | Ama Tec',
    seoDescription: 'Intervenções de manutenção correctiva para equipamentos comerciais, industriais e domésticos em Luanda.',
  },
  {
    slug: 'instalacao-equipamentos',
    number: '04',
    title: 'Instalação de equipamentos',
    shortTitle: 'Instalação',
    intro: 'Instalação técnica correcta desde o primeiro dia para evitar avarias precoces e riscos eléctricos.',
    description:
      'Uma percentagem significativa das avarias resulta de ligações eléctricas sem protecção, nivelamento deficiente ou pressão hidráulica inadequada. A Ama Tec executa a instalação técnica e testes iniciais.',
    defaultBannerImageUrl: '/src/assets/images/cat_home_appliances_1796190587702.jpg',
    defaultVideoCategories: ['Dicas & Segurança', 'Reparações & Bancada'],
    matchKeywords: ['instalação', 'montagem', 'exaustor', 'placa de indução', 'nivelamento'],
    coveredEquipments: ['Placas de indução e fornos', 'Máquinas de lavar roupa e loiça', 'Exaustores', 'Equipamentos comerciais e POS'],
    relatedEquipmentSlugs: ['placas-inducao', 'fornos-eletricos', 'exaustores', 'equipamentos-pos'],
    evaluatedProblems: [
      'Dimensionamento inadequado de cabos e disjuntores',
      'Falta de ligação à terra ou protecção contra sobretensões',
      'Fugas em ligações hidráulicas e condutas mal vedadas',
    ],
    processSteps: [
      'Verificação prévia do ponto eléctrico/hidráulico',
      'Instalação mecânica, nivelamento e ligações',
      'Ensaio operacional em carga e instruções de uso seguro',
    ],
    benefits: [
      'Redução de falhas por má instalação',
      'Conformidade e segurança na ligação eléctrica e a gás',
      'Registo do equipamento no histórico do cliente',
    ],
    faqs: [
      {
        question: 'Fazem instalação para novos escritórios ou restaurantes?',
        answer: 'Sim, prestamos apoio técnico a empresas e particulares na instalação de equipamentos novos ou relocalizados.',
      },
    ],
    seoTitle: 'Instalação Técnica de Equipamentos em Luanda | Ama Tec',
    seoDescription: 'Instalação profissional de electrodomésticos, placas de indução, exaustores e sistemas comerciais em Luanda.',
  },
  {
    slug: 'assistencia-eletronica',
    number: '05',
    title: 'Assistência electrónica',
    shortTitle: 'Electrónica',
    intro: 'Laboratório técnico equipado para diagnóstico electrónico preciso de equipamentos modernos.',
    description:
      'Equipamentos actuais dependem de electrónica digital e de potência sensível a variações da rede. Na Ama Tec realizamos medição com osciloscópio, análise térmica e recuperação de circuitos.',
    defaultBannerImageUrl: '/src/assets/images/hero_amatec_lab_1796190587336.jpg',
    defaultVideoCategories: ['Electrónica & Placas', 'Reparações & Bancada'],
    matchKeywords: ['electrónic', 'circuito', 'fonte', 'osciloscópio', 'estabilizador', 'sinal'],
    coveredEquipments: ['Televisores', 'Sistemas electrónicos de controlo', 'Estabilizadores e fontes', 'Electrónica comercial'],
    relatedEquipmentSlugs: ['sistemas-eletronicos', 'televisores', 'perifericos', 'impressoras-termicas'],
    evaluatedProblems: [
      'Surtos eléctricos e falhas na etapa primária de alimentação',
      'Reinícios aleatórios e falhas intermitentes a quente',
      'Perda de sinal entre sensores e unidades centrais',
    ],
    processSteps: [
      'Recepção em oficina ou recolha programada',
      'Análise de circuito e medições instrumentais',
      'Orçamento detalhado e reparação em bancada',
      'Teste prolongado em carga antes da devolução',
    ],
    benefits: [
      'Alternativa económica à substituição completa do equipamento',
      'Bancada anti-estática e instrumentação dedicada',
      'Transparência sobre viabilidade técnica',
    ],
    faqs: [
      {
        question: 'Posso enviar fotografias da avaria antes de levar o equipamento?',
        answer: 'Sim. No formulário de agendamento pode anexar fotografias do equipamento e descrever o sintoma para agilizar a triagem.',
      },
    ],
    seoTitle: 'Assistência Electrónica Especializada em Luanda | Ama Tec',
    seoDescription: 'Assistência electrónica em laboratório equipado no Golf 2, Luanda. Diagnóstico e reparação pela Ama Tec.',
  },
  {
    slug: 'reparacao-placas-eletronicas',
    number: '06',
    title: 'Reparação de placas electrónicas',
    shortTitle: 'Placas electrónicas',
    intro: 'Recuperação técnica ao nível de componente para placas electrónicas domésticas e industriais.',
    description:
      'Quando uma placa electrónica avaria, a substituição integral pode ser dispendiosa ou indisponível no mercado local. O nosso laboratório analisa trilhas, fontes chaveadas, drivers IGBT, relés e microcontroladores para avaliar a recuperação.',
    defaultBannerImageUrl: '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg',
    defaultVideoCategories: ['Electrónica & Placas', 'Reparações & Bancada'],
    matchKeywords: ['placa', 'pcb', 'inverter', 'smd', 'igbt', 'módulo', 'solda', 'microcontrolador'],
    coveredEquipments: ['Placas inverter de máquinas de lavar e ar condicionado', 'Placas de placas de indução', 'Módulos de comando e placas industriais'],
    relatedEquipmentSlugs: ['placas-eletronicas', 'modulos-comando', 'placas-inducao', 'eletronica-industrial'],
    evaluatedProblems: [
      'Curto-circuito em módulos de potência e fontes internas',
      'Corrosão por humidade ou insectos em pistas de cobre',
      'Componentes SMD queimados ou condensadores esgotados',
    ],
    processSteps: [
      'Inspecção visual microscópica e limpeza ultrassónica/técnica',
      'Medição de impedâncias e tensões secundárias',
      'Substituição de componentes defeituosos e reconstrução de pistas',
      'Teste funcional simulado ou em equipamento',
    ],
    benefits: [
      'Poupança significativa face à importação de placa nova',
      'Redução do tempo de imobilização do equipamento',
      'Avaliação honesta quando o microcontrolador está irrecuperável',
    ],
    faqs: [
      {
        question: 'Preciso levar o equipamento inteiro ou apenas a placa?',
        answer: 'Para placas de electrodomésticos ou máquinas industriais, muitas vezes basta trazer a placa após orientação prévia da nossa equipa técnica.',
      },
    ],
    seoTitle: 'Reparação de Placas Electrónicas em Luanda | Ama Tec',
    seoDescription: 'Reparação de placas electrónicas SMD, inverter e módulos de potência em Luanda pela Ama Tec.',
  },
  {
    slug: 'sistemas-comando',
    number: '07',
    title: 'Sistemas de comando',
    shortTitle: 'Sistemas de comando',
    intro: 'Diagnóstico e manutenção de painéis de comando, relés, contactores e lógica de controlo.',
    description:
      'Asseguramos o funcionamento fiável de sistemas de comando de máquinas comerciais e industriais, corrigindo falhas de accionamento, intertravamentos de segurança e sensores.',
    defaultBannerImageUrl: '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
    defaultVideoCategories: ['Electrónica & Placas', 'Equipamentos Industriais'],
    matchKeywords: ['comando', 'contactor', 'relé', 'sensor', 'controlo', 'quadro'],
    coveredEquipments: ['Sistemas de comando e controlo', 'Módulos de comando', 'Quadros de máquinas de lavandaria e cozinha'],
    relatedEquipmentSlugs: ['sistemas-comando', 'modulos-comando', 'lavandaria-industrial'],
    evaluatedProblems: [
      'Máquina não recebe ordem de arranque',
      'Falha intermitente de contactores, relés ou temporizadores',
      'Sensores de porta, nível ou temperatura descalibrados',
    ],
    processSteps: [
      'Levantamento do circuito de comando e protecções',
      'Testes de continuidade, tensão de comando e actuação',
      'Substituição de elementos desgastados e organização da cablagem',
    ],
    benefits: [
      'Maior segurança para os operadores',
      'Redução de paragens intermitentes difíceis de localizar',
      'Documentação clara das alterações efectuadas',
    ],
    faqs: [
      {
        question: 'Trabalham com quadros antigos sem esquema eléctrico?',
        answer: 'Sim, fazemos levantamento ponto a ponto dos circuitos de comando durante a avaliação técnica.',
      },
    ],
    seoTitle: 'Sistemas de Comando e Controlo em Luanda | Ama Tec',
    seoDescription: 'Diagnóstico e reparação de sistemas de comando para equipamentos comerciais e industriais em Luanda.',
  },
  {
    slug: 'assistencia-industrial',
    number: '08',
    title: 'Assistência industrial',
    shortTitle: 'Equipamentos industriais',
    intro: 'Suporte técnico dedicado para unidades industriais, hotelaria, saúde e restauração.',
    description:
      'Equipamentos industriais exigem resposta técnica disciplinada, conhecimento de potência trifásica, automação e mecânica robusta. Acompanhamos clientes empresariais desde o diagnóstico no local até à Ordem de Serviço concluída.',
    defaultBannerImageUrl: '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg',
    defaultVideoCategories: ['Equipamentos Industriais', 'Reparações & Bancada'],
    matchKeywords: ['industrial', 'trifásic', 'cozinha', 'lavandaria', 'inversor', 'hotel', 'padaria'],
    coveredEquipments: ['Cozinha industrial', 'Fornos e fogões industriais', 'Lavandaria e secadoras industriais', 'Electrónica industrial'],
    relatedEquipmentSlugs: ['cozinha-industrial', 'fornos-industriais', 'maquinas-lavar-industrial', 'eletronica-industrial'],
    evaluatedProblems: [
      'Falha em inversores de frequência e motores trifásicos',
      'Avarias térmicas em fornos combinados e secadoras',
      'Problemas hidráulicos e de vapor em lavandarias',
    ],
    processSteps: [
      'Agendamento empresarial prioritário',
      'Visita técnica ao local da operação',
      'Orçamento formal e execução após aprovação',
      'Acompanhamento e registo no Portal do Cliente empresarial',
    ],
    benefits: [
      'Atendimento directo às instalações da empresa',
      'Controlo rigoroso por Ordem de Serviço no ERP',
      'Prevenção de paragens críticas de produção',
    ],
    faqs: [
      {
        question: 'A Ama Tec celebra acordos de assistência com empresas?',
        answer: 'Sim. Empresas e instituições podem solicitar atendimento recorrente ou avulso através do nosso formulário empresarial.',
      },
    ],
    seoTitle: 'Assistência Técnica Industrial em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica industrial para cozinhas, lavandarias, inversores e electrónica de potência em Luanda.',
  },
  {
    slug: 'instalacoes-eletricas',
    number: '09',
    title: 'Instalações eléctricas',
    shortTitle: 'Instalações eléctricas',
    intro: 'Preparação eléctrica segura para alimentação de equipamentos domésticos, comerciais e industriais.',
    description:
      'Executamos adequação de circuitos dedicados, quadros de protecção, disjuntores diferenciais e sistemas de protecção contra sobretensões para garantir que os equipamentos operam dentro das especificações.',
    defaultBannerImageUrl: '/src/assets/images/about_amatec_workshop_1796190589840.jpg',
    defaultVideoCategories: ['Dicas & Segurança', 'Equipamentos Industriais'],
    matchKeywords: ['eléctric', 'disjuntor', 'quadro', 'protecção', 'cabo', 'terra', 'tensão'],
    coveredEquipments: ['Quadros de protecção para cozinhas e lavandarias', 'Circuitos dedicados para fornos e placas de indução', 'Protecção de sistemas POS e informática'],
    relatedEquipmentSlugs: ['sistemas-comando', 'placas-inducao', 'fornos-industriais', 'sistemas-eletronicos'],
    evaluatedProblems: [
      'Disparos frequentes do quadro ao ligar equipamentos de potência',
      'Sobreaquecimento de tomadas e cablagens subdimensionadas',
      'Ausência de protecção diferencial ou contra picos de rede',
    ],
    processSteps: [
      'Inspecção técnica da carga instalada',
      'Especificação de cabos, disjuntores e protectores',
      'Execução da instalação e ensaios de continuidade e tensão',
    ],
    benefits: [
      'Protecção real contra incêndios e queima de placas electrónicas',
      'Conformidade com os requisitos dos fabricantes',
    ],
    faqs: [
      {
        question: 'Instalam protectores contra oscilações de corrente?',
        answer: 'Sim, dimensionamos e instalamos protecções de tensão adequadas à carga do equipamento.',
      },
    ],
    seoTitle: 'Instalações Eléctricas para Equipamentos em Luanda | Ama Tec',
    seoDescription: 'Adequação e instalações eléctricas seguras para equipamentos comerciais, industriais e domésticos em Luanda.',
  },
  {
    slug: 'informatica-comercial',
    number: '10',
    title: 'Informática e equipamentos comerciais',
    shortTitle: 'Informática e soluções comerciais',
    intro: 'Continuidade operacional para lojas, farmácias, supermercados e escritórios.',
    description:
      'Prestamos assistência técnica a computadores corporativos, periféricos, balanças comerciais, impressoras térmicas, leitores de código de barras e terminais POS, mantendo o seu ponto de venda funcional.',
    defaultBannerImageUrl: '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
    defaultVideoCategories: ['Informática & POS', 'Reparações & Bancada'],
    matchKeywords: ['informátic', 'computador', 'pos', 'impressora', 'térmic', 'balança', 'leitor'],
    coveredEquipments: ['Computadores e periféricos', 'Balanças comerciais', 'Impressoras térmicas', 'Leitores e equipamentos POS'],
    relatedEquipmentSlugs: ['computadores', 'equipamentos-pos', 'impressoras-termicas', 'balancas'],
    evaluatedProblems: [
      'Caixa POS parada por avaria de hardware ou fonte',
      'Impressora térmica sem corte ou com falha de impressão',
      'Balança comercial descalibrada ou com erro de célula',
      'Computadores lentos ou sem arranque',
    ],
    processSteps: [
      'Triagem rápida para reduzir paragem de caixa',
      'Intervenção em loja ou em laboratório',
      'Validação de comunicação com os restantes periféricos',
    ],
    benefits: [
      'Atendimento único para toda a electrónica da sua loja',
      'Ordem de Serviço rastreável para controlo da empresa',
    ],
    faqs: [
      {
        question: 'Reparam impressoras térmicas e balanças no mesmo dia?',
        answer: 'Realizamos o diagnóstico com prioridade comercial; o prazo de conclusão depende do componente necessário e é informado no orçamento.',
      },
    ],
    seoTitle: 'Informática e Equipamentos Comerciais POS em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica a computadores, POS, balanças comerciais e impressoras térmicas em Luanda na Ama Tec.',
  },
];

export function findServiceBySlug(slug?: string): ServicePageData | undefined {
  if (!slug) return undefined;
  return SERVICES_CATALOG.find((s) => s.slug === slug);
}
