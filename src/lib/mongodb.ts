import { MongoClient, MongoClientOptions } from "mongodb";

let client: MongoClient | null = null;
let clientPromise: Promise<MongoClient> | null = null;

const uri = process.env.MONGODB_URI || "";
const dbName = process.env.MONGODB_DB || "nosight";

if (!uri) {
  console.warn("⚠️ MONGODB_URI not set; MongoDB features will be disabled.");
}

export function getMongoClient(): Promise<MongoClient> {
  if (!uri) {
    return Promise.reject(new Error("MONGODB_URI is not configured"));
  }

  if (!clientPromise) {
    const options: MongoClientOptions = {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5000,
    };
    client = new MongoClient(uri, options);
    clientPromise = client.connect();
  }
  return clientPromise;
}

export async function getDb() {
  const cli = await getMongoClient();
  return cli.db(dbName);
}
