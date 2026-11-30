// A throwaway MongoDB for the tests, on port 27999 (database ngjb_test). Needs: npm --prefix tests install
import { MongoMemoryServer } from 'mongodb-memory-server';
const m = await MongoMemoryServer.create({ instance: { port: 27999, dbName: 'ngjb_test' } });
console.log('READY', m.getUri());
setInterval(() => {}, 1 << 30);
