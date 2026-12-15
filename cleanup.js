import { cleanupOld } from '../src/utils/storage.js';
console.log(`Removed ${await cleanupOld()} expired project folder(s).`);
