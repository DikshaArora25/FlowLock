import mongoose from 'mongoose';

const dropLegacyUniqueIdIndexes = async (db) => {
  if (!db) return;

  for (const collectionName of ['tasks', 'activities', 'users']) {
    const exists = await db.listCollections({ name: collectionName }).hasNext();
    if (!exists) continue;

    const collection = db.collection(collectionName);
    const indexes = await collection.indexes();
    const hasLegacyUniqueId = indexes.some(
      idx => idx.name === 'id_1' && idx.unique === true
    );

    if (hasLegacyUniqueId) {
      await collection.dropIndex('id_1');
      console.log(`[MongoDB] Dropped legacy unique index "id_1" on "${collectionName}".`);
    }
  }
};

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri || mongoUri.trim() === '') {
      throw new Error('MONGODB_URI is missing. Set it in backend/.env.');
    }

    const isAtlas = mongoUri.startsWith('mongodb+srv://') || mongoUri.includes('.mongodb.net');
    const isLocal = mongoUri.includes('localhost') || mongoUri.includes('127.0.0.1');
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000
    });
    await dropLegacyUniqueIdIndexes(conn.connection.db);
    const targetType = isAtlas
      ? 'MongoDB Atlas (Cloud)'
      : (isLocal ? 'Local MongoDB' : 'Custom MongoDB');
    console.log(
      `[MongoDB] Connected to ${targetType} database: "${conn.connection.name}" at host: ${conn.connection.host}`
    );
    return conn;
  } catch (error) {
    const safeMessage = error?.code
      ? `MongoDB connection failed (${error.code}). Check credentials, cluster status, and network access.`
      : 'MongoDB connection failed. Check MONGODB_URI, credentials, cluster status, and network access.';
    console.error(`[MongoDB] ${safeMessage}`);
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1);
    }
    throw error;
  }
};

export const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    console.log('[MongoDB] Connection closed.');
  } catch (error) {
    console.error(`[MongoDB] Error closing connection: ${error.message}`);
  }
};

export default connectDB;

