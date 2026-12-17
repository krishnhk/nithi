import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const STUBS = {
  'react-native': 'export const Platform = { OS: "web" }; export default {};',
  'expo-file-system': 'export class File {}; export const Paths = {};',
  'expo-sharing': 'export default {};',
  'expo-document-picker': 'export default {};',
};

export async function resolve(specifier, context, next) {
  if (STUBS[specifier]) return { url: 'data:text/javascript,' + encodeURIComponent(STUBS[specifier]), shortCircuit: true };
  if (specifier.startsWith('.') && context.parentURL && !/\.[mc]?[jt]s$/.test(specifier)) {
    const base = new URL(specifier, context.parentURL);
    for (const ext of ['.ts', '/index.ts']) {
      const p = fileURLToPath(base) + ext;
      if (existsSync(p)) return { url: pathToFileURL(p).href, shortCircuit: true };
    }
  }
  return next(specifier, context);
}
