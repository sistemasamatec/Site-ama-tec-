import { SEOHead } from '../components/SEOHead';
import { AMA_TEC_INFO } from '../data/defaultContent';

export function PrivacyPolicyPage() {
  return (
    <>
      <SEOHead
        title="Política de Privacidade e Protecção de Dados | Ama Tec"
        description="Política de privacidade, tratamento de dados pessoais, anexos e segurança do website e ERP da Ama Tec."
        path="/politica-de-privacidade"
      />

      <section className="bg-[#0B1F3A] text-white py-12">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6">
          <h1 className="text-3xl font-bold tracking-tight">Política de Privacidade</h1>
          <p className="text-slate-300 mt-2 text-sm">
            {AMA_TEC_INFO.legalName} · NIF {AMA_TEC_INFO.nif}
          </p>
        </div>
      </section>

      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6 text-sm text-slate-700 leading-relaxed">
          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">1. Responsável pelo tratamento</h2>
            <p>
              A {AMA_TEC_INFO.legalName}, com sede em {AMA_TEC_INFO.address}, é responsável pelo tratamento dos dados pessoais recolhidos através do website oficial ({AMA_TEC_INFO.website}) e do ERP integrado, em conformidade com a legislação angolana aplicável (incluindo a Lei n.º 22/11 sobre a Protecção de Dados Pessoais).
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">2. Dados recolhidos e finalidade</h2>
            <p>
              Recolhemos apenas os dados estritamente necessários para prestar assistência técnica, confirmar agendamentos, emitir orçamentos e acompanhar Ordens de Serviço: nome completo, telefone/WhatsApp, email, morada de atendimento, identificação do equipamento e descrição/anexos da avaria.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">3. Isolamento e segurança dos dados</h2>
            <p>
              Cada cliente autenticado no Portal do Cliente acede exclusivamente aos seus próprios pedidos, orçamentos e Ordens de Serviço. Fotografias e anexos técnicos não são publicados no portfólio nem partilhados com terceiros.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">4. Uso do Google Maps</h2>
            <p>
              A página de contactos e o rodapé integram funcionalidades de mapa do Google Maps Platform sujeitas aos Termos de Serviço e Política de Privacidade da Google.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">5. Direitos do titular</h2>
            <p>
              O cliente pode actualizar os seus contactos no Portal do Cliente ou solicitar acesso, rectificação e eliminação de dados através do email{' '}
              <a href={`mailto:${AMA_TEC_INFO.email}`} className="text-[#123E68] underline">
                {AMA_TEC_INFO.email}
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
