import { MongoClient, Db, Collection, Document } from 'mongodb';

const uri = (() => {
  const value = process.env.MONGODB_URI;
  if (!value) {
    throw new Error('Missing MONGODB_URI environment variable');
  }
  return value;
})();
const dbName = 'Lander';

let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;

export async function getMongoDb(): Promise<Db> {
  if (cachedDb) return cachedDb;
  if (!cachedClient) {
    cachedClient = new MongoClient(uri);
    await cachedClient.connect();
  }
  cachedDb = cachedClient.db(dbName);
  return cachedDb;
}

export async function getLanderCollection<T extends Document = Document>(): Promise<Collection<T>> {
  const db = await getMongoDb();
  return db.collection<T>('Lander');
}
