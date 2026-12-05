import { Link } from 'react-router-dom';
import { SEOHead } from '../components/SEOHead';
import { AMA_TEC_INFO } from '../data/defaultContent';

export function CookiesPage() {
  return (
    <>
      <SEOHead
        title="Política de Cookies | Ama Tec"
        description="Como o site da Ama Tec utiliza armazenamento local e cookies."
        path="/cookies"
      />

      <section className="bg-[#0B1F3A] text-white py-12">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6">
          <h1 className="text-3xl font-bold tracking-tight">Política de Cookies e Armazenamento Local</h1>
          <p className="text-slate-300 mt-2 text-sm">
            {AMA_TEC_INFO.legalName} · NIF {AMA_TEC_INFO.nif}
          </p>
        </div>
      </section>

      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6 text-sm text-slate-700 leading-relaxed">
          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">1. Utilização mínima e técnica</h2>
            <p>
              O website oficial da Ama Tec ({AMA_TEC_INFO.website}) não utiliza cookies de publicidade nem perfis comerciais invasivos. Utilizamos apenas mecanismos técnicos essenciais para o funcionamento, segurança e rapidez da navegação.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">2. Armazenamento local (localStorage)</h2>
            <p>
              Para melhorar o tempo de resposta entre páginas e contabilizar visitas agregadas de forma anónima, guardamos localmente no seu navegador:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1.5 text-slate-600">
              <li>Cache temporário de leitura de catálogo, portfólio e configurações públicas do site;</li>
              <li>Identificador anónimo de sessão técnica (<span className="font-mono text-xs">amatec_vid</span>) sem dados pessoais;</li>
              <li>Estado de autenticação administrativa no painel reservado da equipa.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">3. Segurança e serviços incorporados</h2>
            <p>
              Os formulários de agendamento e contacto podem utilizar protecção anti-spam Cloudflare Turnstile para impedir envios automatizados abusivos. As páginas de localização e galeria de vídeos podem carregar conteúdos externos de Google Maps e YouTube (em modo de privacidade alargada), sujeitos às políticas dos respectivos fornecedores quando visualizados.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">4. Gestão e contacto</h2>
            <p>
              Pode apagar os dados locais ou bloquear cookies a qualquer momento nas definições do seu navegador. Para saber mais sobre o tratamento dos seus dados, consulte a nossa{' '}
              <Link to="/politica-de-privacidade" className="text-[#123E68] underline font-semibold">
                Política de Privacidade
              </Link>{' '}
              ou escreva para{' '}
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
