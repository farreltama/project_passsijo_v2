/** Pengganti expo-file-system di tes: mencatat file yang ditulis. */
export const written = [];
export const Paths = { cache: 'cache://' };
export class File {
  constructor(dir, name) {
    this.uri = `${dir}${name}`;
  }
  create() {}
  async write(bytes) {
    written.push({ uri: this.uri, size: bytes.length });
  }
}
