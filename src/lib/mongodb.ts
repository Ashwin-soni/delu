import { MongoClient } from "mongodb";

const globalForMongo = globalThis as typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>;
};

export default function getMongoClientPromise() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("Missing MONGODB_URI environment variable");
  }

  if (!globalForMongo.mongoClientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });

    globalForMongo.mongoClientPromise = client.connect().catch((err) => {
      // Clear cached rejected promise so subsequent requests can retry
      globalForMongo.mongoClientPromise = undefined;
      throw err;
    });
  }

  return globalForMongo.mongoClientPromise;
}
