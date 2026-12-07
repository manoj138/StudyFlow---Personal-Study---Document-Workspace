import mongoose from "mongoose";
import dns from "dns";

// Force Node.js to use reliable Google & Cloudflare DNS servers for MongoDB Atlas SRV resolution
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {
  console.log("[DNS Config Note]: Custom DNS set skipped.");
}

let connectPromise = null;
let retryTimer = null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (connectPromise) {
    return connectPromise;
  }

  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }

  connectPromise = (async () => {
    try {
      const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/studyflow";
      console.log("[Database] Connecting to MongoDB...");

      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 25000,
        connectTimeoutMS: 20000,
        socketTimeoutMS: 45000,
        family: 4
      });

      console.log(`[Database] ✅ MongoDB Successfully Connected: ${conn.connection.host}`);
      return conn;
    } catch (error) {
      console.error(`[Database Error] ❌ Connection failed: ${error.message}`);
      console.log("[Database Hint] Ensure IP whitelist (0.0.0.0/0) and credentials in backend/.env are valid. Retrying in 5s...");
      retryTimer = setTimeout(() => {
        connectDB();
      }, 5000);
      return null;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
};
