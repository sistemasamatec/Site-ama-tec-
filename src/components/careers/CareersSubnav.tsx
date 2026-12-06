import { useLocation } from 'react-router-dom';
import { SmartLink } from '../SmartLink';

const CAREERS_LINKS = [
  { to: '/carreiras', label: 'Portal Carreiras' },
  { to: '/carreiras/quem-somos', label: 'Quem Somos' },
  { to: '/carreiras/vagas', label: 'Vagas' },
  { to: '/carreiras/estagios', label: 'Estágios' },
  { to: '/carreiras/candidatura', label: 'Candidatura' },
  { to: '/carreiras/acompanhar', label: 'Acompanhar Candidatura' },
] as const;

export function CareersSubnav() {
  const { pathname } = useLocation();

  return (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 overflow-x-auto">
        <span className="text-xs font-bold text-[#0B1F3A] whitespace-nowrap shrink-0">
          Ama Tec Carreiras
        </span>
        <nav aria-label="Navegação do portal de carreiras" className="flex items-center gap-1 sm:gap-2">
          {CAREERS_LINKS.map((item) => {
            const active =
              item.to === '/carreiras'
                ? pathname === '/carreiras'
                : pathname === item.to || pathname.startsWith(`${item.to}/`);
            return (
              <SmartLink
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0B1F3A] text-white font-semibold'
                    : 'text-slate-600 hover:text-[#0B1F3A] hover:bg-[#F5F8FB]'
                }`}
              >
                {item.label}
              </SmartLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
