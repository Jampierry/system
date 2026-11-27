import { BANKS, type Db } from '@lastro/core';
import { NotificationListener } from '../../../modules/notification-listener/src';
import { importFromQueue } from './service';

const allPackages = () => Object.values(BANKS).flatMap((b) => b.packageNames);

/**
 * Esvazia a fila guardada pelo serviço Android e cria as sugestões. Seguro de chamar sempre:
 * sem suporte (iOS) ou sem permissão, não faz nada e não dá erro.
 */
export async function syncCapture(db: Db): Promise<number> {
  if (!NotificationListener.supported || !NotificationListener.isEnabled()) return 0;
  NotificationListener.setAllowedPackages(allPackages());
  return importFromQueue(db, await NotificationListener.drainQueue());
}
