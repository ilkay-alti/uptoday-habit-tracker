declare module 'node:fs' {
  export interface BufferLike {
    subarray(start?: number, end?: number): BufferLike;
    toString(encoding?: string): string;
  }
  export function existsSync(path: string): boolean;
  export function readFileSync(path: string): BufferLike;
  const fs: {
    existsSync: typeof existsSync;
    readFileSync: typeof readFileSync;
  };
  export default fs;
}

declare module 'node:path' {
  export function resolve(...paths: string[]): string;
  export function join(...paths: string[]): string;
  const path: {
    resolve: typeof resolve;
    join: typeof join;
  };
  export default path;
}

interface ImportMeta {
  readonly dirname: string;
}
