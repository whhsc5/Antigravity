declare const process: {
  cwd(): string;
};

declare module 'node:fs' {
  interface Dirent {
    name: string;
    isDirectory(): boolean;
    isFile(): boolean;
  }
  export function existsSync(path: string): boolean;
  export function readdirSync(path: string, options: { withFileTypes: true }): Dirent[];
  export function writeFileSync(path: string, data: string, encoding: string): void;
  const fs: {
    existsSync: typeof existsSync;
    readdirSync: typeof readdirSync;
    writeFileSync: typeof writeFileSync;
  };
  export default fs;
}

declare module 'node:path' {
  export const sep: string;
  export function join(...paths: string[]): string;
  export function resolve(...paths: string[]): string;
  export function relative(from: string, to: string): string;
  const path: {
    sep: typeof sep;
    join: typeof join;
    resolve: typeof resolve;
    relative: typeof relative;
  };
  export default path;
}

declare module 'node:crypto' {
  interface Hash {
    update(data: string): Hash;
    digest(encoding: 'hex'): string;
  }
  export function createHash(algorithm: string): Hash;
  const crypto: {
    createHash: typeof createHash;
  };
  export default crypto;
}
