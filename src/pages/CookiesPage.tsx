import { SEOHead } from '../components/SEOHead';
import { AMA_TEC_INFO } from '../data/defaultContent';

export function CookiesPage() {
  return (
    <>
      <SEOHead
        title="Política de Cookies | Ama Tec"
        description="Como o site da Ama Tec utiliza armazenamento local, cookies e serviços de terceiros."
        path="/cookies"
      />

      <section className="bg-[#0B1F3A] text-white py-12">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6">
          <h1 className="text-3xl font-bold tracking-tight">Política de Cookies</h1>
          <p className="text-slate-300 mt-2 text-sm">
            {AMA_TEC_INFO.legalName} · NIF {AMA_TEC_INFO.nif}
          </p>
        </div>
      </section>

      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6 text-sm text-slate-700 leading-relaxed">
          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">1. O que usamos</h2>
            <p>
              O site guarda no seu dispositivo apenas dados técnicos necessários ao funcionamento:
              uma cópia local de conteúdos já carregados (para abrir mais depressa) e um
              identificador anónimo de visita, usado para contar visitas sem o identificar. Não
              usamos cookies de publicidade nem de perfil.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">2. Serviços de terceiros</h2>
            <p>
              Algumas páginas podem carregar serviços externos, que têm as suas próprias políticas:
              Google Maps (mapa), YouTube (vídeos) e Cloudflare Turnstile (verificação anti-spam nos
              formulários). A área de administração usa o início de sessão Google/Firebase, apenas
              para a equipa autorizada.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">3. Como gerir</h2>
            <p>
              Pode apagar os dados guardados nas definições do seu navegador a qualquer momento. O
              site continua a funcionar; apenas perde a cópia local e o identificador anónimo.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-2">4. Contacto</h2>
            <p>
              Dúvidas sobre dados pessoais: {AMA_TEC_INFO.email}. Consulte também a nossa Política
              de Privacidade.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
