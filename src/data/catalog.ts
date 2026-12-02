export type EquipmentCategoryId =
  | 'domesticos'
  | 'comerciais-industriais'
  | 'eletronica-informatica';

export interface EquipmentItem {
  slug: string;
  name: string;
  categoryId: EquipmentCategoryId;
  categoryLabel: string;
  shortDescription: string;
  detailedDescription: string;
  imageUrl: string;
  coveredTypes: string[];
  commonProblems: string[];
  availableServices: string[];
  seoTitle: string;
  seoDescription: string;
}

export const EQUIPMENT_CATEGORIES: {
  id: EquipmentCategoryId;
  label: string;
  summary: string;
  imageUrl: string;
}[] = [
  {
    id: 'domesticos',
    label: 'Equipamentos Domésticos',
    summary:
      'Electrodomésticos residenciais de linha branca, cocção, tratamento de roupa e pequenos equipamentos do lar.',
    imageUrl: '/src/assets/images/cat_home_appliances_1796190587702.jpg',
  },
  {
    id: 'comerciais-industriais',
    label: 'Equipamentos Comerciais e Industriais',
    summary:
      'Sistemas de cozinha profissional, lavandaria industrial, electrónica de potência e comando para empresas.',
    imageUrl: '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg',
  },
  {
    id: 'eletronica-informatica',
    label: 'Electrónica e Informática',
    summary:
      'Placas electrónicas, módulos de controlo, computadores, balanças comerciais, impressoras térmicas e sistemas POS.',
    imageUrl: '/src/assets/images/cat_electronics_pos_1796190588701.jpg',
  },
];

const IMG_DOMESTIC = '/src/assets/images/cat_home_appliances_1796190587702.jpg';
const IMG_INDUSTRIAL = '/src/assets/images/cat_industrial_kitchen_1796190588884.jpg';
const IMG_ELECTRONICS = '/src/assets/images/cat_electronics_pos_1796190588701.jpg';
const IMG_PCB = '/src/assets/images/portfolio_pcb_repair_1796190590033.jpg';

export const EQUIPMENT_CATALOG: EquipmentItem[] = [
  // 6.1 Equipamentos domésticos (16)
  {
    slug: 'televisores',
    name: 'Televisores',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Diagnóstico e reparação de TVs LED, Smart TV, QLED e placas de alimentação.',
    detailedDescription:
      'Avaliação técnica especializada de televisores modernos para uso residencial e corporativo, incluindo fontes de alimentação, retroiluminação LED, placas T-Con e placas principais. A reparação fica sempre sujeita a diagnóstico técnico prévio.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Smart TV LED e UHD', 'Televisores QLED e OLED', 'Monitores de grande formato', 'Fontes internas e barras LED'],
    commonProblems: [
      'Televisor não liga ou pisca o indicador de standby',
      'Imagem escura com áudio normal (falha de retroiluminação)',
      'Desligamentos espontâneos após picos de corrente eléctrica',
      'Falha em portas HDMI ou reinício contínuo de software',
    ],
    availableServices: [
      'Diagnóstico electrónico em bancada',
      'Reparação de placa fonte e placa principal',
      'Substituição de barras de retroiluminação LED',
      'Montagem e calibração em parede',
    ],
    seoTitle: 'Reparação de Televisores em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica e reparação de televisores LED e Smart TV em Luanda. Diagnóstico rigoroso e orçamento prévio na Ama Tec.',
  },
  {
    slug: 'maquinas-lavar-roupa',
    name: 'Máquinas de lavar roupa',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Assistência para máquinas automáticas de carga frontal e superior, bombas e placas inverter.',
    detailedDescription:
      'Manutenção preventiva, reparação mecânica e electrónica de máquinas de lavar roupa domésticas. Verificamos sistemas de drenagem, rolamentos, trincos de porta e módulos de potência mediante avaliação técnica.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Carga frontal Inverter', 'Carga superior automática', 'Lava e seca doméstica', 'Módulos de potência e placas'],
    commonProblems: [
      'Não drena água ou apresenta códigos de erro no visor',
      'Vibração excessiva e ruído forte na centrifugação',
      'Não aquece a água ou não roda o tambor',
      'Fugas de água pela borracha da porta ou bomba',
    ],
    availableServices: [
      'Diagnóstico técnico ao domicílio ou oficina',
      'Reparação de placa electrónica e motor',
      'Substituição de bomba de drenagem, electroválvulas e rolamentos',
      'Instalação hidráulica e nivelamento',
    ],
    seoTitle: 'Reparação de Máquinas de Lavar Roupa em Luanda | Ama Tec',
    seoDescription: 'Serviço técnico especializado em máquinas de lavar roupa em Luanda. Atendimento ao domicílio e em oficina pela Ama Tec.',
  },
  {
    slug: 'maquinas-secar-roupa',
    name: 'Máquinas de secar roupa',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Reparação de secadoras de condensação, bomba de calor e resistências térmicas.',
    detailedDescription:
      'Inspecção completa de circuitos de aquecimento, sensores de humidade, correias e condensadores de máquinas de secar roupa domésticas. A disponibilidade de intervenção depende da avaliação técnica do modelo.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Secadoras de condensação', 'Secadoras com bomba de calor', 'Secadoras de exaustão'],
    commonProblems: [
      'Tambor roda mas a roupa sai fria e húmida',
      'Desliga-se a meio do ciclo por sobreaquecimento',
      'Erro no reservatório de condensação ou sensor de humidade',
      'Correia partida ou motor bloqueado',
    ],
    availableServices: [
      'Limpeza técnica interna do circuito de ar',
      'Reparação de resistência, termóstatos e placas de controlo',
      'Substituição de correias, roletes e sensores',
      'Manutenção preventiva',
    ],
    seoTitle: 'Reparação de Máquinas de Secar Roupa em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica de secadoras de roupa em Luanda. Diagnóstico de aquecimento, placas e mecânica na Ama Tec.',
  },
  {
    slug: 'maquinas-lavar-loica',
    name: 'Máquinas de lavar loiça',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Diagnóstico de bombas de circulação, aquecimento, aquastop e placas de comando.',
    detailedDescription:
      'Assistência técnica para máquinas de lavar loiça de encastrar e instalação livre. Avaliamos fugas, falhas de aquecimento, bombas e módulos electrónicos de controlo.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Encastráveis residenciais', 'Instalação livre 60cm e 45cm', 'Compactas de bancada'],
    commonProblems: [
      'Não mete água ou activa protecção contra fugas (Aquastop)',
      'Loiça sai mal lavada ou sem secar correctamente',
      'Água acumulada no fundo no fim do programa',
      'Erros electrónicos no painel frontal',
    ],
    availableServices: [
      'Inspecção ao domicílio',
      'Reparação de bombas de circulação e esgoto',
      'Substituição de resistências e sensores NTC',
      'Instalação e ligação hidráulica segura',
    ],
    seoTitle: 'Reparação de Máquinas de Lavar Loiça em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica de máquinas de lavar loiça em Luanda. Diagnóstico, reparação e instalação profissional.',
  },
  {
    slug: 'micro-ondas',
    name: 'Micro-ondas',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Reparação segura de micro-ondas convencionais, grill e encastráveis.',
    detailedDescription:
      'Intervenção segura em circuitos de alta tensão, magnetrão, condensadores, transformadores, micro-switches de porta e painéis digitais. Trabalhamos com equipamento de teste calibrado e segurança eléctrica rigorosa.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Micro-ondas digitais e mecânicos', 'Modelos com Grill e Convecção', 'Micro-ondas de encastre'],
    commonProblems: [
      'Liga e ilumina o interior, mas não aquece os alimentos',
      'Faíscas internas ou placa de mica queimada',
      'Prato não roda ou teclado de membrana não responde',
      'Dispara o disjuntor ao fechar ou iniciar',
    ],
    availableServices: [
      'Avaliação do circuito de alta tensão',
      'Substituição de magnetrão, díodo e fusível AT',
      'Reparação de placa de controlo e membrana',
      'Substituição de placa de mica e motor do prato',
    ],
    seoTitle: 'Reparação de Micro-ondas em Luanda | Ama Tec',
    seoDescription: 'Reparação profissional de micro-ondas em Luanda com avaliação técnica prévia e testes de segurança eléctrica.',
  },
  {
    slug: 'fornos-eletricos',
    name: 'Fornos eléctricos',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Reparação de fornos de encastre e bancada, resistências, termóstatos e placas.',
    detailedDescription:
      'Diagnóstico de falhas de aquecimento, controlo de temperatura, ventiladores de convecção e módulos digitais em fornos eléctricos domésticos.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Fornos eléctricos de encastre', 'Fornos multifunções com convecção', 'Fornos eléctricos de bancada'],
    commonProblems: [
      'Não aquece na parte superior, inferior ou grill',
      'Temperatura desregulada ou queima os alimentos',
      'Ventoinha de arrefecimento ou convecção bloqueada',
      'Disjuntor dispara ao seleccionar determinada função',
    ],
    availableServices: [
      'Teste de isolamento e resistências',
      'Substituição de comutadores, termóstatos e relés',
      'Reparação de placa electrónica de comando',
      'Instalação eléctrica dedicada e verificação de terra',
    ],
    seoTitle: 'Reparação de Fornos Eléctricos em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica a fornos eléctricos de encastre e bancada em Luanda. Orçamento após diagnóstico na Ama Tec.',
  },
  {
    slug: 'fogoes-eletricos-gas',
    name: 'Fogões eléctricos e a gás',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Manutenção e reparação de fogões mistos, a gás e eléctricos, isqueiros e termopares.',
    detailedDescription:
      'Assistência técnica completa a fogões domésticos a gás, eléctricos e mistos, assegurando estanquicidade, ignição electrónica funcional e regulação de chama e temperatura.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Fogões a gás com forno', 'Fogões mistos (gás e eléctrico)', 'Fogões totalmente eléctricos'],
    commonProblems: [
      'Bico não mantém a chama acesa (falha no termopar)',
      'Isqueiro eléctrico não gera faísca ou faísca contínua',
      'Forno do fogão não atinge temperatura ou falha na ignição',
      'Bicos eléctricos não aquecem ou selectores avariados',
    ],
    availableServices: [
      'Limpeza e calibração de queimadores e injectores',
      'Substituição de termopares, válvulas e módulos de ignição',
      'Reparação de placas eléctricas e comutadores',
      'Instalação e verificação de segurança de gás',
    ],
    seoTitle: 'Reparação de Fogões Eléctricos e a Gás em Luanda | Ama Tec',
    seoDescription: 'Manutenção e reparação de fogões a gás e eléctricos em Luanda com foco em segurança e fiabilidade.',
  },
  {
    slug: 'placas-inducao',
    name: 'Placas de indução e cooktops',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Electrónica de potência IGBT, módulos de controlo táctil e placas vitrocerâmicas.',
    detailedDescription:
      'Especialidade técnica em placas de indução e vitrocerâmicas. Diagnosticamos módulos de potência, transístores IGBT, pontes rectificadoras, sensores térmicos e comandos capacitivos.',
    imageUrl: IMG_PCB,
    coveredTypes: ['Placas de indução 2 a 5 zonas', 'Placas vitrocerâmicas radiantes', 'Cooktops mistos'],
    commonProblems: [
      'Erro de comunicação ou código de falha após oscilação eléctrica',
      'Uma ou mais zonas não reconhecem o tacho',
      'Comando táctil bloqueado ou sem resposta',
      'Disparo imediato do quadro eléctrico ao ligar',
    ],
    availableServices: [
      'Reparação electrónica ao nível de componente (IGBT e fontes)',
      'Substituição de sensores e ventiladores internos',
      'Instalação eléctrica com secção de cabo e protecção adequadas',
    ],
    seoTitle: 'Reparação de Placas de Indução e Cooktops em Luanda | Ama Tec',
    seoDescription: 'Reparação especializada de placas de indução e vitrocerâmicas em Luanda. Diagnóstico electrónico avançado na Ama Tec.',
  },
  {
    slug: 'air-fryer',
    name: 'Air fryer',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Reparação de fritadeiras sem óleo, fusíveis térmicos, ventoinhas e placas digitais.',
    detailedDescription:
      'Avaliação técnica de fritadeiras eléctricas (Air Fryer) analógicas e digitais para recuperação de aquecimento, ventilação e circuitos de comando.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Air Fryer digital e touch', 'Air Fryer mecânica com timer', 'Modelos de cuba dupla e forno'],
    commonProblems: [
      'Não liga totalmente após uso prolongado',
      'Ventoinha funciona mas não aquece',
      'Desliga antes de concluir o tempo programado',
      'Botões digitais ou temporizador com mau contacto',
    ],
    availableServices: [
      'Substituição de fusível térmico e termóstato',
      'Reparação de placa de fonte e painel de controlo',
      'Manutenção de motor ventilador e resistência',
    ],
    seoTitle: 'Reparação de Air Fryer em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica para Air Fryer em Luanda. Diagnóstico de placas, fusíveis térmicos e motores.',
  },
  {
    slug: 'exaustores',
    name: 'Exaustores',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Instalação, limpeza técnica e reparação de motores e comandos de exaustores.',
    detailedDescription:
      'Reparação de exaustores de cozinha de ilha, parede ou telescópicos, incluindo placas de velocidades, iluminação LED e turbinas de extracção.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Exaustores de chaminé e ilha', 'Exaustores telescópicos e encastráveis', 'Motores de dupla turbina'],
    commonProblems: [
      'Motor perde força, faz ruído ou não arranca',
      'Painel de velocidades ou comando táctil inoperacional',
      'Iluminação não funciona por falha no driver',
      'Condensadores de arranque deteriorados',
    ],
    availableServices: [
      'Reparação de placa de comando e condensador',
      'Substituição de motores e turbinas',
      'Instalação e alinhamento de condutas de exaustão',
    ],
    seoTitle: 'Reparação e Instalação de Exaustores em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica e instalação de exaustores residenciais em Luanda pela Ama Tec.',
  },
  {
    slug: 'maquinas-cafe',
    name: 'Máquinas de café',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Descalcificação técnica, bombas de pressão, caldeiras e placas electrónicas.',
    detailedDescription:
      'Assistência para máquinas de café expresso domésticas, superautomáticas e de cápsulas, assegurando pressão adequada, estanquicidade e controlo térmico.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Máquinas superautomáticas com moinho', 'Máquinas expresso manuais', 'Máquinas de cápsulas e escritório'],
    commonProblems: [
      'Não sai água ou sai com pouca pressão',
      'Água vaza por baixo do equipamento',
      'Café sai frio ou demora a aquecer',
      'Moinho encravado ou erro de grupo infusor',
    ],
    availableServices: [
      'Descalcificação e higienização técnica do circuito',
      'Substituição de bombas Ulka, vedações e válvulas',
      'Reparação de termobloco e placa de controlo',
    ],
    seoTitle: 'Reparação de Máquinas de Café em Luanda | Ama Tec',
    seoDescription: 'Manutenção e reparação de máquinas de café expresso e automáticas em Luanda na Ama Tec.',
  },
  {
    slug: 'liquidificadores',
    name: 'Liquidificadores',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Reparação de motores, acoplamentos, selectores e módulos electrónicos.',
    detailedDescription:
      'Avaliação técnica de liquidificadores domésticos de alta potência, processadores de cozinha e batedeiras, verificando viabilidade económica da reparação.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Liquidificadores de bancada', 'Liquidificadores profissionais de copo', 'Processadores multifunções'],
    commonProblems: [
      'Motor não gira ou cheira a queimado',
      'Acoplamento (arrastador) partido ou desgastado',
      'Velocidades falham ou selector bloqueado',
    ],
    availableServices: [
      'Inspecção de escovas, induzido e placa reguladora',
      'Substituição de acoplamentos e rolamentos',
      'Verificação de segurança e cabo de alimentação',
    ],
    seoTitle: 'Reparação de Liquidificadores em Luanda | Ama Tec',
    seoDescription: 'Avaliação e reparação técnica de liquidificadores em Luanda com orçamento transparente.',
  },
  {
    slug: 'ferros-engomar',
    name: 'Ferros de engomar',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Assistência a ferros a vapor e centros de engomar com caldeira.',
    detailedDescription:
      'Diagnóstico e reparação de ferros de engomar a vapor e centros de engomar com caldeira pressurizada, electroválvulas e controlo electrónico.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Centros de engomar com caldeira', 'Ferros a vapor tradicionais', 'Engomadores verticais a vapor'],
    commonProblems: [
      'Não produz vapor apesar de aquecer a base',
      'Pinga água castanha ou vaza pela caldeira',
      'Base não aquece ou cabo eléctrico danificado',
    ],
    availableServices: [
      'Limpeza técnica de caldeira e circuito de vapor',
      'Substituição de electroválvula, bomba e termóstato',
      'Reparação de placa electrónica do centro de engomar',
    ],
    seoTitle: 'Reparação de Ferros e Centros de Engomar em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica a centros de engomar e ferros a vapor em Luanda.',
  },
  {
    slug: 'aspiradores',
    name: 'Aspiradores',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Reparação de aspiradores domésticos, verticais sem fios e robôs aspiradores.',
    detailedDescription:
      'Diagnóstico de motores de aspiração, baterias de lítio, sensores ópticos e placas de controlo de aspiradores convencionais, verticais e robôs.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Aspiradores convencionais com e sem saco', 'Aspiradores verticais sem fios', 'Robôs aspiradores'],
    commonProblems: [
      'Perda súbita de sucção ou ruído anormal da turbina',
      'Não carrega a bateria ou desliga em segundos',
      'Erro de sensores ou rodas bloqueadas em robôs',
    ],
    availableServices: [
      'Diagnóstico de motor e placa de carregamento',
      'Substituição de turbinas, escovas e baterias compatíveis',
      'Manutenção preventiva e limpeza interna',
    ],
    seoTitle: 'Reparação de Aspiradores em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica para aspiradores convencionais, verticais e robôs em Luanda.',
  },
  {
    slug: 'equipamentos-jardim',
    name: 'Equipamentos de jardim',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Reparação de corta-relvas eléctricos, roçadoras e electro-serras.',
    detailedDescription:
      'Avaliação técnica de equipamentos eléctricos e electrónicos de jardinagem para residências e condomínios, com foco em segurança de arranque e isolamento.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Corta-relvas eléctricos', 'Aparadores de sebes e relva', 'Sopradores e trituradores eléctricos'],
    commonProblems: [
      'Motor eléctrico não arranca ou perde potência',
      'Gatilhão de segurança ou condensador avariado',
      'Sobreaquecimento após poucos minutos de trabalho',
    ],
    availableServices: [
      'Revisão do motor eléctrico e rolamentos',
      'Substituição de interruptores de segurança e condensadores',
      'Afinação e manutenção preventiva',
    ],
    seoTitle: 'Reparação de Equipamentos de Jardim em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica de equipamentos eléctricos de jardim em Luanda pela Ama Tec.',
  },
  {
    slug: 'lava-carros',
    name: 'Equipamentos de lavagem automóvel',
    categoryId: 'domesticos',
    categoryLabel: 'Equipamentos Domésticos',
    shortDescription: 'Assistência a máquinas de lavar à pressão domésticas e comerciais ligeiras.',
    detailedDescription:
      'Manutenção de lavadoras de alta pressão, reparando cabeçotes de bomba, pressostatos de paragem automática (Total Stop), motores e vedações.',
    imageUrl: IMG_DOMESTIC,
    coveredTypes: ['Lavadoras de alta pressão residenciais', 'Lavadoras semi-profissionais', 'Bombas axiais e de pistão'],
    commonProblems: [
      'Pressão fraca ou intermitente durante a lavagem',
      'Motor não desliga ao soltar a pistola',
      'Fuga de água no corpo da bomba ou retentores',
    ],
    availableServices: [
      'Substituição de kit de retentores e válvulas de pressão',
      'Reparação de pressostato e sistema eléctrico',
      'Manutenção preventiva de bombas',
    ],
    seoTitle: 'Reparação de Máquinas de Lavagem Automóvel em Luanda | Ama Tec',
    seoDescription: 'Reparação de lavadoras de alta pressão em Luanda. Diagnóstico de bombas e motores na Ama Tec.',
  },

  // 6.2 Equipamentos comerciais e industriais (8)
  {
    slug: 'cozinha-industrial',
    name: 'Equipamentos de cozinha industrial',
    categoryId: 'comerciais-industriais',
    categoryLabel: 'Equipamentos Comerciais e Industriais',
    shortDescription: 'Manutenção preventiva e correctiva para restaurantes, hotéis, padarias e refeitórios.',
    detailedDescription:
      'Assistência técnica empresarial para cozinhas profissionais, incluindo fritadeiras industriais, chapas, salamandras, abatedores, bancadas aquecidas e sistemas eléctricos de comando.',
    imageUrl: IMG_INDUSTRIAL,
    coveredTypes: ['Fritadeiras e grelhadores industriais', 'Banhos-maria e estufas', 'Amassadeiras e batedeiras industriais', 'Exaustão industrial'],
    commonProblems: [
      'Paragem súbita em horário de serviço por falha térmica ou eléctrica',
      'Descontrolo de temperatura em termóstatos e sondas',
      'Contactores queimados ou falhas no quadro de comando',
    ],
    availableServices: [
      'Assistência técnica no local (empresa/restaurante)',
      'Planos de manutenção preventiva programada',
      'Reparação de quadros de comando e resistências trifásicas',
      'Instalação e comissionamento de linhas de cozinha',
    ],
    seoTitle: 'Assistência a Cozinhas Industriais em Luanda | Ama Tec',
    seoDescription: 'Reparação e manutenção de equipamentos de cozinha industrial em Luanda para hotéis, restaurantes e empresas.',
  },
  {
    slug: 'fornos-industriais',
    name: 'Fornos industriais',
    categoryId: 'comerciais-industriais',
    categoryLabel: 'Equipamentos Comerciais e Industriais',
    shortDescription: 'Fornos combinados, de convecção e pastelaria: placas, sondas, vapor e queimadores.',
    detailedDescription:
      'Diagnóstico avançado de fornos combinados e de padaria/pastelaria (eléctricos e a gás), com intervenção em placas electrónicas, electroválvulas de vapor, turbinas e sondas PT100.',
    imageUrl: IMG_INDUSTRIAL,
    coveredTypes: ['Fornos combinados gastronómicos', 'Fornos de convecção para pastelaria', 'Fornos de lastro industriais'],
    commonProblems: [
      'Falha na geração de vapor ou electroválvulas bloqueadas',
      'Erro de sonda de câmara ou sobreaquecimento',
      'Turbinas de inversão não rodam ou placa de potência queimada',
    ],
    availableServices: [
      'Diagnóstico electrónico e térmico no local',
      'Reparação de módulos de comando e relés de estado sólido',
      'Calibração de temperatura e limpeza de caldeira de vapor',
    ],
    seoTitle: 'Reparação de Fornos Industriais em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica especializada em fornos industriais e combinados em Luanda pela Ama Tec.',
  },
  {
    slug: 'fogoes-industriais',
    name: 'Fogões industriais',
    categoryId: 'comerciais-industriais',
    categoryLabel: 'Equipamentos Comerciais e Industriais',
    shortDescription: 'Manutenção de fogões industriais a gás e eléctricos de alta potência para hotelaria.',
    detailedDescription:
      'Intervenção segura em linhas de cocção industrial, válvulas de segurança, termopares industriais, queimadores de alta potência e placas eléctricas pesadas.',
    imageUrl: IMG_INDUSTRIAL,
    coveredTypes: ['Fogões industriais 4, 6 e 8 bocas', 'Placas radiantes industriais', 'Fogões com forno gastronorm'],
    commonProblems: [
      'Chama instável, amarela ou com baixa pressão',
      'Válvulas de gás presas ou com fuga',
      'Resistências industriais queimadas em modelos eléctricos',
    ],
    availableServices: [
      'Revisão completa de queimadores e segurança de gás',
      'Substituição de válvulas, torneiras e termopares',
      'Manutenção preventiva periódica para cozinhas comerciais',
    ],
    seoTitle: 'Reparação de Fogões Industriais em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica e manutenção de fogões industriais em Luanda para restaurantes e refeitórios.',
  },
  {
    slug: 'lavandaria-industrial',
    name: 'Equipamentos de lavandaria industrial',
    categoryId: 'comerciais-industriais',
    categoryLabel: 'Equipamentos Comerciais e Industriais',
    shortDescription: 'Assistência completa para lavandarias comerciais, hospitalares e hoteleiras.',
    detailedDescription:
      'Suporte técnico especializado para linhas completas de lavandaria comercial e industrial, incluindo calandras, prensas, geradores de vapor, variadores de frequência e programadores.',
    imageUrl: IMG_INDUSTRIAL,
    coveredTypes: ['Calandras e prensas de engomar', 'Sistemas doseadores de químicos', 'Quadros de automação de lavandaria'],
    commonProblems: [
      'Falha de variadores de frequência (inverters)',
      'Descontrolo térmico em calandras ou ferros industriais',
      'Erros de comunicação em controladores programáveis',
    ],
    availableServices: [
      'Contratos e visitas de manutenção preventiva',
      'Reparação de variadores e placas de comando',
      'Instalação e equilíbrio eléctrico trifásico',
    ],
    seoTitle: 'Assistência a Lavandarias Industriais em Luanda | Ama Tec',
    seoDescription: 'Reparação e manutenção de equipamentos de lavandaria industrial em Luanda. Atendimento empresarial Ama Tec.',
  },
  {
    slug: 'maquinas-lavar-industrial',
    name: 'Máquinas industriais de lavar roupa',
    categoryId: 'comerciais-industriais',
    categoryLabel: 'Equipamentos Comerciais e Industriais',
    shortDescription: 'Lavadoras extractoras de alta capacidade, inversores, rolamentos e válvulas de descarga.',
    detailedDescription:
      'Diagnóstico mecânico e electrónico para lavadoras industriais de 15 kg a 100 kg, abrangendo microprocessadores, variadores de velocidade, válvulas pneumáticas/eléctricas e suspensão.',
    imageUrl: IMG_INDUSTRIAL,
    coveredTypes: ['Lavadoras extractoras rígidas e flutuantes', 'Lavadoras com barreira sanitária', 'Unidades de 15 kg a 100 kg'],
    commonProblems: [
      'Erro no variador de frequência durante a extracção',
      'Válvula de descarga não fecha ou não esvazia',
      'Microprocessador sem resposta ou erro de fecho de porta',
    ],
    availableServices: [
      'Diagnóstico técnico presencial nas instalações do cliente',
      'Reparação de módulos electrónicos e inversores',
      'Substituição de rolamentos, retentores e vedações',
    ],
    seoTitle: 'Reparação de Máquinas Industriais de Lavar Roupa em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica para lavadoras industriais em Luanda. Suporte para lavandarias, hotéis e clínicas.',
  },
  {
    slug: 'secadoras-industriais',
    name: 'Secadoras industriais',
    categoryId: 'comerciais-industriais',
    categoryLabel: 'Equipamentos Comerciais e Industriais',
    shortDescription: 'Secadores rotativos industriais eléctricos e a gás, queimadores e controlo térmico.',
    detailedDescription:
      'Manutenção e reparação de secadoras industriais rotativas, garantindo fluxo de ar desobstruído, ignição segura em modelos a gás e precisão dos sensores de temperatura.',
    imageUrl: IMG_INDUSTRIAL,
    coveredTypes: ['Secadoras rotativas eléctricas', 'Secadoras industriais a gás', 'Sistemas de inversão de tambor'],
    commonProblems: [
      'Queimador a gás entra em bloqueio de segurança',
      'Resistências trifásicas sem alimentação por falha de contactor',
      'Sobreaquecimento por obstrução ou falha de turbina',
    ],
    availableServices: [
      'Inspecção de queimadores e módulos de ignição',
      'Reparação de quadros de comando e temporizadores',
      'Manutenção preventiva e limpeza técnica de condutas',
    ],
    seoTitle: 'Reparação de Secadoras Industriais em Luanda | Ama Tec',
    seoDescription: 'Manutenção e reparação de secadoras industriais eléctricas e a gás em Luanda.',
  },
  {
    slug: 'eletronica-industrial',
    name: 'Equipamentos electrónicos industriais',
    categoryId: 'comerciais-industriais',
    categoryLabel: 'Equipamentos Comerciais e Industriais',
    shortDescription: 'Inversores de frequência, fontes industriais, UPS de potência e controladores.',
    detailedDescription:
      'Reparação em laboratório electrónico de equipamentos industriais críticos: variadores de frequência (VFD), fontes chaveadas de alta corrente, arrancadores suaves e controladores de processo.',
    imageUrl: IMG_PCB,
    coveredTypes: ['Variadores de frequência (VFD)', 'Fontes industriais 24V / 48V', 'Soft-starters e inversores', 'Controladores de temperatura e processo'],
    commonProblems: [
      'Falha de fase, curto-circuito em módulos IGBT ou alarme de sobrecorrente',
      'Fontes de alimentação sem saída estável',
      'Condensadores secos após operação contínua em ambientes quentes',
    ],
    availableServices: [
      'Diagnóstico em bancada com osciloscópio e carga controlada',
      'Substituição de semicondutores de potência e condensadores industriais',
      'Testes de estabilidade em carga antes da entrega',
    ],
    seoTitle: 'Electrónica Industrial em Luanda — Reparação de Inversores e Fontes | Ama Tec',
    seoDescription: 'Laboratório de electrónica industrial em Luanda: variadores de frequência, fontes industriais e controladores.',
  },
  {
    slug: 'sistemas-comando',
    name: 'Sistemas de comando e controlo',
    categoryId: 'comerciais-industriais',
    categoryLabel: 'Equipamentos Comerciais e Industriais',
    shortDescription: 'Quadros eléctricos, contactores, relés temporizadores e automatismos comerciais.',
    detailedDescription:
      'Montagem, diagnóstico e manutenção de sistemas de comando, quadros de distribuição e automatismos para máquinas comerciais e industriais.',
    imageUrl: IMG_PCB,
    coveredTypes: ['Quadros de comando de motores', 'Sistemas de arranque estrela-triângulo', 'Controladores lógicos e relés programáveis'],
    commonProblems: [
      'Contactores colados ou bobinas queimadas',
      'Disparos de relés térmicos e desequilíbrio de fases',
      'Falhas em botoeiras, sensores de fim de curso e temporizadores',
    ],
    availableServices: [
      'Levantamento de esquemas e correcção de quadros',
      'Substituição de aparelhagem de protecção e comando',
      'Manutenção preventiva em instalações empresariais',
    ],
    seoTitle: 'Sistemas de Comando e Controlo em Luanda | Ama Tec',
    seoDescription: 'Manutenção e montagem de sistemas de comando e quadros eléctricos comerciais e industriais em Luanda.',
  },

  // 6.3 Electrónica e informática (9)
  {
    slug: 'placas-eletronicas',
    name: 'Placas electrónicas',
    categoryId: 'eletronica-informatica',
    categoryLabel: 'Electrónica e Informática',
    shortDescription: 'Reparação microelectrónica ao nível de componente (SMD, fontes, trilhas e controladores).',
    detailedDescription:
      'O laboratório da Ama Tec executa análise detalhada de placas electrónicas de electrodomésticos, máquinas industriais e equipamentos comerciais, recuperando pistas, fontes chaveadas e estágios de potência.',
    imageUrl: IMG_PCB,
    coveredTypes: ['Placas inverter de electrodomésticos', 'Placas de potência e controlo industrial', 'Fontes chaveadas (SMPS)', 'Placas multicamada SMD'],
    commonProblems: [
      'Danos provocados por sobretensões na rede eléctrica',
      'Trilhas queimadas, oxidação ou humidade',
      'Falha em reguladores de tensão, díodos, MOSFETs ou relés',
    ],
    availableServices: [
      'Micro-soldadura e reconstrução de pistas',
      'Teste com osciloscópio, fonte de bancada e câmara térmica',
      'Diagnóstico técnico para determinar viabilidade de recuperação',
    ],
    seoTitle: 'Reparação de Placas Electrónicas em Luanda | Ama Tec',
    seoDescription: 'Reparação de placas electrónicas ao nível de componente em Luanda. Laboratório equipado na Ama Tec.',
  },
  {
    slug: 'modulos-comando',
    name: 'Módulos de comando',
    categoryId: 'eletronica-informatica',
    categoryLabel: 'Electrónica e Informática',
    shortDescription: 'Diagnóstico e recuperação de módulos de interface, potência e temporização.',
    detailedDescription:
      'Avaliação técnica de módulos de comando dedicados para equipamentos comerciais, industriais e linha branca, incluindo verificação de entradas, saídas a relé e triacs.',
    imageUrl: IMG_PCB,
    coveredTypes: ['Módulos de interface com display', 'Módulos de relés e triacs', 'Módulos de temporização e controlo térmico'],
    commonProblems: [
      'Módulo não energiza ou reinicia constantemente',
      'Saídas não accionam motores, válvulas ou resistências',
      'Display com falhas ou botões sem resposta',
    ],
    availableServices: [
      'Análise de circuito em bancada',
      'Substituição de componentes de comutação e alimentação',
      'Validação funcional antes da reinstalação',
    ],
    seoTitle: 'Reparação de Módulos de Comando em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica para módulos de comando electrónicos em Luanda pela Ama Tec.',
  },
  {
    slug: 'sistemas-eletronicos',
    name: 'Sistemas electrónicos de controlo',
    categoryId: 'eletronica-informatica',
    categoryLabel: 'Electrónica e Informática',
    shortDescription: 'Unidades electrónicas de monitorização, protecção eléctrica e regulação automática.',
    detailedDescription:
      'Suporte técnico a sistemas electrónicos de controlo, estabilizadores, protectores de tensão, interfaces de sensores e unidades de controlo automatizado.',
    imageUrl: IMG_ELECTRONICS,
    coveredTypes: ['Estabilizadores e protectores electrónicos', 'Unidades de controlo de temperatura e nível', 'Interfaces de sensores industriais'],
    commonProblems: [
      'Leitura incorrecta de sensores ou actuação errática',
      'Falha de comutação ou alarme permanente',
      'Degradação de componentes de filtragem e potência',
    ],
    availableServices: [
      'Diagnóstico funcional e calibração básica',
      'Reparação electrónica de estágios de entrada e saída',
      'Instalação e testes de protecção eléctrica',
    ],
    seoTitle: 'Sistemas Electrónicos de Controlo em Luanda | Ama Tec',
    seoDescription: 'Diagnóstico e reparação de sistemas electrónicos de controlo em Luanda na Ama Tec.',
  },
  {
    slug: 'computadores',
    name: 'Computadores',
    categoryId: 'eletronica-informatica',
    categoryLabel: 'Electrónica e Informática',
    shortDescription: 'Manutenção de portáteis e desktops empresariais, placas-mãe, upgrades e software.',
    detailedDescription:
      'Assistência técnica informática para empresas e particulares em Luanda. Abrangemos reparação de hardware, placas-mãe, fontes, substituição de discos SSD, memória RAM e manutenção preventiva térmica.',
    imageUrl: IMG_ELECTRONICS,
    coveredTypes: ['Computadores portáteis (laptops)', 'Desktops e estações de trabalho', 'All-in-One corporativos', 'Servidores de pequeno porte'],
    commonProblems: [
      'Equipamento não liga ou não apresenta imagem no ecrã',
      'Sobreaquecimento, lentidão extrema ou falhas de disco',
      'Tomada de carregamento danificada ou teclado avariado',
      'Instabilidade no sistema operativo ou perda de conectividade',
    ],
    availableServices: [
      'Diagnóstico de hardware e placa-mãe',
      'Limpeza interna, massa térmica e optimização',
      'Upgrade de SSD e memória RAM',
      'Instalação e configuração de postos de trabalho',
    ],
    seoTitle: 'Reparação de Computadores em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica a computadores portáteis e desktops em Luanda para empresas e particulares.',
  },
  {
    slug: 'perifericos',
    name: 'Periféricos informáticos',
    categoryId: 'eletronica-informatica',
    categoryLabel: 'Electrónica e Informática',
    shortDescription: 'Monitores, UPS de escritório, scanners e impressoras de escritório.',
    detailedDescription:
      'Avaliação técnica e manutenção de periféricos essenciais à continuidade do trabalho em escritórios, lojas e instituições.',
    imageUrl: IMG_ELECTRONICS,
    coveredTypes: ['Monitores LED/LCD', 'UPS e fontes externas', 'Scanners e leitores de escritório', 'Impressoras multifunções'],
    commonProblems: [
      'Monitor pisca ou não liga',
      'UPS não segura carga durante cortes de energia',
      'Falha de alimentação USB ou portas de comunicação',
    ],
    availableServices: [
      'Reparação de fonte interna de monitores',
      'Substituição de baterias e calibração de UPS',
      'Configuração e testes de comunicação',
    ],
    seoTitle: 'Reparação de Periféricos Informáticos em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica para monitores, UPS e periféricos informáticos em Luanda.',
  },
  {
    slug: 'balancas',
    name: 'Balanças comerciais',
    categoryId: 'eletronica-informatica',
    categoryLabel: 'Electrónica e Informática',
    shortDescription: 'Reparação de balanças digitais comerciais de talho, supermercado e armazém.',
    detailedDescription:
      'Assistência técnica para balanças digitais comerciais e etiquetadoras: células de carga, displays, teclados de membrana, fontes e portas de comunicação.',
    imageUrl: IMG_ELECTRONICS,
    coveredTypes: ['Balanças de balcão com visor', 'Balanças etiquetadoras de supermercado', 'Balanças de plataforma até 300 kg'],
    commonProblems: [
      'Erro de leitura de peso ou oscilação constante',
      'Visor apagado ou teclado com teclas inoperacionais',
      'Mecanismo de impressão térmica bloqueado',
      'Bateria interna sem autonomia',
    ],
    availableServices: [
      'Substituição de células de carga e cablagem',
      'Reparação de placa principal e fonte de alimentação',
      'Substituição de teclados e cabeças térmicas',
      'Limpeza técnica e testes de repetibilidade',
    ],
    seoTitle: 'Reparação de Balanças Comerciais em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica de balanças digitais comerciais em Luanda para lojas, talhos e armazéns.',
  },
  {
    slug: 'impressoras-termicas',
    name: 'Impressoras térmicas',
    categoryId: 'eletronica-informatica',
    categoryLabel: 'Electrónica e Informática',
    shortDescription: 'Reparação de impressoras de talões, facturas e etiquetas de código de barras.',
    detailedDescription:
      'Manutenção de impressoras térmicas 58mm, 80mm e de etiquetas para pontos de venda, farmácias e logística, reduzindo paragens de facturação.',
    imageUrl: IMG_ELECTRONICS,
    coveredTypes: ['Impressoras térmicas 80mm de caixa', 'Impressoras portáteis 58mm', 'Impressoras de etiquetas térmicas'],
    commonProblems: [
      'Impressão falhada, linhas em branco ou papel encravado',
      'Guilhotina (cutter) bloqueada',
      'Porta USB, Ethernet ou fonte externa danificada',
      'Sensor de papel não reconhece o rolo',
    ],
    availableServices: [
      'Limpeza técnica e substituição de cabeça térmica',
      'Reparação da guilhotina e sensores ópticos',
      'Reparação de placa lógica e fonte de 24V',
      'Configuração de rede e drivers no ponto de venda',
    ],
    seoTitle: 'Reparação de Impressoras Térmicas em Luanda | Ama Tec',
    seoDescription: 'Assistência técnica para impressoras térmicas de talões e etiquetas em Luanda.',
  },
  {
    slug: 'leitores',
    name: 'Leitores comerciais',
    categoryId: 'eletronica-informatica',
    categoryLabel: 'Electrónica e Informática',
    shortDescription: 'Manutenção de leitores de código de barras 1D/2D com e sem fios.',
    detailedDescription:
      'Diagnóstico e configuração de leitores ópticos e laser utilizados em caixas de supermercado, farmácias e controlo de armazém.',
    imageUrl: IMG_ELECTRONICS,
    coveredTypes: ['Leitores de código de barras 1D/2D', 'Leitores omnidireccionais de balcão', 'Leitores sem fios com base'],
    commonProblems: [
      'Não lê códigos ou não emite sinal sonoro',
      'Cabo USB/RJ45 partido ou base sem carregamento',
      'Desconfiguração de prefixos/sufixos para o software de facturação',
    ],
    availableServices: [
      'Substituição de cabos e verificação óptica',
      'Reprogramação para teclado PT e software POS',
      'Reparação de base de carregamento',
    ],
    seoTitle: 'Assistência a Leitores Comerciais em Luanda | Ama Tec',
    seoDescription: 'Reparação e configuração de leitores de código de barras comerciais em Luanda.',
  },
  {
    slug: 'equipamentos-pos',
    name: 'Equipamentos POS',
    categoryId: 'eletronica-informatica',
    categoryLabel: 'Electrónica e Informática',
    shortDescription: 'Terminais de ponto de venda touch, gavetas de dinheiro e integração periférica.',
    detailedDescription:
      'Suporte técnico completo a equipamentos POS para comércio e restauração em Luanda: terminais táteis, fontes internas, SSDs, interfaces seriais/USB e gavetas automáticas.',
    imageUrl: IMG_ELECTRONICS,
    coveredTypes: ['Terminais POS Touch All-in-One', 'Gavetas de dinheiro RJ11', 'Conjuntos completos de caixa'],
    commonProblems: [
      'Ecrã táctil não responde ou apresenta toques fantasma',
      'Terminal POS não arranca ou aquece em excesso',
      'Gaveta de dinheiro não abre automaticamente na factura',
      'Falha na comunicação com impressora térmica ou balança',
    ],
    availableServices: [
      'Reparação de hardware POS e substituição de touch/SSD',
      'Instalação e ligação completa de ponto de venda',
      'Manutenção preventiva para retalho e restauração',
    ],
    seoTitle: 'Assistência a Equipamentos POS em Luanda | Ama Tec',
    seoDescription: 'Reparação e instalação de terminais POS e equipamentos comerciais em Luanda pela Ama Tec.',
  },
];

export function findEquipmentBySlug(slug?: string): EquipmentItem | undefined {
  if (!slug) return undefined;
  return EQUIPMENT_CATALOG.find((item) => item.slug === slug);
}
