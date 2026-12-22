/**
 * Satu pintu ke backend (guide §8.1): fetch + AbortController + timeout.
 * Tanpa retry otomatis untuk POST. Request lain diulang sekali setelah refresh karena TOKEN_EXPIRED
 * (server menolak sebelum memproses). POST yang kena TOKEN_EXPIRED hanya me-refresh token lalu
 * melempar SESSION_REFRESHED; pengguna yang menekan tombol lagi (dengan Idempotency-Key yang sama).
 */
const BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').replace(/\/+$/, '');
const DEFAULT_TIMEOUT_MS = 15000;

export class ApiError extends Error {
  /**
   * @param {object} fields
   * @param {number} [fields.status=0] Status HTTP, 0 bila tidak ada jawaban.
   * @param {string} fields.code Kode error dari server atau dari app.
   * @param {string} [fields.message]
   * @param {any} [fields.details] Array atau objek (GAP-C05).
   * @param {string} [fields.requestId]
   * @param {number} [fields.retryAfter] Detik, dari header Retry-After.
   */
  constructor({ status = 0, code, message, details, requestId, retryAfter }) {
    super(message ?? code);
    this.name = 'ApiError';
    Object.assign(this, { status, code, details, requestId, retryAfter });
  }
}

/** Diisi oleh useAuthStore, supaya service tidak mengimpor store. */
let session = {
  getAccessToken: () => null,
  /** Nomor sesi; berubah saat masuk atau keluar (tidak berubah saat refresh). */
  getEpoch: () => 0,
  refreshAccessToken: async () => null,
  endSession: async () => {},
};

export function configureSession(handlers) {
  session = handlers;
}

async function send(path, { method, body, headers: extraHeaders, token, signal, timeoutMs, binary }) {
  if (!BASE_URL) throw new ApiError({ code: 'CONFIG_MISSING' });

  // Hermes belum punya AbortSignal.any, jadi abort dari pemanggil diteruskan manual.
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const forwardAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  try {
    const headers = { Accept: binary ? `${binary}, application/json` : 'application/json', ...extraHeaders };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${BASE_URL}/api/v1${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    if (binary && response.ok) {
      return { bytes: new Uint8Array(await response.arrayBuffer()), headers: response.headers };
    }
    const text = await response.text();
    let data = null;
    let isUnreadable = false;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      isUnreadable = true; // mis. halaman HTML dari proxy atau jawaban terpotong
    }

    if (!response.ok) {
      throw new ApiError({
        status: response.status,
        code: data?.error?.code ?? 'UNKNOWN_ERROR',
        message: data?.error?.message,
        details: data?.error?.details,
        requestId: data?.error?.requestId,
        retryAfter: Number.parseInt(response.headers.get('Retry-After') ?? '', 10) || undefined,
      });
    }
    // Sukses tetapi isinya bukan JSON: jangan disamakan dengan "berhasil tanpa isi" (204).
    if (isUnreadable) throw new ApiError({ status: response.status, code: 'INVALID_RESPONSE' });
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (timedOut) throw new ApiError({ code: 'TIMEOUT' });
    if (signal?.aborted) throw error; // AbortError dari pemanggil: diabaikan di UI.
    throw new ApiError({ code: 'NETWORK_ERROR' });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

/**
 * @param {string} path Path setelah /api/v1, mis. "/me".
 * @param {object} [options]
 * @param {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'} [options.method='GET'] PUT/DELETE aman diulang setelah refresh; POST tidak.
 * @param {object} [options.body]
 * @param {Record<string, string>} [options.headers] Header tambahan, mis. Idempotency-Key.
 * @param {boolean} [options.auth=true] Kirim access token dari memori dan tangani 401.
 * @param {string} [options.token] Token eksplisit (dipakai hanya bila auth=false).
 * @param {AbortSignal} [options.signal]
 * @param {number} [options.timeoutMs]
 * @param {string} [options.binary] Jenis isi yang diminta, mis. "application/pdf". Jawaban sukses dikembalikan
 *   sebagai `{ bytes: Uint8Array, headers: Headers }`; jawaban gagal tetap dibaca sebagai error JSON.
 * @returns {Promise<any>} Body JSON, atau null untuk jawaban tanpa isi (204).
 * @throws {ApiError} `INVALID_RESPONSE` bila server menjawab sukses dengan isi yang tidak terbaca.
 */
export async function request(
  path,
  { method = 'GET', body, headers, auth = true, token, signal, timeoutMs = DEFAULT_TIMEOUT_MS, binary } = {},
) {
  const options = { method, body, headers, signal, timeoutMs, binary };
  if (!auth) return send(path, { ...options, token });

  const used = session.getAccessToken();
  const epoch = session.getEpoch();
  try {
    return await send(path, { ...options, token: used });
  } catch (error) {
    if (error.status !== 401) throw error;
    // Jawaban milik sesi yang sudah berakhir: jangan sentuh sesi yang sekarang.
    if (epoch !== session.getEpoch()) throw error;
    if (error.code !== 'TOKEN_EXPIRED') {
      await session.endSession();
      throw error;
    }
    const fresh = await session.refreshAccessToken(used);
    if (method === 'POST') {
      // Guide §8.1: POST tidak diulang otomatis. Sesi sudah diperbarui; pengguna menekan lagi.
      throw new ApiError({ status: 401, code: 'SESSION_REFRESHED', requestId: error.requestId });
    }
    return send(path, { ...options, token: fresh });
  }
}
