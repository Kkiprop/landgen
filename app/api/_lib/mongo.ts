import { MongoClient, Db, Collection, Document } from 'mongodb';

const uri = 'mongodb://mongoheydo:dtcaFrR9S9t7ozRS@mongoforheydotech-shard-00-00.5uryy.mongodb.net:27017,mongoforheydotech-shard-00-01.5uryy.mongodb.net:27017,mongoforheydotech-shard-00-02.5uryy.mongodb.net:27017/?authSource=admin&authMechanism=DEFAULT&tls=true&retryWrites=true&appName=Heydo_mongo&w=majority';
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
