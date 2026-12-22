import { AppError, ERROR_CODES } from './appError.js';
import { isIdempotencyKey } from '../utils/idempotencyKey.js';
import { isTransferRequest, normalizeTransfer, normalizeTransferPage, transferBodyOf, transferPathOf } from '../utils/transferContract.js';

/**
 * Virtual funds (utils/transferContract.js). Two services, each on the transport it may use:
 *  - createTransferReadApi(readTransport): GET the transfers of a run (one page, newest first);
 *  - createTransferWriteApi(transport): POST one top-up or withdrawal, with the Idempotency-Key of THIS intent (it never makes one), as bearer, never replayed.
 *
 * A success that cannot be read is reported as an outcome that is not certain: the money may have moved. Nothing here retries.
 */
export function createTransferReadApi(transport) {
  if (!transport || typeof transport.get !== 'function') throw new TypeError('createTransferReadApi needs a read transport.');
  return Object.freeze({
    async listTransfers({ accountId, paperRunId, page = 1, pageSize = 10, signal } = {}) {
      const { data } = await transport.get(transferPathOf(accountId), { signal, query: { paperRunId, page, pageSize } });
      let answer;
      try {
        answer = normalizeTransferPage(data);
      } catch (cause) {
        throw new AppError('The answer could not be read.', { code: ERROR_CODES.INVALID_RESPONSE, cause });
      }
      if (answer.paperRunId !== paperRunId) throw new AppError('The answer is about another run.', { code: ERROR_CODES.INVALID_RESPONSE });
      return answer;
    },
  });
}

export function createTransferWriteApi(transport) {
  if (!transport || typeof transport.post !== 'function') throw new TypeError('createTransferWriteApi needs a transport with post.');
  const unreadable = (message, cause, status = null) => new AppError(message, { status, code: ERROR_CODES.INVALID_RESPONSE, outcomeUncertain: true, cause });

  return Object.freeze({
    /**
     * @param {{ request: object, idempotencyKey: string, generation?: number, signal?: AbortSignal }} input
     * @returns {Promise<{ transfer: object, replayed: boolean }>}
     */
    async createTransfer({ request, idempotencyKey, generation, signal } = {}) {
      if (!isTransferRequest(request)) throw new AppError('The transfer request is not valid.', { code: ERROR_CODES.INVALID_REQUEST });
      if (!isIdempotencyKey(idempotencyKey)) throw new AppError('The Idempotency-Key is not a UUID.', { code: ERROR_CODES.INVALID_REQUEST });
      const options = { auth: 'bearer', replay: 'never', headers: { 'Idempotency-Key': idempotencyKey } };
      if (generation !== undefined) options.generation = generation;
      if (signal !== undefined) options.signal = signal;

      const answer = await transport.post(transferPathOf(request.accountId), transferBodyOf(request), options);
      if (answer.status !== 201) throw unreadable('The server answered a success that is not 201.', undefined, answer.status);
      let transfer;
      try {
        transfer = normalizeTransfer(answer.data);
      } catch (cause) {
        throw unreadable('The answer to the transfer could not be read.', cause, answer.status);
      }
      if (transfer.direction !== request.direction || transfer.amount !== request.amount) throw unreadable('The answer is about a different transfer than the one asked.', undefined, answer.status);
      return { transfer, replayed: answer.headers?.get?.('Idempotency-Replayed') === 'true' };
    },
  });
}
