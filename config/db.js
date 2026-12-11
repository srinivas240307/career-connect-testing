const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '..', 'data', 'db.json');

// In-memory / JSON-file fallback store when MongoDB is not running locally
let useFallback = false;
let fallbackData = {
  users: [],
  jobs: [],
  applications: []
};

function loadFallback() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    try {
      fallbackData = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    } catch {
      fallbackData = { users: [], jobs: [], applications: [] };
    }
  } else {
    saveFallback();
  }
}

function saveFallback() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(fallbackData, null, 2));
}

async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/careerconnect';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    console.log('Connected to MongoDB');
    useFallback = false;
  } catch (err) {
    console.log('MongoDB not available locally, using local JSON store (data/db.json)');
    useFallback = true;
    loadFallback();
  }
}

module.exports = {
  connectDB,
  isFallback: () => useFallback,
  getFallbackData: () => fallbackData,
  saveFallback
};
