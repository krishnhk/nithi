// Lets `node --test` load the app's real store: resolves extensionless imports to .ts and stubs the native modules.
import { register } from 'node:module';
register('./loader.mjs', import.meta.url);
