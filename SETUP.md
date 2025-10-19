# 🚀 Nosight Dashboard - Setup Guide

This guide will help you set up and run the Nosight Dashboard with all integrations properly configured.

## 📋 Prerequisites

Before you begin, ensure you have:

- **Node.js** (v18 or higher)
- **npm** or **pnpm** package manager
- **MongoDB** (local or cloud instance)
- API keys for external services (instructions below)

## 🔑 Getting API Keys

### 1. Gemini AI (Required)

The dashboard uses Google's Gemini AI for the intelligent analysis agent.

**Steps:**
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the API key
5. Add to `.env.local`: `GEMINI_API_KEY=your_key_here`

**Note:** Gemini has a generous free tier perfect for development and testing.

### 2. MongoDB (Required)

The dashboard uses MongoDB for data caching and storage.

**Option A: Local MongoDB**
```bash
# Install MongoDB locally
# macOS (with Homebrew)
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community

# Connection string
MONGODB_URI=mongodb://localhost:27017/nosight
```

**Option B: MongoDB Atlas (Cloud)**
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Get your connection string
4. Add to `.env.local`: `MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/nosight`

### 3. Privy (Required for Wallet Auth)

Already configured in your `.env.local`:
```
NEXT_PUBLIC_PRIVY_APP_ID=cmgqs8xx600aoie0cwz7amjq2
```

### 4. OpenRouter (Optional Fallback)

Already configured in your `.env.local` as a fallback AI provider.

### 5. Other APIs (Optional)

- **Solana RPC**: Free public endpoint provided (can upgrade for better performance)
- **CoinCap/CoinGecko**: Already configured, optional paid tiers for higher limits

## ⚙️ Installation Steps

### 1. Clone and Install Dependencies

```bash
# Navigate to project directory
cd /workspace

# Install dependencies
npm install --legacy-peer-deps
```

### 2. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your API keys:

```env
# Required
GEMINI_API_KEY=your_gemini_api_key_here
MONGODB_URI=mongodb://localhost:27017/nosight
NEXT_PUBLIC_PRIVY_APP_ID=cmgqs8xx600aoie0cwz7amjq2

# Optional (already configured)
OPENROUTER_API_KEY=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
COINCAP_API_KEY=f021e0d1bba052d4f73ce1d30b4b1a6073f246b726991244d6302cb5a61ea1aa
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
```

### 3. Start MongoDB (if using local)

```bash
# macOS
brew services start mongodb-community

# Linux (systemd)
sudo systemctl start mongod

# Or run manually
mongod --dbpath /path/to/data/directory
```

### 4. Run the Development Servers

The application has two components:

**Terminal 1: Mastra Agent Server**
```bash
npm run dev:agent
```

**Terminal 2: Next.js Frontend**
```bash
npm run dev:ui
```

**Or run both together:**
```bash
npm run dev
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Agent Server**: http://localhost:4111

## 🧪 Testing the Integration

### 1. Test Market Data API

```bash
curl http://localhost:3000/api/market-data?assets=nosana,bitcoin,solana
```

Expected response:
```json
{
  "success": true,
  "data": [
    {
      "symbol": "NOS",
      "name": "Nosana",
      "price": 2.45,
      "change24h": 12.5,
      "volume24h": "$2.3M",
      "marketCap": "$45.2M"
    }
  ]
}
```

### 2. Test Network Stats API

```bash
curl http://localhost:3000/api/network-stats
```

### 3. Test Sentiment API

```bash
curl http://localhost:3000/api/sentiment?asset=nosana
```

### 4. Test the Agent

Open the dashboard at http://localhost:3000 and try these queries:

- "Analyze Bitcoin price trends"
- "What's the current sentiment for Ethereum?"
- "Check Solana network statistics"
- "Give me a comprehensive market overview"

## 📦 Data Flow Architecture

```
User Query → Frontend (Next.js)
    ↓
CopilotKit Streaming → Mastra Agent (Gemini AI)
    ↓
Mastra Tools → External APIs (CoinGecko, Solana RPC)
    ↓
MongoDB Cache → Real-time Response → Frontend
```

## 🔧 Troubleshooting

### MongoDB Connection Issues

```bash
# Check if MongoDB is running
mongod --version
ps aux | grep mongo

# Check connection
mongosh mongodb://localhost:27017/nosight
```

### API Rate Limits

If you hit rate limits:
1. **CoinGecko**: Upgrade to Pro plan or implement longer caching
2. **Solana RPC**: Use a paid provider (QuickNode, Alchemy)
3. **Gemini**: Monitor usage in Google AI Studio

### Agent Not Responding

1. Check if agent server is running on port 4111
2. Verify `GEMINI_API_KEY` or `OPENROUTER_API_KEY` is set
3. Check console logs for errors
4. Ensure MongoDB is connected

### Build Errors

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps

# Clear Next.js cache
rm -rf .next
npm run build
```

## 🚢 Production Deployment

### 1. Nosana Network Deployment

The project includes Docker configuration for Nosana network:

```bash
# Build the Docker image
docker build -t nosight-dashboard .

# Run with environment variables
docker run -p 3000:3000 -p 4111:4111 \
  -e GEMINI_API_KEY=$GEMINI_API_KEY \
  -e MONGODB_URI=$MONGODB_URI \
  nosight-dashboard
```

### 2. Environment Variables for Production

Make sure to set these in your production environment:

```env
NODE_ENV=production
GEMINI_API_KEY=your_production_key
MONGODB_URI=your_production_mongodb_uri
NEXT_PUBLIC_PRIVY_APP_ID=your_privy_app_id
```

### 3. MongoDB Production Setup

For production, use:
- MongoDB Atlas (managed cloud)
- Or a dedicated MongoDB server with backups
- Enable authentication and SSL

## 📊 Features Implemented

✅ **Real-time Market Data**
- CoinGecko API integration
- Live price updates every 30 seconds
- Multiple cryptocurrency support

✅ **Solana Network Stats**
- Active validator count
- Transaction per second (TPS)
- Network utilization metrics

✅ **Sentiment Analysis**
- Community sentiment from CoinGecko
- Price trend analysis
- Multi-factor sentiment scoring

✅ **AI Agent (Gemini)**
- Tool-calling with real APIs
- Comprehensive market analysis
- Natural language queries

✅ **MongoDB Caching**
- Reduces API calls
- Faster response times
- Historical data storage

✅ **CopilotKit Streaming**
- Real-time AI responses
- Streaming tool execution
- Interactive chat interface

## 🎯 Next Steps

1. **Monitor API Usage**: Check your usage on each API platform
2. **Customize Analysis**: Adjust agent instructions in `src/mastra/agents/index.ts`
3. **Add More Tools**: Create new tools in `src/mastra/tools/`
4. **Deploy**: Deploy to Nosana network or your preferred platform

## 📚 Resources

- [Mastra Documentation](https://mastra.ai)
- [Nosana CLI](https://github.com/nosana-ci/nosana-cli)
- [Nosana SDK](https://github.com/nosana-ci/nosana-sdk)
- [CoinGecko API](https://www.coingecko.com/en/api)
- [Google Gemini API](https://ai.google.dev)
- [MongoDB Documentation](https://docs.mongodb.com)

## 🆘 Support

If you encounter issues:
1. Check the logs in both terminal windows
2. Verify all API keys are correct
3. Ensure MongoDB is running and accessible
4. Review the error messages in browser console
5. Check the INTEGRATION_GUIDE.md for detailed architecture

---

**Built for the Nosana Builders Challenge** 🚀
