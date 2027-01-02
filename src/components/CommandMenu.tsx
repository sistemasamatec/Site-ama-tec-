import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  Wrench,
  Cpu,
  CalendarCheck,
  FileText,
  ArrowRight,
  Keyboard,
  X,
  Bot,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import {
  UNIFIED_SERVICE_CATEGORIES,
  resolveLegacyServiceRedirectUrl,
} from '../data/serviceCategories';
import { navigateWithTransition, prefetchRoute } from '../lib/routePrefetch';

interface CommandItem {
  id: string;
  group: 'Acções Rápidas' | 'Páginas' | 'Serviços' | 'Equipamentos';
  label: string;
  subtitle: string;
  keywords: string;
  to?: string;
  action?: () => void;
  icon: 'action' | 'page' | 'service' | 'equipment' | 'ai' | 'whatsapp' | 'admin';
}

function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\bair\s*freyer\b/g, 'air fryer')
    .replace(/\bairfryer\b/g, 'air fryer')
    .replace(/\bmicroondas\b/g, 'micro ondas')
    .replace(/\bnobreak\b/g, 'ups')
    .replace(/\bno\s+break\b/g, 'ups')
    .replace(/\bfritadeira\b/g, 'air fryer')
    .replace(/\bcafeteira\b/g, 'maquinas de cafe')
    .replace(/\blavadora\b/g, 'lavar roupa')
    .replace(/\bsecadora\b/g, 'secar roupa')
    .replace(/\besteira\b/g, 'passadeira')
    .replace(/\btv\b/g, 'televisores')
    .replace(/\s+/g, ' ')
    .trim();
}

export function openCommandMenu(showShortcuts = false): void {
  window.dispatchEvent(
    new CustomEvent('amatec:open-command-menu', { detail: { showShortcuts } })
  );
}

export function CommandMenu() {
  const navigate = useNavigate();
  const { settings, equipments: liveEquipments, isAdmin } = useAppContext();
  const [open, setOpen] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const isMac = useMemo(
    () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || ''),
    []
  );
  const modKey = isMac ? '⌘' : 'Ctrl+';

  const allItems = useMemo<CommandItem[]>(() => {
    const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
      'Olá Ama Tec, gostaria de solicitar assistência técnica.'
    )}`;

    const actions: CommandItem[] = [
      {
        id: 'act-schedule',
        group: 'Acções Rápidas',
        label: 'Agendar Assistência Técnica',
        subtitle: 'Abrir formulário integrado ao ERP',
        keywords: 'agendar marcar reparacao visita domicilio oficina',
        to: '/agendamento',
        icon: 'action',
      },
      {
        id: 'act-track',
        group: 'Acções Rápidas',
        label: 'Acompanhar Assistência (Portal Ama Tec 365)',
        subtitle: 'Aceder ao Portal do Cliente no ERP oficial',
        keywords: 'rastrear codigo pedido acompanhar estado portal erp 365',
        to: '/portal-cliente',
        icon: 'action',
      },
      {
        id: 'act-ai',
        group: 'Acções Rápidas',
        label: 'Abrir Assistente Técnico IA',
        subtitle: 'Triagem rápida de avarias e registo no ERP',
        keywords: 'ia assistente chat diagnostico ajuda',
        icon: 'ai',
        action: () => {
          window.dispatchEvent(new CustomEvent('amatec:open-ai-assistant'));
        },
      },
      {
        id: 'act-wa',
        group: 'Acções Rápidas',
        label: 'Falar por WhatsApp',
        subtitle: settings.whatsappNumber,
        keywords: 'whatsapp telefone contacto mensagem',
        icon: 'whatsapp',
        action: () => {
          window.location.href = whatsappHref;
        },
      },
    ];

    if (isAdmin) {
      actions.push(
        { id: 'act-admin', group: 'Acções Rápidas', label: 'Abrir Painel ERP Admin', subtitle: 'Gestão de pedidos, ordens de serviço e conteúdos', keywords: 'admin administrador erp painel gestao gestao-amatec /gestao-amatec logotipo', to: '/gestao-amatec', icon: 'admin' },
        { id: 'pg-ads-studio', group: 'Acções Rápidas', label: 'Criador de Anúncios (Admin)', subtitle: 'Gerar cartazes 4:5, 1:1, 9:16, 16:9 e 16:10', keywords: 'criar anuncio redes sociais instagram facebook whatsapp cartaz 16:10 air fryer', to: '/gestao-amatec?aba=promotions', icon: 'admin' },
      );
    }

    const pages: CommandItem[] = [
      { id: 'pg-home', group: 'Páginas', label: 'Página Inicial', subtitle: 'Visão geral Ama Tec Luanda', keywords: 'inicio home principal', to: '/', icon: 'page' },
      { id: 'pg-promos', group: 'Páginas', label: 'Promoções & Campanhas', subtitle: 'Anúncios activos e cartazes oficiais da Ama Tec', keywords: 'promocoes campanhas anuncios cartaz banner destaque desconto', to: '/#promocoes', icon: 'page' },
      { id: 'pg-about', group: 'Páginas', label: 'Sobre Nós', subtitle: 'Identidade institucional e valores técnicos', keywords: 'sobre empresa historia nif', to: '/sobre-nos', icon: 'page' },
      { id: 'pg-how', group: 'Páginas', label: 'Como Funciona', subtitle: 'Fluxo de diagnóstico, orçamento e reparação', keywords: 'processo fluxo garantia etapas', to: '/como-funciona', icon: 'page' },
      { id: 'pg-portfolio', group: 'Páginas', label: 'Portfólio & Galeria', subtitle: 'Intervenções documentadas em fotos e vídeos', keywords: 'portfolio galeria fotos trabalhos casos antes depois', to: '/portfolio', icon: 'page' },
      { id: 'pg-videos', group: 'Páginas', label: 'Galeria de Vídeos (YouTube & Redes Sociais)', subtitle: 'Vídeos técnicos e canais oficiais Ama Tec', keywords: 'videos youtube facebook instagram tiktok linkedin galeria', to: '/portfolio?aba=videos', icon: 'page' },
      { id: 'pg-results', group: 'Páginas', label: 'Resultados e Qualidade', subtitle: 'Padrões operacionais e compromissos', keywords: 'resultados qualidade metricas', to: '/resultados', icon: 'page' },
      { id: 'pg-blog', group: 'Páginas', label: 'Blogue Técnico', subtitle: 'Guias práticos e prevenção de avarias', keywords: 'blog blogue artigos dicas manutencao', to: '/blog', icon: 'page' },
      { id: 'pg-faq', group: 'Páginas', label: 'Perguntas Frequentes (FAQ)', subtitle: 'Deslocação, orçamento, equipamentos e atendimento', keywords: 'faq perguntas frequentes duvidas deslocacao orcamento garantia', to: '/faq', icon: 'page' },
      { id: 'pg-contact', group: 'Páginas', label: 'Contactos e Localização', subtitle: 'Golf 2, Rua dos Príncipes, Luanda', keywords: 'contactos morada mapa telefone email', to: '/contactos', icon: 'page' },
      { id: 'pg-maps', group: 'Páginas', label: 'Google Maps & Localização', subtitle: 'Mapa interactivo real e rotas até à oficina Ama Tec', keywords: 'google maps mapa localizacao gps direcoes rota golf 2', to: '/contactos?aba=mapa', icon: 'page' },
      { id: 'pg-careers', group: 'Páginas', label: 'Ama Tec Carreiras — Trabalhe Connosco', subtitle: 'Portal de recrutamento, vagas, estágios e banco de talentos', keywords: 'carreiras emprego trabalho vagas recrutamento curriculo cv estagio', to: '/carreiras', icon: 'page' },
      { id: 'pg-careers-jobs', group: 'Páginas', label: 'Vagas e Oportunidades', subtitle: 'Pesquisar vagas abertas e candidatura espontânea', keywords: 'vagas emprego oportunidades candidatura', to: '/carreiras/vagas', icon: 'page' },
      { id: 'pg-careers-internships', group: 'Páginas', label: 'Programa de Estágios Ama Tec', subtitle: 'Estágios curriculares e profissionais em Luanda', keywords: 'estagio curricular profissional escola instituto universidade', to: '/carreiras/estagios', icon: 'page' },
      { id: 'pg-careers-apply', group: 'Páginas', label: 'Enviar Candidatura / CV (PDF)', subtitle: 'Submeter currículo directamente ao Ama Tec 365 RH', keywords: 'enviar cv curriculo candidatura emprego', to: '/carreiras/candidatura', icon: 'action' },
      { id: 'pg-careers-track', group: 'Páginas', label: 'Acompanhar Candidatura', subtitle: 'Consultar estado do processo selectivo com código e OTP', keywords: 'acompanhar candidatura processo seletivo otp codigo', to: '/carreiras/acompanhar', icon: 'action' },
      { id: 'pg-privacy', group: 'Páginas', label: 'Política de Privacidade', subtitle: 'Protecção de dados e lei angolana', keywords: 'privacidade dados lei termos', to: '/politica-de-privacidade', icon: 'page' },
      { id: 'pg-cookies', group: 'Páginas', label: 'Política de Cookies', subtitle: 'Armazenamento local técnico e privacidade', keywords: 'cookies armazenamento local turnstile', to: '/cookies', icon: 'page' },
    ];

    const unifiedCategories: CommandItem[] = UNIFIED_SERVICE_CATEGORIES.map((cat) => ({
      id: `cat-${cat.id}`,
      group: 'Serviços',
      label: `${cat.number}. ${cat.title}`,
      subtitle: `${cat.groupLabel} · ${cat.coveredEquipments.slice(0, 2).join(', ')}`,
      keywords: `${cat.title} ${cat.shortTitle} ${cat.groupLabel} ${cat.coveredEquipments.join(' ')} ${cat.commonProblems.join(' ')} ${cat.legacySlugs.join(' ')}`,
      to: `/servicos#${cat.id}`,
      icon: 'service',
    }));

    const seenEquipmentSlugs = new Set<string>();
    const equipment: CommandItem[] = liveEquipments
      .filter((eq) => {
        if (seenEquipmentSlugs.has(eq.slug)) return false;
        seenEquipmentSlugs.add(eq.slug);
        return true;
      })
      .map((eq) => ({
        id: `eq-${eq.slug}`,
        group: 'Equipamentos',
        label: eq.name,
        subtitle: `${eq.categoryLabel} · ${eq.coveredTypes.slice(0, 2).join(', ')}`,
        keywords: `${eq.name} ${eq.categoryLabel} ${eq.coveredTypes.join(' ')} ${eq.commonProblems.join(' ')}`,
        to: resolveLegacyServiceRedirectUrl(eq.slug),
        icon: 'equipment',
      }));

    return [...actions, ...pages, ...unifiedCategories, ...equipment];
  }, [settings.whatsappNumber, liveEquipments, isAdmin]);

  const filtered = useMemo(() => {
    const q = normalizeSearch(queryText);
    if (!q) {
      // Show Quick Actions + core pages + first few services/equipment on initial open
      return allItems.filter(
        (it) => it.group === 'Acções Rápidas' || it.group === 'Páginas' || it.group === 'Serviços'
      ).slice(0, 14);
    }

    const cleanedQ = q
      .replace(/^\/+/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/[.,!?;:]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const cleanedTokens = cleanedQ.split(/\s+/).filter(Boolean);
    const adminPhrases = [
      'adm',
      'admin',
      'administracao',
      'administrador',
      'administrativo',
      'gestao',
      'gestao amatec',
      'gestao ama tec',
      'painel',
      'erp',
      'cms',
      'login',
    ];
    const adminCoreWords = new Set([
      'adm',
      'admin',
      'administracao',
      'administrador',
      'administrativo',
      'gestao',
      'painel',
      'erp',
      'cms',
      'login',
    ]);
    const isDirectAdminQuery =
      cleanedQ.length >= 3 &&
      (adminPhrases.some((phrase) => cleanedQ === phrase || cleanedQ.startsWith(`${phrase} `)) ||
        cleanedTokens.some((t) => adminCoreWords.has(t)));

    const tokens = cleanedTokens.length > 0 ? cleanedTokens : q.split(/\s+/).filter(Boolean);
    const seenUrls = new Set<string>();
    const rankedMatches = allItems
      .map((it) => {
        const labelNorm = normalizeSearch(it.label);
        const subtitleNorm = normalizeSearch(it.subtitle);
        const kwNorm = normalizeSearch(it.keywords);
        const groupNorm = normalizeSearch(it.group);
        const hay = `${labelNorm} ${subtitleNorm} ${kwNorm} ${groupNorm}`;
        if (!tokens.every((t) => hay.includes(t))) return null;

        let score = 0;
        if (labelNorm === cleanedQ) score += 100;
        else if (labelNorm.includes(cleanedQ)) score += 60;
        else if (kwNorm.includes(cleanedQ)) score += 30;
        if (tokens.every((t) => labelNorm.includes(t))) score += 25;
        if (it.group === 'Serviços') score += 15;
        if (it.group === 'Acções Rápidas') score += 10;
        if (it.group === 'Páginas') score += 8;
        return { it, score };
      })
      .filter((entry): entry is { it: CommandItem; score: number } => entry !== null)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.it)
      .filter((it) => {
        if (!it.to) return true;
        if (seenUrls.has(it.to)) return false;
        seenUrls.add(it.to);
        return true;
      })
      .slice(0, 20);

    if (!isAdmin && isDirectAdminQuery) {
      const hiddenAdminItem: CommandItem = {
        id: 'hidden-admin-login',
        group: 'Acções Rápidas',
        label: 'Login Administrativo — Ama Tec',
        subtitle: 'Acesso reservado à gestão do site (/gestao-amatec)',
        keywords: 'adm admin administrador gestao gestao-amatec /gestao-amatec login painel erp cms',
        to: '/gestao-amatec',
        icon: 'admin',
      };
      return [hiddenAdminItem, ...rankedMatches].slice(0, 20);
    }

    return rankedMatches;
  }, [allItems, queryText, isAdmin]);

  useEffect(() => {
    setActiveIndex(0);
  }, [queryText, open]);

  const executeItem = useCallback(
    (item: CommandItem) => {
      setOpen(false);
      setShowShortcutsHelp(false);
      if (item.action) {
        item.action();
      } else if (item.to) {
        navigateWithTransition(navigate, item.to, { direction: 'forward' });
      }
    },
    [navigate]
  );

  // Prefetch highlighted route while navigating the command menu
  useEffect(() => {
    if (!open) return;
    const active = filtered[activeIndex];
    if (active?.to) {
      prefetchRoute(active.to);
    }
  }, [open, activeIndex, filtered]);

  // Global keyboard shortcuts: Cmd/Ctrl+K, '/', '?', 'Esc'
  useEffect(() => {
    const onCustomOpen = (e: Event) => {
      const custom = e as CustomEvent<{ showShortcuts?: boolean }>;
      setOpen(true);
      setShowShortcutsHelp(Boolean(custom.detail?.showShortcuts));
      setQueryText('');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowShortcutsHelp(false);
        setOpen((prev) => !prev);
        return;
      }

      if (!isTyping && !open && e.key === '/') {
        e.preventDefault();
        setShowShortcutsHelp(false);
        setOpen(true);
        return;
      }

      if (!isTyping && !open && e.key === '?') {
        e.preventDefault();
        setShowShortcutsHelp(true);
        setOpen(true);
        return;
      }

      if (open && e.key === 'Escape') {
        e.preventDefault();
        if (showShortcutsHelp) {
          setShowShortcutsHelp(false);
        } else {
          setOpen(false);
        }
      }
    };

    window.addEventListener('amatec:open-command-menu', onCustomOpen);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('amatec:open-command-menu', onCustomOpen);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, showShortcutsHelp]);

  useEffect(() => {
    if (open && !showShortcutsHelp) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open, showShortcutsHelp]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      executeItem(filtered[activeIndex]);
    } else if (e.key === '?' && !queryText) {
      e.preventDefault();
      setShowShortcutsHelp((v) => !v);
    }
  };

  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-cmd-idx="${activeIndex}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  const renderIcon = (kind: CommandItem['icon']) => {
    switch (kind) {
      case 'action':
        return <CalendarCheck className="w-4 h-4 text-[#123E68]" />;
      case 'service':
        return <Wrench className="w-4 h-4 text-[#123E68]" />;
      case 'equipment':
        return <Cpu className="w-4 h-4 text-[#0B1F3A]" />;
      case 'ai':
        return <Bot className="w-4 h-4 text-[#F2B84B]" />;
      case 'whatsapp':
        return <MessageCircle className="w-4 h-4 text-[#16A34A]" />;
      case 'admin':
        return <ShieldCheck className="w-4 h-4 text-[#123E68]" />;
      default:
        return <FileText className="w-4 h-4 text-slate-500" />;
    }
  };

  const shortcutsList = [
    { keys: `${modKey}K`, desc: 'Abrir pesquisa rápida e navegação' },
    { keys: '/', desc: 'Pesquisar equipamentos e serviços' },
    { keys: '↑ ↓', desc: 'Navegar pelos resultados' },
    { keys: '↵', desc: 'Abrir página ou acção seleccionada' },
    { keys: '?', desc: 'Mostrar ou ocultar dicas de atalhos' },
    { keys: 'Esc', desc: 'Fechar menu ou painel activo' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-[10vh] px-3 sm:px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pesquisa rápida e comandos Ama Tec"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-[#0B1F3A]/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }}
            className="relative z-10 w-full sm:max-w-xl bg-white border border-slate-200 rounded-2xl sm:squircle-xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                ref={inputRef}
                type="search"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  if (showShortcutsHelp) setShowShortcutsHelp(false);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Pesquisar equipamento, serviço, página ou acção..."
                aria-label="Pesquisar no site Ama Tec"
                className="flex-1 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              <button
                type="button"
                onClick={() => setShowShortcutsHelp((v) => !v)}
                aria-label="Ver dicas de atalhos de teclado"
                className={`hit-slop inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                  showShortcutsHelp
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:text-[#0B1F3A]'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Atalhos</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar pesquisa rápida"
                className="hit-slop p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0B1F3A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {showShortcutsHelp ? (
              <div className="p-5 space-y-3 bg-[#F5F8FB] max-h-[60vh] overflow-y-auto">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Dicas de atalhos de teclado
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowShortcutsHelp(false)}
                    className="text-xs font-semibold text-[#123E68] hover:underline"
                  >
                    Voltar à pesquisa
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {shortcutsList.map((sc) => (
                    <div
                      key={sc.keys}
                      className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5"
                    >
                      <span className="text-xs text-slate-700">{sc.desc}</span>
                      <kbd className="px-2 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-[11px] font-semibold text-[#0B1F3A] shrink-0">
                        {sc.keys}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div ref={listRef} className="max-h-[58vh] sm:max-h-[380px] overflow-y-auto p-2 space-y-1">
                {filtered.length === 0 ? (
                  <div className="py-10 px-4 text-center space-y-2">
                    <p className="text-sm font-semibold text-[#0B1F3A]">
                      Sem resultados para &ldquo;{queryText}&rdquo;
                    </p>
                    <p className="text-xs text-slate-500">
                      Pode agendar avaliação para qualquer equipamento electrónico ou industrial.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigateWithTransition(navigate, '/agendamento');
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold"
                    >
                      Ir para Agendamento
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  filtered.map((item, idx) => {
                    const prevGroup = idx > 0 ? filtered[idx - 1].group : null;
                    const isActive = idx === activeIndex;
                    return (
                      <React.Fragment key={item.id}>
                        {item.group !== prevGroup && (
                          <p className="px-3 pt-2 pb-1 text-[11px] font-bold text-slate-400">
                            {item.group}
                          </p>
                        )}
                        <button
                          type="button"
                          data-cmd-idx={idx}
                          onMouseEnter={() => {
                            setActiveIndex(idx);
                            if (item.to) prefetchRoute(item.to);
                          }}
                          onClick={() => executeItem(item)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${
                            isActive
                              ? 'bg-[#0B1F3A] text-white'
                              : 'text-[#0B1F3A] hover:bg-[#F5F8FB]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isActive ? 'bg-white/15' : 'bg-[#F5F8FB] border border-slate-200'
                              }`}
                            >
                              {renderIcon(item.icon)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{item.label}</p>
                              <p
                                className={`text-[11px] truncate ${
                                  isActive ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {item.subtitle}
                              </p>
                            </div>
                          </div>
                          <ArrowRight
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-[#F2B84B]' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      </React.Fragment>
                    );
                  })
                )}
              </div>
            )}

            <div className="hidden sm:flex items-center justify-between px-4 py-2 bg-[#F5F8FB] border-t border-slate-200 text-[11px] text-slate-500">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-mono text-[10px]">↑↓</kbd>
                  <span>Navegar</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-mono text-[10px]">↵</kbd>
                  <span>Abrir</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-mono text-[10px]">?</kbd>
                  <span>Atalhos</span>
                </span>
              </div>
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-mono text-[10px]">Esc</kbd>
                <span>Fechar</span>
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
