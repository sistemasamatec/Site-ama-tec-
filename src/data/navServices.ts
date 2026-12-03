export type NavServiceIcon =
  | 'Wrench'
  | 'CalendarCheck'
  | 'Settings'
  | 'PackageCheck'
  | 'CircuitBoard'
  | 'Cpu'
  | 'SlidersHorizontal'
  | 'Factory'
  | 'Zap'
  | 'Monitor'
  | 'LayoutGrid'
  | 'ListChecks';

export interface NavServiceItem {
  title: string;
  subtitle: string;
  icon: NavServiceIcon;
  to: string;
}

/** Itens do mega-menu "Serviços" (barra flutuante). As rotas /servicos/:slug têm de existir em SERVICES_CATALOG. */
export const NAV_SERVICE_ITEMS: NavServiceItem[] = [
  { title: 'Reparação de electrodomésticos', subtitle: 'Lavar, secar, cozinhar e TV', icon: 'Wrench', to: '/servicos/reparacao-electrodomesticos' },
  { title: 'Manutenção preventiva', subtitle: 'Inspecções periódicas', icon: 'CalendarCheck', to: '/servicos/manutencao-preventiva' },
  { title: 'Manutenção correctiva', subtitle: 'Avarias e urgências', icon: 'Settings', to: '/servicos/manutencao-correctiva' },
  { title: 'Instalação de equipamentos', subtitle: 'Montagem e testes', icon: 'PackageCheck', to: '/servicos/instalacao-equipamentos' },
  { title: 'Assistência electrónica', subtitle: 'Diagnóstico de circuitos', icon: 'CircuitBoard', to: '/servicos/assistencia-eletronica' },
  { title: 'Reparação de placas', subtitle: 'Recuperação em laboratório', icon: 'Cpu', to: '/servicos/reparacao-placas-eletronicas' },
  { title: 'Sistemas de comando', subtitle: 'Accionamentos e sensores', icon: 'SlidersHorizontal', to: '/servicos/sistemas-comando' },
  { title: 'Assistência industrial', subtitle: 'Equipamentos trifásicos', icon: 'Factory', to: '/servicos/assistencia-industrial' },
  { title: 'Instalações eléctricas', subtitle: 'Quadros e protecções', icon: 'Zap', to: '/servicos/instalacoes-eletricas' },
  { title: 'Informática e comercial', subtitle: 'Computadores, POS, balanças', icon: 'Monitor', to: '/servicos/informatica-comercial' },
  { title: 'Equipamentos', subtitle: 'Ver o catálogo completo', icon: 'LayoutGrid', to: '/equipamentos' },
  { title: 'Como funciona', subtitle: 'Do pedido à entrega', icon: 'ListChecks', to: '/como-funciona' },
];
