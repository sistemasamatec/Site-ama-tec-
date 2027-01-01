import { Link } from 'react-router-dom';
import { ArrowRight, Building2, ShieldCheck, Wrench } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { SkeletonImage } from '../components/Skeleton';
import { AMA_TEC_INFO, DEFAULT_SITE_SETTINGS } from '../data/defaultContent';
import { useAppContext } from '../context/AppContext';
import { isSafeImageUrl } from '../lib/mediaHelpers';

export function AboutPage() {
  const { settings } = useAppContext();
  return (
    <>
      <SEOHead
        title="Sobre a Ama Tec — Assistência Técnica em Luanda"
        description="Conheça a AMA TEC PRESTAÇÃO DE SERVIÇOS & COMÉRCIO GERAL (SU), assistência técnica de equipamentos electrónicos em Luanda, Angola. NIF 5001399837."
        path="/sobre-nos"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">
            Identidade Institucional · NIF {AMA_TEC_INFO.nif}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-3xl">
            Sobre a Ama Tec Prestação de Serviços & Comércio Geral (SU)
          </h1>
          <p className="text-slate-300 mt-4 max-w-2xl leading-relaxed">
            Dedicamo-nos à assistência técnica de equipamentos electrónicos em Luanda, combinando diagnóstico instrumental rigoroso, transparência orçamental e gestão operacional integrada ao nosso ERP.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl font-bold text-[#0B1F3A]">A nossa actividade principal</h2>
            <p className="text-slate-600 leading-relaxed">
              A Ama Tec presta serviços de <strong>reparação, manutenção e instalação</strong> para equipamentos domésticos, comerciais e industriais, abrangendo também electrónica de potência, placas electrónicas e informática comercial.
            </p>
            <p className="text-slate-600 leading-relaxed">
              Trabalhamos para clientes particulares, empresas, restaurantes, hotéis, clínicas, supermercados, instituições e organizações em Luanda e noutras províncias mediante avaliação logística.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Actuação</p>
                <p className="text-base font-bold text-[#0B1F3A] mt-1">Particular & Empresarial</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">NIF</p>
                <p className="text-base font-bold font-mono text-[#0B1F3A] tabular-nums mt-1">
                  {AMA_TEC_INFO.nif}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Sede & Oficina</p>
                <p className="text-sm font-bold text-[#0B1F3A] mt-1">Golf 2, Luanda</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-[16/10] bg-slate-100">
              <SkeletonImage
                src={
                  isSafeImageUrl(settings.aboutImageUrl)
                    ? settings.aboutImageUrl
                    : DEFAULT_SITE_SETTINGS.aboutImageUrl
                }
                fallbackSrc={DEFAULT_SITE_SETTINGS.aboutImageUrl}
                fallbackTitle="Oficina Técnica Ama Tec"
                alt="Instalações técnicas da Ama Tec em Luanda"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                wrapperClassName="w-full h-full"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
            <Wrench className="w-5 h-5 text-[#123E68]" />
            <h3 className="text-lg font-bold text-[#0B1F3A]">Avaliação técnica honesta</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Não garantimos reparabilidade cega de qualquer marca ou modelo: avaliamos tecnicamente cada aparelho e apresentamos orçamento claro antes de executar.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
            <Building2 className="w-5 h-5 text-[#123E68]" />
            <h3 className="text-lg font-bold text-[#0B1F3A]">Operação ligada ao ERP</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Os pedidos do site entram no mesmo fluxo de Ordens de Serviço da nossa equipa interna, evitando perdas de informação e duplicações.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#123E68]" />
            <h3 className="text-lg font-bold text-[#0B1F3A]">Protecção de dados e segurança</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Respeitamos a privacidade dos nossos clientes e seguimos práticas seguras em instalações eléctricas e testes de bancada.
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[#0B1F3A]">Precisa de assistência técnica?</h3>
            <p className="text-sm text-slate-600 mt-1">
              Explore os nossos serviços ou agende directamente a avaliação.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/servicos"
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50"
            >
              Ver serviços
            </Link>
            <Link
              to="/agendamento"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68]"
            >
              Agendar serviço
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
