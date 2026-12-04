/**
 * Virus scanner client for ClamAV's clamd daemon (developer guide 15.1, decision D12).
 *
 * clamd listens on a TCP port (3310). This file speaks its small text protocol directly, so no
 * extra npm package is needed:
 *
 *   zVERSION\0                 -> "ClamAV 1.5.5/28200/Thu Dec  3 09:25:02 2026\0"
 *   zINSTREAM\0 + chunks       -> "stream: OK\0"  or  "stream: Eicar-Test-Signature FOUND\0"
 *
 * In INSTREAM mode every chunk is sent as a 4-byte big-endian length followed by the bytes, and a
 * zero length ends the stream. clamd never sees a file path: the content is streamed to it, so the
 * scanner container needs no access to our storage folder.
 *
 * The scanner only reports. Deciding what happens to the file (CLEAN, BLOCKED, retry) is the job
 * of the files service. Any error is thrown with a safe `code`, never treated as "clean":
 *   SCANNER_UNAVAILABLE   clamd cannot be reached
 *   SCANNER_TIMEOUT       no answer within the time limit
 *   SCANNER_ERROR         clamd answered with an error (for example a size limit)
 */
import { connect } from 'node:net';

const CHUNK_BYTES = 64 * 1024;

function scannerError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

/**
 * @param {{ host: string, port: number, timeoutMs: number }} options
 */
export function createClamdScanner({ host, port, timeoutMs }) {
  /**
   * Opens a connection, lets `send` write the request, and resolves with clamd's whole answer
   * (clamd closes the connection after answering a z-command).
   */
  function exchange(send) {
    return new Promise((resolve, reject) => {
      const socket = connect({ host, port });
      const parts = [];
      let settled = false;
      const finish = (error, answer) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        socket.destroy();
        if (error) reject(error);
        else resolve(answer);
      };
      // One deadline for the whole exchange, so a slow trickle cannot keep it open forever.
      const timer = setTimeout(() => finish(scannerError('SCANNER_TIMEOUT', 'The virus scanner did not answer in time.')), timeoutMs);
      socket.on('data', (data) => parts.push(data));
      socket.on('end', () => finish(null, Buffer.concat(parts).toString('utf8').replace(/\0+$/, '').trim()));
      socket.on('error', (error) => {
        finish(scannerError('SCANNER_UNAVAILABLE', `The virus scanner cannot be reached (${error.code ?? 'error'}).`));
      });
      socket.once('connect', () => {
        // A read error of our own file keeps its code (for example ENOENT); the caller decides.
        send(socket).catch((error) => finish(error.code ? error : scannerError('SCANNER_ERROR', error.message)));
      });
    });
  }

  /** Writes and waits for the socket to accept more data (back-pressure). */
  async function write(socket, buffer) {
    if (!socket.write(buffer)) await new Promise((resolve) => socket.once('drain', resolve));
  }

  return {
    /**
     * The scanner and signature version, e.g. "ClamAV 1.5.5/28200". Saved with every scan result.
     * @returns {Promise<string>}
     */
    async version() {
      const answer = await exchange(async (socket) => socket.write('zVERSION\0'));
      const [engine, signatures] = answer.split('/');
      if (!engine?.startsWith('ClamAV')) throw scannerError('SCANNER_ERROR', 'Unexpected answer from the virus scanner.');
      return signatures ? `${engine}/${signatures}` : engine;
    },

    /**
     * Scans a readable stream.
     * @param {AsyncIterable<Buffer>} source usually storage.openReadStream(key)
     * @returns {Promise<{ clean: true } | { clean: false, signature: string }>}
     */
    async scan(source) {
      const answer = await exchange(async (socket) => {
        await write(socket, Buffer.from('zINSTREAM\0'));
        for await (const data of source) {
          for (let offset = 0; offset < data.length; offset += CHUNK_BYTES) {
            const chunk = data.subarray(offset, offset + CHUNK_BYTES);
            const size = Buffer.alloc(4);
            size.writeUInt32BE(chunk.length);
            await write(socket, size);
            await write(socket, chunk);
          }
        }
        await write(socket, Buffer.alloc(4)); // zero length: end of the stream
      });
      if (answer === 'stream: OK') return { clean: true };
      const found = /^stream: (.+) FOUND$/.exec(answer);
      if (found) return { clean: false, signature: found[1].slice(0, 200) };
      throw scannerError('SCANNER_ERROR', `The virus scanner returned an error: ${answer.slice(0, 120)}`);
    },
  };
}
