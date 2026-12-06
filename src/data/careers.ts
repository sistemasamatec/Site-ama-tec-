import type {
  CandidateApplicationStatus,
  CareerOpportunityType,
  CareerWorkSchedule,
  JobPostingRecord,
} from '../types/erp';

export const CAREERS_BRAND = {
  portalName: 'AMA TEC CARREIRAS — Trabalhe Connosco',
  missionStatement:
    'A AMA TEC tem como missão prestar serviços técnicos de excelência, com foco na qualidade, rapidez, segurança e inovação, contribuindo para o desenvolvimento tecnológico e profissional em Angola.',
  foundingYear: 2019,
  location: 'Golf II, Kilamba-Kiaxi, Luanda, Angola',
  email: 'geral@amatec.ao',
  retentionMonths: 24,
} as const;

export interface CareerAreaItem {
  id: string;
  name: string;
  summary: string;
  acceptsInternship: boolean;
}

/** 12 áreas profissionais oficiais da Ama Tec (mostradas como áreas de actuação e banco de talentos, nunca como vagas abertas fictícias). */
export const CAREER_AREAS: CareerAreaItem[] = [
  {
    id: 'tecnicos-eletronica',
    name: 'Técnicos de Electrónica',
    summary: 'Diagnóstico instrumental, análise de circuitos electrónicos e recuperação em bancada.',
    acceptsInternship: true,
  },
  {
    id: 'eletrotecnia-energia',
    name: 'Eletrotecnia & Energia',
    summary: 'Instalações eléctricas, quadros de comando, protecção eléctrica e sistemas de potência.',
    acceptsInternship: true,
  },
  {
    id: 'reparacao-eletrodomesticos',
    name: 'Reparação de Electrodomésticos',
    summary: 'Manutenção e reparação de máquinas de lavar, secadoras, placas, fornos e televisores.',
    acceptsInternship: true,
  },
  {
    id: 'frio-climatizacao',
    name: 'Refrigeração & Climatização',
    summary: 'Assistência a câmaras frias, congeladores comerciais, expositores refrigerados e AVAC.',
    acceptsInternship: true,
  },
  {
    id: 'equipamentos-industriais',
    name: 'Equipamentos Comerciais e Industriais',
    summary: 'Fornos combinados, lavandaria industrial, cozinhas profissionais e sistemas trifásicos.',
    acceptsInternship: true,
  },
  {
    id: 'informatica-sistemas',
    name: 'Informática & Sistemas POS',
    summary: 'Computadores, servidores locais, terminais POS, balanças e impressoras térmicas.',
    acceptsInternship: true,
  },
  {
    id: 'automacao-comando',
    name: 'Automação & Controlo Industrial',
    summary: 'Sensores, variadores de frequência, relés de controlo e sistemas de comando.',
    acceptsInternship: true,
  },
  {
    id: 'engenharia-desenvolvimento',
    name: 'Engenharia & Desenvolvimento Técnico',
    summary: 'Padronização de processos, engenharia de manutenção e suporte técnico avançado.',
    acceptsInternship: true,
  },
  {
    id: 'atendimento-recepcao',
    name: 'Atendimento ao Cliente & Recepção Técnica',
    summary: 'Triagem inicial de equipamentos, acompanhamento de clientes e emissão de protocolos.',
    acceptsInternship: true,
  },
  {
    id: 'logistica-operacoes',
    name: 'Logística & Operações de Campo',
    summary: 'Coordenação de deslocações técnicas, gestão de peças sobressalentes e oficina.',
    acceptsInternship: false,
  },
  {
    id: 'administracao-rh-financas',
    name: 'Administração, Finanças & RH',
    summary: 'Gestão administrativa, facturação no Ama Tec 365, compras e recursos humanos.',
    acceptsInternship: true,
  },
  {
    id: 'comercial-marketing',
    name: 'Comercial, Contratos & Comunicação',
    summary: 'Parcerias empresariais, contratos de manutenção preventiva e comunicação digital.',
    acceptsInternship: true,
  },
];

export const OPPORTUNITY_TYPE_LABELS: Record<CareerOpportunityType, string> = {
  emprego: 'Emprego',
  'estagio-curricular': 'Estágio Curricular',
  'estagio-profissional': 'Estágio Profissional',
  'candidatura-espontanea': 'Candidatura Espontânea',
};

export const WORK_SCHEDULE_LABELS: Record<CareerWorkSchedule, string> = {
  'tempo-integral': 'Tempo Integral',
  'tempo-parcial': 'Tempo Parcial',
  flexivel: 'Horário Flexível',
  estagio: 'Regime de Estágio',
};

export const EDUCATION_LEVEL_OPTIONS = [
  'Ensino Médio Técnico',
  'Ensino Médio Geral',
  'Frequência Universitária',
  'Bacharelato / Licenciatura',
  'Mestrado / Pós-graduação',
  'Certificação Profissional INEFOP / Equivalente',
] as const;

export const EXPERIENCE_LEVEL_OPTIONS = [
  'Sem experiência / Primeiro emprego',
  'Até 1 ano',
  '1 a 3 anos',
  '3 a 5 anos',
  'Mais de 5 anos',
] as const;

export const CANDIDATE_STATUS_ORDER: CandidateApplicationStatus[] = [
  'Candidatura recebida',
  'Em triagem',
  'Avaliação técnica',
  'Entrevista agendada',
  'Selecionado',
  'Banco de talentos',
  'Não selecionado',
];

export const RECRUITMENT_STEPS = [
  {
    step: '01',
    title: 'Submissão da Candidatura',
    description:
      'Preenchimento do formulário online com formação, experiência, competências, currículo em PDF e consentimento de privacidade.',
  },
  {
    step: '02',
    title: 'Triagem Curricular (RH)',
    description:
      'Análise documental e alinhamento do perfil académico e profissional com os requisitos da vaga ou programa de estágio.',
  },
  {
    step: '03',
    title: 'Avaliação Técnica ou Prática',
    description:
      'Para funções operacionais e de laboratório, realizamos provas diagnósticas de electrónica, segurança eléctrica ou estudo de caso.',
  },
  {
    step: '04',
    title: 'Entrevista Técnica e Institucional',
    description:
      'Conversa presencial na sede em Golf II (ou por videoconferência) sobre cultura de qualidade, rigor e expectativas.',
  },
  {
    step: '05',
    title: 'Decisão, Admissão ou Banco de Talentos',
    description:
      'Comunicação transparente do resultado através do código de acompanhamento e integração no Ama Tec 365.',
  },
] as const;

export const AMA_TEC_VALUES = [
  {
    title: 'Qualidade & Rigor Instrumental',
    description:
      'Cada intervenção assenta em diagnóstico técnico real, medições precisas e responsabilidade sobre o serviço prestado.',
  },
  {
    title: 'Segurança Operacional',
    description:
      'Cumprimento rigoroso de normas de segurança eléctrica, protecção individual e procedimentos em bancada e campo.',
  },
  {
    title: 'Inovação & Aprendizagem Contínua',
    description:
      'Acompanhamento constante da evolução de placas inverter, automação comercial e ferramentas de gestão ERP.',
  },
  {
    title: 'Desenvolvimento em Angola',
    description:
      'Desde 2019 apostamos na formação prática de jovens técnicos angolanos através de estágios e mentoria em oficina.',
  },
] as const;

export const INTERNSHIP_PROGRAM_INFO = {
  curricularTitle: 'Estágio Curricular (Escolas Médias Técnicas & Universidades)',
  curricularSummary:
    'Destinado a estudantes finalistas de Institutos Médios Politécnicos, Centros de Formação Técnica e Universidades que necessitem cumprir estágio supervisionado obrigatório para conclusão do curso.',
  professionalTitle: 'Estágio Profissional (Recém-Formados)',
  professionalSummary:
    'Programa orientado para recém-licenciados ou técnicos médios que procuram a primeira experiência prática estruturada em ambiente real de assistência técnica, engenharia, informática ou gestão.',
  institutions: [
    'Institutos Médios Politécnicos e Industriais de Luanda',
    'Universidades e Institutos Superiores de Engenharia e Tecnologia',
    'Centros de Formação Profissional acreditados (INEFOP e parceiros)',
  ],
  requiredDocs: [
    'Curriculum Vitae actualizado em formato PDF',
    'Carta ou Declaração oficial da instituição de ensino (para Estágio Curricular)',
    'Cópia do Bilhete de Identidade (BI)',
    'Certificado de habilitações ou histórico académico recente',
  ],
  partnerNote:
    'As candidaturas de estágio são encaminhadas directamente para o módulo de Estágios do Ama Tec 365 para avaliação conjunta entre RH e coordenação técnica.',
} as const;

export const CAREERS_FAQS = [
  {
    q: 'Como posso candidatar-me se não existir nenhuma vaga publicada para a minha área?',
    a: 'Pode submeter uma Candidatura Espontânea no portal (/carreiras/candidatura?tipo=candidatura-espontanea). Ao aceitar opcionalmente a inclusão no Banco de Talentos Ama Tec, o seu perfil fica disponível até 24 meses para futuras aberturas compatíveis.',
  },
  {
    q: 'Quais os formatos de documentos aceites no envio do currículo?',
    a: 'O Curriculum Vitae principal deve ser enviado em PDF (até 5 MB). Documentos complementares como declarações escolares, certificados ou cartas de apresentação são aceites em PDF, JPG ou PNG em armazenamento privado protegido.',
  },
  {
    q: 'Como acompanho o estado da minha candidatura após enviar?',
    a: 'Após a submissão recebe um código único (ex.: AT-CAND-2026-XXXXXX). Aceda a "Acompanhar Candidatura", introduza o código e o seu email ou telefone registado e valide o código de verificação temporário (OTP) para consultar o estado actualizado.',
  },
  {
    q: 'A Ama Tec cobra alguma taxa para participar nos processos de recrutamento ou estágio?',
    a: 'Não. Todos os processos de recrutamento, avaliação técnica e programas de estágio da Ama Tec são 100% gratuitos. Desconfie de qualquer contacto que solicite pagamentos em nome da empresa.',
  },
  {
    q: 'Que áreas aceitam estagiários curriculares e profissionais?',
    a: 'Aceitamos estágios nas áreas de Electrónica, Eletrotecnia, Reparação de Electrodomésticos, Refrigeração, Equipamentos Industriais, Informática/POS, Automação, Engenharia, Atendimento e Administração/Comercial, mediante disponibilidade de supervisores técnicos.',
  },
] as const;

export function isJobExpired(job: Pick<JobPostingRecord, 'closingDate' | 'status'>): boolean {
  if (job.status !== 'aberta') return true;
  if (!job.closingDate) return false;
  const today = new Date().toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(job.closingDate)) {
    return job.closingDate < today;
  }
  return false;
}

export function isJobPubliclyActive(
  job: Pick<JobPostingRecord, 'published' | 'status' | 'closingDate'>
): boolean {
  return Boolean(job.published && job.status === 'aberta' && !isJobExpired(job));
}

export function buildJobPostingJsonLd(
  job: JobPostingRecord,
  canonicalBase = 'https://amatec.ao'
): Record<string, unknown> {
  const empTypeMap: Record<JobPostingRecord['workSchedule'], string> = {
    'tempo-integral': 'FULL_TIME',
    'tempo-parcial': 'PART_TIME',
    flexivel: 'OTHER',
    estagio: 'INTERN',
  };

  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    identifier: {
      '@type': 'PropertyValue',
      name: 'Ama Tec',
      value: job.code,
    },
    datePosted: (job.publishedAt || new Date().toISOString().slice(0, 10)).slice(0, 10),
    validThrough: job.closingDate,
    employmentType:
      job.opportunityType === 'estagio-curricular' || job.opportunityType === 'estagio-profissional'
        ? 'INTERN'
        : empTypeMap[job.workSchedule] || 'FULL_TIME',
    hiringOrganization: {
      '@type': 'Organization',
      name: 'AMA TEC PRESTAÇÃO DE SERVIÇOS & COMÉRCIO GERAL (SU)',
      sameAs: canonicalBase,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Golf II, Kilamba-Kiaxi',
        addressLocality: job.location || 'Luanda',
        addressCountry: 'AO',
      },
    },
    url: `${canonicalBase}/carreiras/vaga/${job.slug}`,
  };
}
