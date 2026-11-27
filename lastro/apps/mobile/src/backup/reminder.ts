import * as Notifications from 'expo-notifications';

const ID = 'backup-reminder';

/** Liga ou desliga o lembrete local de backup, todo dia 1 às 9h. Devolve false se faltou permissão. */
export async function setMonthlyBackupReminder(on: boolean): Promise<boolean> {
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
  if (!on) return true;
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: 'Hora do backup', body: 'Exporte uma cópia dos seus lançamentos em Configurações.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.MONTHLY, day: 1, hour: 9, minute: 0 },
  });
  return true;
}
