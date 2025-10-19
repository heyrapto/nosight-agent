import { ObjectId } from "mongodb";

export interface AnalysisDocument {
  _id?: ObjectId;
  userId?: string;
  query: string;
  asset: string;
  findings: string[];
  insight: string;
  status: "analyzing" | "complete" | "error";
  timestamp: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface MarketDataDocument {
  _id?: ObjectId;
  asset: string;
  symbol: string;
  name: string;
  price: number;
  marketCap?: number;
  volume24h?: number;
  change24h?: number;
  change7d?: number;
  timestamp: Date;
  source: string;
  createdAt: Date;
}

export interface SentimentDocument {
  _id?: ObjectId;
  asset: string;
  score: number;
  label: string;
  trend: "up" | "down" | "neutral";
  sources: {
    twitter?: number;
    reddit?: number;
    news?: number;
  };
  timestamp: Date;
  createdAt: Date;
}

export interface NetworkStatsDocument {
  _id?: ObjectId;
  network: string;
  activeNodes: number;
  jobsPerDay: number;
  utilizationRate?: number;
  tps?: number;
  timestamp: Date;
  createdAt: Date;
}

export interface UserDocument {
  _id?: ObjectId;
  walletAddress: string;
  privyId?: string;
  createdAt: Date;
  updatedAt: Date;
  preferences?: {
    favoriteAssets?: string[];
    notifications?: boolean;
  };
}
