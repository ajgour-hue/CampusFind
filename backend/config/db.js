import mongoose from "mongoose";

const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI;

  if (!mongoURI) {
    throw new Error("MONGO_URI is missing from .env file");
  }

  await mongoose.connect(mongoURI);

  console.log("MongoDB Atlas Connected Successfully");
};

export default connectDB;