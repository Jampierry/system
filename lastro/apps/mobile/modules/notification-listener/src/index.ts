import { requireOptionalNativeModule } from 'expo';
import type { RawNotification } from '@lastro/core';

type Native = {
  isEnabled(): boolean;
  openSettings(): void;
  setAllowedPackages(packages: string[]): void;
  drainQueue(): Promise<RawNotification[]>;
};

const native = requireOptionalNativeModule<Native>('NotificationListener');

/** Captura de notificações de bancos. Só existe no Android; no iOS tudo devolve "indisponível". */
export const NotificationListener = {
  supported: native !== null,
  isEnabled: (): boolean => native?.isEnabled() ?? false,
  openSettings: (): void => native?.openSettings(),
  setAllowedPackages: (packages: string[]): void => native?.setAllowedPackages(packages),
  drainQueue: async (): Promise<RawNotification[]> => (native ? native.drainQueue() : []),
};
