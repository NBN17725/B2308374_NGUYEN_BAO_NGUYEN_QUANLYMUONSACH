
const { MongoClient } = require("mongodb");

// Kết nối MongoDB
const uri =
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27017/QUANLYMUONSACH";

let client;

async function getClient() {
  if (!client) {
    client = new MongoClient(uri);
    await client.connect();
    console.log("Connected to MongoDB");
  }

  return client;
}

// Lấy database từ kết nối MongoDB
function getDb() {
  if (!client) {
    throw new Error("MongoDB chưa được kết nối");
  }

  return client.db();
}

module.exports = {
  getClient,
  getDb
};
