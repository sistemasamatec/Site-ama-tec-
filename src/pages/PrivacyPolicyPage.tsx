import { Link } from 'react-router-dom';
import { SEOHead } from '../components/SEOHead';
import { AMA_TEC_INFO } from '../data/defaultContent';

export function PrivacyPolicyPage() {
  return (
    <>
      <SEOHead
        title="Política de Privacidade e Protecção de Dados | Ama Tec"
        description="Política de privacidade, tratamento de dados pessoais, anexos e integração segura com o Ama Tec 365 (ERP)."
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
              A {AMA_TEC_INFO.legalName}, com sede em {AMA_TEC_INFO.address}, é responsável pelo tratamento dos dados pessoais recolhidos através do website oficial ({AMA_TEC_INFO.website}) e do sistema oficial Ama Tec 365 (ERP), em conformidade com a legislação angolana aplicável (incluindo a Lei n.º 22/11 sobre a Protecção de Dados Pessoais).
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">2. Dados recolhidos e finalidade</h2>
            <p>
              Recolhemos apenas os dados estritamente necessários para prestar assistência técnica, confirmar agendamentos, emitir orçamentos e acompanhar Ordens de Serviço: nome completo, telefone/WhatsApp, email, morada de atendimento, identificação do equipamento e descrição/anexos da avaria.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">3. Fonte única e segurança dos dados</h2>
            <p>
              Os pedidos registados no website são transmitidos de forma segura e autenticada no servidor directamente para o sistema oficial Ama Tec 365 (ERP), evitando bases de dados paralelas ou duplicação de registos. Fotografias e anexos técnicos não são publicados no portfólio nem partilhados com terceiros.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">4. Uso do Google Maps, Cloudflare Turnstile e Cookies</h2>
            <p>
              A página de contactos integra funcionalidades de mapa do Google Maps Platform sujeitas aos Termos de Serviço da Google, e os formulários podem utilizar verificação anti-spam Cloudflare Turnstile. Para detalhes sobre armazenamento local técnico, consulte a{' '}
              <Link to="/cookies" className="text-[#123E68] underline font-semibold">
                Política de Cookies
              </Link>
              .
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">5. Direitos do titular</h2>
            <p>
              O cliente pode acompanhar os seus pedidos no Portal do Cliente do Ama Tec 365 ou solicitar acesso, rectificação e eliminação de dados através do email{' '}
              <a href={`mailto:${AMA_TEC_INFO.email}`} className="text-[#123E68] underline">
                {AMA_TEC_INFO.email}
              </a>
              .
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">
              6. Recrutamento, Estágios e Banco de Talentos (Ama Tec Carreiras)
            </h2>
            <p>
              Os dados e documentos enviados através do portal{' '}
              <Link to="/carreiras" className="text-[#123E68] underline font-semibold">
                AMA TEC CARREIRAS
              </Link>{' '}
              (incluindo currículos em PDF e declarações académicas) são armazenados em cofre privado restrito ao departamento de Recursos Humanos e sincronizados com o módulo de RH do Ama Tec 365. O consentimento para o processo de recrutamento específico é independente do consentimento opcional para o Banco de Talentos (conservação até 24 meses), podendo o candidato solicitar rectificação ou remoção a qualquer momento para{' '}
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
