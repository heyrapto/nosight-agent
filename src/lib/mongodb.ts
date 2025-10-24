import mongoose from 'mongoose';

if (!process.env.MONGODB_URI) {
  throw new Error('Invalid/Missing environment variable: "MONGODB_URI"');
}

const uri = process.env.MONGODB_URI;

let cachedConnection: typeof mongoose | null = null;

export async function connectToDatabase() {
  if (cachedConnection) {
    return cachedConnection;
  }

  try {
    const connection = await mongoose.connect(uri, {
      maxPoolSize: 10,
      minPoolSize: 5,
      ssl: true,
      retryWrites: true,
    });

    cachedConnection = connection;
    return connection;
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
}

// Define schemas
const marketDataSchema = new mongoose.Schema({
  asset: String,
  symbol: String,
  name: String,
  price: Number,
  marketCap: Number,
  volume24h: Number,
  change24h: Number,
  change7d: Number,
  timestamp: Date,
  source: String,
  createdAt: Date
}, { collection: 'market_data' });

const sentimentSchema = new mongoose.Schema({
  symbol: String,
  score: Number,
  timestamp: Date,
}, { collection: 'sentiments' });

const networkStatsSchema = new mongoose.Schema({
  network: String,
  activeNodes: Number,
  jobsPerDay: Number,
  utilizationRate: Number,
  tps: Number,
  timestamp: Date
}, { collection: 'network_stats' });

// Create models
export const MarketData = mongoose.models.MarketData || mongoose.model('MarketData', marketDataSchema);
export const Sentiment = mongoose.models.Sentiment || mongoose.model('Sentiment', sentimentSchema);
export const NetworkStats = mongoose.models.NetworkStats || mongoose.model('NetworkStats', networkStatsSchema);

// Collections
export const collections = {
  analyses: "analyses",
  marketData: "market_data",
  sentiments: "sentiments",
  networkStats: "network_stats",
  users: "users",
} as const;
