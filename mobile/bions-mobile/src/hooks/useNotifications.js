import { listNotifications } from '../services/notificationService';
import { useRequest } from './useRequest';

export const NOTIFICATION_PAGE_SIZE = 20;

/**
 * Satu halaman notifikasi (terbaru dulu) beserta jumlah belum dibaca.
 * @param {number} page
 * @param {number} reloadKey
 */
export function useNotificationPage(page, reloadKey) {
  return useRequest(
    (signal) => listNotifications({ page, pageSize: NOTIFICATION_PAGE_SIZE }, signal),
    `notifications:${page}`,
    { reloadKey },
  );
}
