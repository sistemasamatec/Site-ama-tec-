import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, MessageCircle, Search } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { useAppContext } from '../context/AppContext';
import { FAQ_CATEGORIES, FAQ_ENTRIES, buildFaqPageJsonLd } from '../data/faq';

export function FaqPage() {
  const { settings, trackEvent } = useAppContext();
  const [category, setCategory] = useState<string>('Todas');
  const [queryText, setQueryText] = useState('');
  const [openId, setOpenId] = useState<string>(FAQ_ENTRIES[0].id);

  const filtered = useMemo(() => {
    const q = queryText
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return FAQ_ENTRIES.filter((entry) => {
      if (category !== 'Todas' && entry.category !== category) return false;
      if (!q) return true;
      const hay = `${entry.question} ${entry.answer} ${entry.category}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [category, queryText]);

  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    'Olá Ama Tec, tenho uma dúvida sobre assistência técnica.'
  )}`;

  const faqJsonLd = useMemo(() => buildFaqPageJsonLd(), []);

  return (
    <>
      <SEOHead
        title="Perguntas Frequentes (FAQ) | Ama Tec Luanda"
        description="Tire dúvidas sobre deslocação gratuita, diagnóstico técnico, orçamento prévio, equipamentos reparados e acompanhamento de pedidos na Ama Tec em Luanda."
        path="/faq"
        jsonLd={faqJsonLd}
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-semibold text-[#F2B84B]">Apoio ao Cliente · Política Clara</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Perguntas frequentes</h1>
          <p className="text-slate-300 max-w-2xl leading-relaxed">
            Respostas directas sobre como funciona a assistência técnica da Ama Tec em Luanda, incluindo política de deslocação, diagnóstico, orçamento e acompanhamento no ERP.
          </p>
        </div>
      </section>

      <section className="max-w-[1000px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Filtros e pesquisa */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Pesquisar dúvida (ex: deslocação, orçamento, placas, empresas...)"
              aria-label="Pesquisar nas perguntas frequentes"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FAQ_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  category === cat
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-[#F5F8FB] text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Lista de acordeões */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <p className="text-base font-bold text-[#0B1F3A]">
              Nenhuma pergunta encontrada para a sua pesquisa.
            </p>
            <p className="text-sm text-slate-600">
              Fale directamente com a nossa equipa técnica pelo WhatsApp ou consulte os contactos.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setQueryText('');
                  setCategory('Todas');
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] cursor-pointer"
              >
                Mostrar todas
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', '/faq')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Falar com um técnico
              </a>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-200 overflow-hidden">
            {filtered.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                    className="w-full px-6 py-5 text-left flex items-start justify-between gap-4 hover:bg-[#F5F8FB] transition-colors cursor-pointer"
                  >
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold text-[#123E68]">{item.category}</p>
                      <h2 className="text-base font-bold text-[#0B1F3A] leading-snug">
                        {item.question}
                      </h2>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 mt-1 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#0B1F3A]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-6 text-sm text-slate-600 leading-relaxed max-w-3xl">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* CTA de apoio */}
        <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight">Ainda tem alguma questão?</h2>
            <p className="text-sm text-slate-300">
              Não cobramos deslocação em Luanda. Solicite assistência ou fale directamente com um técnico.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click', '/faq')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Falar com um técnico
            </a>
            <Link
              to="/agendamento"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-xs font-bold hover:bg-[#eab03e] whitespace-nowrap"
            >
              Solicitar assistência
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
