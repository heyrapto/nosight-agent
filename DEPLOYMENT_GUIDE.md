# 🚀 Nosight Dashboard - Deployment Guide

## Quick Start (5 Minutes)

### 1. Get Required API Keys

**Gemini API Key** (Required - FREE):
1. Visit: https://makersuite.google.com/app/apikey
2. Sign in with Google
3. Click "Create API Key"
4. Copy and save the key

**MongoDB** (Required):

**Option A - Local MongoDB (Recommended for Development)**:
```bash
# macOS
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# Connection string:
MONGODB_URI=mongodb://localhost:27017/nosight
```

**Option B - MongoDB Atlas (Free Cloud)**:
1. Visit: https://www.mongodb.com/cloud/atlas
2. Create free account and cluster
3. Get connection string
4. Use: `MONGODB_URI=mongodb+srv://...`

### 2. Setup Environment

```bash
# Copy environment template
cp .env.example .env.local

# Edit .env.local and add:
GEMINI_API_KEY=your_gemini_key_here
MONGODB_URI=mongodb://localhost:27017/nosight

# Keep the existing values for:
# - NEXT_PUBLIC_PRIVY_APP_ID (already configured)
# - OPENROUTER_API_KEY (already configured)
# - COINCAP_API_KEY (already configured)
```

### 3. Install & Run

```bash
# Install dependencies
npm install --legacy-peer-deps

# Start both agent and frontend
npm run dev

# Or start separately:
# Terminal 1: npm run dev:agent
# Terminal 2: npm run dev:ui
```

### 4. Access Dashboard

- **Frontend**: http://localhost:3000
- **Agent Server**: http://localhost:4111

---

## 🐳 Docker Deployment

### Build Docker Image

```bash
docker build -t nosight-dashboard .
```

### Run with Docker

```bash
docker run -d \
  -p 3000:3000 \
  -p 4111:4111 \
  -e GEMINI_API_KEY=$GEMINI_API_KEY \
  -e MONGODB_URI=$MONGODB_URI \
  -e OPENROUTER_API_KEY=$OPENROUTER_API_KEY \
  -e COINCAP_API_KEY=$COINCAP_API_KEY \
  -e NEXT_PUBLIC_PRIVY_APP_ID=$NEXT_PUBLIC_PRIVY_APP_ID \
  --name nosight \
  nosight-dashboard
```

### Docker Compose

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:latest
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db
    environment:
      - MONGO_INITDB_DATABASE=nosight

  nosight:
    build: .
    ports:
      - "3000:3000"
      - "4111:4111"
    environment:
      - GEMINI_API_KEY=${GEMINI_API_KEY}
      - MONGODB_URI=mongodb://mongodb:27017/nosight
      - OPENROUTER_API_KEY=${OPENROUTER_API_KEY}
      - COINCAP_API_KEY=${COINCAP_API_KEY}
      - NEXT_PUBLIC_PRIVY_APP_ID=${NEXT_PUBLIC_PRIVY_APP_ID}
    depends_on:
      - mongodb

volumes:
  mongodb_data:
```

Run with:
```bash
docker-compose up -d
```

---

## 🌐 Nosana Network Deployment

### Prerequisites

1. Install Nosana CLI:
```bash
npm install -g @nosana/cli
```

2. Configure Nosana:
```bash
nosana login
```

### Job Definition

The project includes Nosana job definitions in `/nos_job_def/`:

- `nosana_mastra_job_definition.json` - Main deployment job

### Deploy to Nosana

```bash
# Build and push Docker image
docker build -t your-registry/nosight-dashboard .
docker push your-registry/nosight-dashboard

# Submit job to Nosana network
nosana job run --file nos_job_def/nosana_mastra_job_definition.json
```

### Environment Variables for Nosana

Set these in your Nosana job configuration:

```json
{
  "env": {
    "GEMINI_API_KEY": "your_key",
    "MONGODB_URI": "mongodb+srv://...",
    "OPENROUTER_API_KEY": "your_key",
    "COINCAP_API_KEY": "your_key",
    "NEXT_PUBLIC_PRIVY_APP_ID": "your_app_id"
  }
}
```

---

## ☁️ Cloud Platform Deployment

### Vercel (Frontend + API Routes)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard:
# - GEMINI_API_KEY
# - MONGODB_URI
# - OPENROUTER_API_KEY
# - COINCAP_API_KEY
# - NEXT_PUBLIC_PRIVY_APP_ID
```

**Note**: For Vercel, you'll need to deploy the Mastra agent separately (e.g., on Railway, Render, or Fly.io).

### Railway

1. Connect your GitHub repo
2. Add environment variables
3. Deploy automatically on push

### Render

1. Create new Web Service
2. Connect GitHub repo
3. Build command: `npm run build`
4. Start command: `npm start`
5. Add environment variables

### Fly.io

```bash
# Install flyctl
curl -L https://fly.io/install.sh | sh

# Login and deploy
fly auth login
fly launch
fly secrets set GEMINI_API_KEY=xxx MONGODB_URI=xxx ...
fly deploy
```

---

## 📊 Production Checklist

### Before Deployment

- [ ] Set all environment variables
- [ ] Test MongoDB connection
- [ ] Verify API keys are valid
- [ ] Test all API endpoints locally
- [ ] Run `npm run build` successfully
- [ ] Check Docker build works
- [ ] Review security settings

### MongoDB Production Setup

For production, use MongoDB Atlas:

1. **Enable Authentication**:
   - Create database user
   - Use strong password
   - Restrict IP access

2. **Enable Backups**:
   - Enable automated backups in Atlas
   - Set retention period

3. **Connection String**:
   ```
   mongodb+srv://username:password@cluster.mongodb.net/nosight?retryWrites=true&w=majority
   ```

### Security Considerations

1. **Environment Variables**:
   - NEVER commit `.env.local`
   - Use secrets management in production
   - Rotate API keys regularly

2. **API Rate Limiting**:
   - Monitor CoinGecko usage (50 calls/min free)
   - Implement additional caching if needed
   - Consider upgrading to paid tiers

3. **Database Security**:
   - Enable authentication
   - Use SSL/TLS connections
   - Restrict network access
   - Regular backups

4. **CORS & Headers**:
   - Configure proper CORS policies
   - Set security headers
   - Enable HTTPS in production

---

## 🔍 Health Checks

### API Endpoints

Test your deployment:

```bash
# Market Data
curl https://your-domain.com/api/market-data?assets=nosana

# Network Stats
curl https://your-domain.com/api/network-stats

# Sentiment
curl https://your-domain.com/api/sentiment?asset=nosana

# Price History
curl https://your-domain.com/api/price-history?asset=nosana&days=7
```

### Agent Health

```bash
# Check agent is running
curl http://your-domain:4111/health
```

### MongoDB Connection

```bash
# Test connection
mongosh "your-mongodb-uri" --eval "db.adminCommand('ping')"
```

---

## 📈 Monitoring & Logs

### Application Logs

```bash
# Docker logs
docker logs nosight

# Follow logs
docker logs -f nosight

# Last 100 lines
docker logs --tail 100 nosight
```

### MongoDB Logs

```bash
# Docker MongoDB logs
docker logs mongodb

# Local MongoDB logs
tail -f /usr/local/var/log/mongodb/mongo.log
```

### Performance Monitoring

Monitor these metrics:

- API response times
- Cache hit rates
- Agent response times
- Database query performance
- Memory usage
- API rate limit usage

---

## 🐛 Troubleshooting

### Common Issues

**1. MongoDB Connection Failed**

```bash
# Check if MongoDB is running
ps aux | grep mongod

# Test connection
mongosh mongodb://localhost:27017/nosight

# Check firewall/network
telnet your-mongodb-host 27017
```

**2. Gemini API Error**

```bash
# Test API key
curl -X POST \
  -H "Content-Type: application/json" \
  -d '{"contents":[{"parts":[{"text":"Hello"}]}]}' \
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=YOUR_API_KEY"
```

**3. Agent Not Responding**

- Check port 4111 is not in use
- Verify environment variables are set
- Check agent logs for errors
- Ensure MongoDB is accessible

**4. Build Errors**

```bash
# Clear cache
rm -rf .next node_modules
npm install --legacy-peer-deps
npm run build
```

---

## 🔄 Updates & Maintenance

### Update Dependencies

```bash
# Check for updates
npm outdated

# Update (carefully)
npm update

# Rebuild
npm run build
```

### Database Maintenance

```bash
# Backup MongoDB
mongodump --uri="mongodb://localhost:27017/nosight" --out=/path/to/backup

# Restore
mongorestore --uri="mongodb://localhost:27017/nosight" /path/to/backup/nosight
```

### Clear Cache

To clear the MongoDB cache:

```javascript
// Connect to MongoDB and clear collections
db.market_data.deleteMany({});
db.network_stats.deleteMany({});
db.sentiments.deleteMany({});
```

---

## 📞 Support & Resources

### Documentation

- [Setup Guide](./SETUP.md)
- [Integration Status](./INTEGRATION_STATUS.md)
- [Integration Guide](./INTEGRATION_GUIDE.md)

### External Resources

- [Mastra Docs](https://mastra.ai)
- [Nosana CLI](https://github.com/nosana-ci/nosana-cli)
- [Nosana SDK](https://github.com/nosana-ci/nosana-sdk)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- [Google Gemini](https://ai.google.dev)

### Community

- [Nosana Discord](https://discord.gg/nosana)
- [SuperTeam Challenge](https://earn.superteam.fun/listing/nosana-builders-challenge-agents-102)

---

## ✅ Deployment Complete!

Once deployed, your dashboard will:

- ✅ Fetch real-time crypto prices from CoinGecko
- ✅ Display Solana network statistics
- ✅ Show market sentiment analysis
- ✅ Provide AI-powered market insights via Gemini
- ✅ Cache data in MongoDB for performance
- ✅ Stream real-time agent responses
- ✅ Auto-refresh data at optimal intervals

**Access your dashboard and start analyzing!** 🚀

---

**Last Updated**: October 19, 2025
