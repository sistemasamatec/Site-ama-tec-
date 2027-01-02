export interface FaqEntry {
  id: string;
  category: 'Atendimento' | 'Orçamento & Política' | 'Equipamentos' | 'Empresas' | 'Acompanhamento';
  question: string;
  answer: string;
}

export const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: 'deslocacao',
    category: 'Orçamento & Política',
    question: 'A Ama Tec cobra taxa de deslocação em Luanda?',
    answer:
      'Não. Na Ama Tec não cobramos deslocação. A equipa agenda a visita ou recepção na oficina do Golf 2 e apresenta as condições técnicas de diagnóstico e o orçamento antes de executar qualquer reparação.',
  },
  {
    id: 'orcamento-previo',
    category: 'Orçamento & Política',
    question: 'A reparação começa antes de eu aprovar o orçamento?',
    answer:
      'Não. Primeiro realizamos o diagnóstico técnico instrumental para identificar a avaria real e os componentes necessários. Em seguida apresentamos o orçamento claro para aprovação do cliente; só avançamos após autorização expressa.',
  },
  {
    id: 'como-solicitar',
    category: 'Atendimento',
    question: 'Como posso solicitar assistência técnica ou agendar uma intervenção?',
    answer:
      'Pode submeter o pedido online na página de Agendamento (escolhendo o tipo de equipamento, serviço pretendido, marca, descrição da avaria e fotografias opcionais), falar directamente pelo WhatsApp (+244 930 372 597) ou ligar para o telefone alternativo (+244 951 158 866).',
  },
  {
    id: 'domicilio-vs-oficina',
    category: 'Atendimento',
    question: 'O atendimento é ao domicílio ou tenho de levar o equipamento à oficina?',
    answer:
      'Disponibilizamos ambas as opções. Equipamentos de grande porte (como máquinas de lavar, fogões, fornos ou máquinas industriais) são habitualmente avaliados no local do cliente em Luanda. Aparelhos portáteis ou módulos electrónicos podem ser entregues na oficina (Golf 2, Rua dos Príncipes).',
  },
  {
    id: 'horario-atendimento',
    category: 'Atendimento',
    question: 'Qual é o horário de atendimento e onde fica a sede da Ama Tec?',
    answer:
      'A sede e oficina ficam no Golf 2, Rua dos Príncipes, Luanda. Atendemos de segunda a sexta-feira das 08h00 às 17h30 e aos sábados das 08h30 às 13h00.',
  },
  {
    id: 'que-equipamentos',
    category: 'Equipamentos',
    question: 'Que tipos de equipamentos a Ama Tec repara, mantém ou instala?',
    answer:
      'Trabalhamos em quatro áreas com 27 serviços separados e link próprio: assistência doméstica (televisores, máquinas de lavar e secar roupa, lavar loiça, micro-ondas, fornos eléctricos, fritadeiras eléctricas Air Fryer, fogões, placas de indução, liquidificadores, ferros de engomar, exaustores, aspiradores e equipamentos de jardim), assistência comercial (máquinas de café, equipamentos de ginásio, computadores, impressoras térmicas, balanças electrónicas, terminais POS e UPS), assistência industrial (cozinha industrial, lavandaria industrial, máquinas de lavagem automóvel, placas electrónicas e manutenção preventiva/correctiva) e instalações eléctricas.',
  },
  {
    id: 'marcas-modelos',
    category: 'Equipamentos',
    question: 'Reparam qualquer marca ou modelo?',
    answer:
      'Avaliamos equipamentos de múltiplas marcas domésticas, comerciais e industriais. Não garantimos reparabilidade sem inspecção prévia: após o diagnóstico informamos com transparência a viabilidade técnica e disponibilidade de componentes.',
  },
  {
    id: 'placas-eletronicas',
    category: 'Equipamentos',
    question: 'Fazem reparação de placas electrónicas danificadas por oscilações de corrente?',
    answer:
      'Sim. A nossa bancada de electrónica avalia fontes de alimentação, placas inverter, placas principais e módulos de comando afectados por picos de tensão ou subtensões, propondo reparação quando tecnicamente viável e segura.',
  },
  {
    id: 'empresas-contratos',
    category: 'Empresas',
    question: 'A Ama Tec atende restaurantes, hotéis, lavandarias e empresas?',
    answer:
      'Sim. Prestamos assistência correctiva e manutenção preventiva programada para empresas, restauração, hotelaria, clínicas, lojas e instituições em Luanda, com registo por Ordem de Serviço no sistema Ama Tec 365.',
  },
  {
    id: 'outras-provincias',
    category: 'Empresas',
    question: 'Atendem apenas em Luanda ou também noutras províncias?',
    answer:
      'O nosso mercado principal e atendimento regular concentram-se em Luanda (incluindo Belas, Talatona, Viana, Kilamba Kiaxi, Cazenga, Cacuaco e Icolo e Bengo). Intervenções noutras províncias de Angola podem ser avaliadas mediante contacto prévio e planeamento logístico.',
  },
  {
    id: 'acompanhar-pedido',
    category: 'Acompanhamento',
    question: 'Como acompanho o estado do meu pedido depois de agendar?',
    answer:
      'Ao submeter o pedido no site recebe um código único registado no Ama Tec 365 (ERP). Pode consultar o estado da solicitação, Ordens de Serviço e orçamentos na página Acompanhar Assistência (Portal do Cliente).',
  },
  {
    id: 'anexar-fotos',
    category: 'Acompanhamento',
    question: 'Posso enviar fotografias da avaria ou da etiqueta do aparelho?',
    answer:
      'Sim. No formulário de agendamento pode anexar até 5 fotografias (JPG, PNG ou WEBP, até 5 MB cada) do equipamento, do código de erro ou da etiqueta com marca e modelo para agilizar a triagem técnica.',
  },
];

export const FAQ_CATEGORIES = [
  'Todas',
  'Atendimento',
  'Orçamento & Política',
  'Equipamentos',
  'Empresas',
  'Acompanhamento',
] as const;

export function buildFaqPageJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ENTRIES.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
