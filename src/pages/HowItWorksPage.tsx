import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';

export function HowItWorksPage() {
  const steps = [
    {
      num: '01',
      title: 'Cliente solicita assistência',
      detail: 'Através do formulário de agendamento online, pelo WhatsApp ou pelos contactos telefónicos directos da Ama Tec.',
    },
    {
      num: '02',
      title: 'Selecciona o equipamento',
      detail: 'Indica o equipamento do catálogo, marca, modelo aproximado e modalidade (domicílio, oficina ou empresa).',
    },
    {
      num: '03',
      title: 'Informa o problema',
      detail: 'Descreve os sintomas observados e, se desejar, anexa fotografias ou vídeos curtos para agilizar a triagem.',
    },
    {
      num: '04',
      title: 'Escolhe a data pretendida',
      detail: 'Define a data e o período preferencial. O pedido entra no ERP com identificador único e estado "Pendente de confirmação".',
    },
    {
      num: '05',
      title: 'Ama Tec confirma o agendamento',
      detail: 'A equipa operacional analisa a disponibilidade, confirma a marcação ou propõe uma alternativa ao cliente.',
    },
    {
      num: '06',
      title: 'Técnico realiza a avaliação',
      detail: 'Após conversão em Ordem de Serviço, o técnico designado executa o diagnóstico instrumental do equipamento.',
    },
    {
      num: '07',
      title: 'Cliente recebe orçamento',
      detail: 'O orçamento técnico detalhado é disponibilizado ao cliente antes de qualquer reparação onerosa.',
    },
    {
      num: '08',
      title: 'Serviço é executado após aprovação',
      detail: 'Somente após aprovação do cliente o serviço avança para execução, testes finais e conclusão no ERP.',
    },
  ];

  return (
    <>
      <SEOHead
        title="Como Funciona o Atendimento | Ama Tec Luanda"
        description="Conheça as 8 etapas do processo técnico da Ama Tec desde o pedido online integrado ao ERP até à execução após aprovação."
        path="/como-funciona"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">Transparência Operacional</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Como funciona</h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Todo o processo de atendimento da Ama Tec segue um fluxo estruturado e registado no ERP para garantir previsibilidade, controlo e segurança.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((s) => (
            <div key={s.num} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
              <p className="text-xs font-mono font-bold text-[#123E68] tabular-nums">{s.num}.</p>
              <h2 className="text-base font-bold text-[#0B1F3A]">{s.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0B1F3A]">Pronto para iniciar o seu pedido?</h2>
            <p className="text-sm text-slate-600 mt-1">
              Não cobramos deslocação em Luanda. Escolha o equipamento e agende a avaliação técnica.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/faq"
              className="px-4 py-3 rounded-lg border border-slate-300 text-[#0B1F3A] text-sm font-semibold hover:bg-slate-50 whitespace-nowrap"
            >
              Perguntas frequentes
            </Link>
            <Link
              to="/agendamento"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68] whitespace-nowrap"
            >
              Solicitar assistência
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
