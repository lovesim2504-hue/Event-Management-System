
import mongoose from "mongoose";

const connectDB = async () => {
  try {
    console.log("Connecting to MongoDB...");

    // Check MongoDB environment variable
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from environment variables.");
    }

    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully ✅");
    console.log("Database:", conn.connection.name);
    console.log("Host:", conn.connection.host);

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

export default connectDB;
