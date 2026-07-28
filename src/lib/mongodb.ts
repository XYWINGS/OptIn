import { Db, MongoClient } from "mongodb";

const databaseName = process.env.MONGODB_DB?.trim() || "optin";

declare global {
  var optInMongoClientPromise: Promise<MongoClient> | undefined;
  var optInIndexesPromise: Promise<void> | undefined;
}

function getClientPromise() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not configured. Add your MongoDB connection string to .env.local.",
    );
  }

  const clientPromise =
    global.optInMongoClientPromise ??
    new MongoClient(uri, {
      appName: "optin-admin",
      serverSelectionTimeoutMS: 5000,
    }).connect();

  if (process.env.NODE_ENV !== "production") {
    global.optInMongoClientPromise = clientPromise;
  }

  return clientPromise;
}

async function ensureIndexes(db: Db) {
  await Promise.all([
    db.collection("schools").createIndex({ name: 1 }),
    db.collection("events").createIndex({ name: 1 }),
    db.collection("participants").createIndex({ schoolId: 1 }),
    db.collection("participants").createIndex({ eventId: 1 }),
    db.collection("participants").createIndex({ status: 1 }),
  ]);
}

export async function getDatabase() {
  const client = await getClientPromise();
  const db = client.db(databaseName);

  global.optInIndexesPromise ??= ensureIndexes(db);
  await global.optInIndexesPromise;

  return db;
}
