/**
 * The signed-in user's devices and push token (slice E1).
 *
 * - list / rename: the user's own devices only; another user's device id answers 404.
 * - revoke: "this is not my device". The device can never be trusted again, and in the same
 *   transaction every session started on it, their refresh tokens and its push token end.
 * - push token: one ACTIVE token per device. It belongs to the device of the current session, so
 *   logout and removing the device end it. A token that moves to another device or account (for
 *   example a shared phone) is ended where it was first.
 *
 * Sending push messages is not part of this slice: no Firebase project is configured, so the
 * PUSH channel stays "not available" (see notification preferences).
 */
import { sha256Hex } from '../../shared/crypto.js';
import { conflict, notFound } from '../../shared/errors.js';
import { toDbTimestamp } from '../../shared/time.js';
import { cleanLabel } from './device.rules.js';

/** The public view of a device. The key hash never leaves the server. */
export const deviceView = (device, currentDeviceId) => ({
  deviceId: device.deviceId,
  label: device.label,
  clientType: device.clientType,
  status: device.status,
  current: device.deviceId === currentDeviceId,
  pushRegistered: Boolean(device.pushRegistered),
  createdAt: device.createdAt,
  lastSeenAt: device.lastSeenAt,
  trustedAt: device.trustedAt,
});

/** The public view of a push token: only its last 6 characters. */
export const pushView = (push) => ({
  provider: push.provider,
  platform: push.platform,
  tokenEnding: push.token.slice(-6),
  registeredAt: push.registeredAt,
  lastSeenAt: push.lastSeenAt,
});

const deviceNotFound = () => notFound('DEVICE_NOT_FOUND', 'Device not found.');

export function createDevicesService({ db, repository, auditRepository, clock }) {
  /** The device of the current session; sessions from before slice E1 have none. */
  async function currentDevice(connection, { userId, sessionId }) {
    const deviceId = await repository.sessionDeviceId(connection, sessionId);
    const device = deviceId === null ? null : await repository.findDevice(connection, { userId, deviceId, lock: true });
    if (!device || device.status === 'REVOKED') {
      throw conflict('NO_DEVICE', 'This session has no device. Sign out and sign in again to register one.');
    }
    return device;
  }

  return {
    async list({ userId, sessionId }) {
      return db.withConnection(async (connection) => {
        const current = await repository.sessionDeviceId(connection, sessionId);
        const devices = await repository.listDevices(connection, userId);
        return devices.map((device) => deviceView(device, current));
      });
    },

    async rename({ userId, sessionId, deviceId, label }) {
      return db.withTransaction(async (connection) => {
        const device = await repository.findDevice(connection, { userId, deviceId, lock: true });
        if (!device || device.status === 'REVOKED') throw deviceNotFound();
        await repository.setLabel(connection, { deviceId, label: cleanLabel(label) });
        const current = await repository.sessionDeviceId(connection, sessionId);
        const devices = await repository.listDevices(connection, userId);
        return deviceView(devices.find((d) => d.deviceId === deviceId), current);
      });
    },

    /**
     * Removes a device: it is REVOKED, and its sessions, their refresh tokens and its push token
     * end in the same transaction. Removing the current device also ends the current session.
     */
    async revoke({ userId, sessionId, deviceId, requestId }) {
      const now = toDbTimestamp(clock.now());
      return db.withTransaction(async (connection) => {
        const device = await repository.findDevice(connection, { userId, deviceId, lock: true });
        if (!device || device.status === 'REVOKED') throw deviceNotFound();
        const current = (await repository.sessionDeviceId(connection, sessionId)) === deviceId;
        await repository.revokeDevice(connection, { deviceId, now });
        const sessionsEnded = await repository.revokeDeviceSessions(connection, { deviceId, now });
        const pushEnded = await repository.endPushForDevice(connection, { deviceId, reason: 'DEVICE_REVOKED', now });
        await auditRepository.addEvent(connection, {
          actorUserId: userId,
          action: 'DEVICE_REVOKED',
          resourceType: 'device',
          resourceKey: deviceId,
          correlationId: requestId,
          occurredAt: now,
          metadata: { sessionsEnded, pushEnded, current },
        });
        return { deviceId, status: 'REVOKED', sessionsEnded, currentSessionEnded: current };
      });
    },

    /** The push token of the current device, or null. */
    async getPush({ userId, sessionId }) {
      return db.withTransaction(async (connection) => {
        const device = await currentDevice(connection, { userId, sessionId });
        const push = await repository.findActivePushForDevice(connection, device.deviceId);
        return push ? pushView(push) : null;
      });
    },

    /**
     * Registers the push token of the current device. The same token again only updates
     * last_seen_at; a new token replaces the old one (REPLACED); a token that was active on
     * another device is ended there first.
     */
    async registerPush({ userId, sessionId, provider, platform, token }) {
      const now = toDbTimestamp(clock.now());
      const tokenHash = sha256Hex(token);
      return db.withTransaction(async (connection) => {
        const device = await currentDevice(connection, { userId, sessionId });
        const sameToken = await repository.findActivePushByToken(connection, tokenHash);
        if (sameToken && sameToken.deviceId === device.deviceId && sameToken.userId === userId) {
          await repository.touchPush(connection, { pushRegistrationId: sameToken.pushRegistrationId, now });
          return { created: false, push: pushView({ ...sameToken, lastSeenAt: now }) };
        }
        if (sameToken) await repository.endPush(connection, { pushRegistrationId: sameToken.pushRegistrationId, reason: 'REPLACED', now });
        await repository.endPushForDevice(connection, { deviceId: device.deviceId, reason: 'REPLACED', now });
        await repository.insertPush(connection, { userId, deviceId: device.deviceId, provider, platform, token, tokenHash, now });
        return { created: true, push: pushView({ provider, platform, token, registeredAt: now, lastSeenAt: now }) };
      });
    },

    /** Removes the push token of the current device. Safe to call twice. */
    async removePush({ userId, sessionId }) {
      const now = toDbTimestamp(clock.now());
      return db.withTransaction(async (connection) => {
        const device = await currentDevice(connection, { userId, sessionId });
        await repository.endPushForDevice(connection, { deviceId: device.deviceId, reason: 'USER_REMOVED', now });
      });
    },
  };
}
