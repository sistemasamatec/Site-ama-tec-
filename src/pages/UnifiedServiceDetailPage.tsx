import { useParams } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { ServiceDetailPage } from './ServiceDetailPage';
import { EquipmentDetailPage } from './EquipmentDetailPage';

/**
 * Resolve /servicos/:slug de forma unificada:
 * - Se o slug corresponder a uma área principal de serviço, apresenta ServiceDetailPage.
 * - Caso contrário, apresenta a página de especialidade/equipamento (EquipmentDetailPage).
 */
export function UnifiedServiceDetailPage() {
  const { slug } = useParams();
  const { services, equipments } = useAppContext();

  const matchesService = Boolean(slug && services.some((s) => s.slug === slug));
  const matchesEquipment = Boolean(slug && equipments.some((e) => e.slug === slug));

  if (matchesService || !matchesEquipment) {
    return <ServiceDetailPage />;
  }

  return <EquipmentDetailPage />;
}
