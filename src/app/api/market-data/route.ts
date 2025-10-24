import { NextRequest, NextResponse } from "next/server";
import { getDatabase, collections } from "@/lib/mongodb";
import { MarketDataDocument } from "@/lib/mongodb-schemas";

const COINGECKO_API = "https://api.coingecko.com/api/v3";
const CACHE_DURATION = 30000; // 30 seconds

// Helper to fetch from CoinGecko
async function fetchCoinGeckoData(coinId: string) {
  try {
    const response = await fetch(
      `${COINGECKO_API}/coins/markets?vs_currency=usd&ids=${coinId}&order=market_cap_desc&per_page=1&page=1&sparkline=false&price_change_percentage=24h,7d`,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`CoinGecko API error: ${response.status}`);
    }

    const data = await response.json();
    return data[0] || null;
  } catch (error) {
    console.error("Error fetching from CoinGecko:", error);
    throw error;
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const assets = searchParams.get("assets") || "nosana,bitcoin,solana";
    const assetList = assets.split(",");

    console.log("📊 Fetching market data for:", assetList);

    const marketData = [];
    let dbAvailable = true;
    let marketDataCollection;

    // Try to connect to database
    try {
      const db = await getDatabase();
      marketDataCollection = db.collection<MarketDataDocument>(
        collections.marketData
      );
    } catch (dbError) {
      console.warn("⚠️ MongoDB unavailable, using API only:", dbError);
      dbAvailable = false;
    }

    for (const assetId of assetList) {
      const assetIdTrimmed = assetId.trim().toLowerCase();

      // Check cache first if DB is available
      if (dbAvailable && marketDataCollection) {
        try {
          const cachedData = await marketDataCollection.findOne(
            {
              asset: assetIdTrimmed,
              timestamp: {
                $gte: new Date(Date.now() - CACHE_DURATION),
              },
            },
            {
              sort: { timestamp: -1 },
            }
          );

          if (cachedData) {
            console.log(`✅ Using cached data for ${assetIdTrimmed}`);
            marketData.push({
              symbol: cachedData.symbol,
              name: cachedData.name,
              price: cachedData.price,
              change24h: cachedData.change24h || 0,
              volume24h: formatNumber(cachedData.volume24h || 0),
              marketCap: formatNumber(cachedData.marketCap || 0),
            });
            continue;
          }
        } catch (cacheError) {
          console.warn(`⚠️ Cache check failed for ${assetIdTrimmed}:`, cacheError);
          // Continue to fetch from API
        }
      }

      // Fetch fresh data from CoinGecko
      try {
        const coinData = await fetchCoinGeckoData(assetIdTrimmed);

        if (coinData) {
          const marketDataDoc: MarketDataDocument = {
            asset: assetIdTrimmed,
            symbol: coinData.symbol.toUpperCase(),
            name: coinData.name,
            price: coinData.current_price,
            marketCap: coinData.market_cap,
            volume24h: coinData.total_volume,
            change24h: coinData.price_change_percentage_24h,
            change7d: coinData.price_change_percentage_7d_in_currency,
            timestamp: new Date(),
            source: "coingecko",
            createdAt: new Date(),
          };

          // Try to save to database if available
          if (dbAvailable && marketDataCollection) {
            try {
              await marketDataCollection.insertOne(marketDataDoc);
            } catch (saveError) {
              console.warn(`⚠️ Failed to cache data for ${assetIdTrimmed}:`, saveError);
              // Continue anyway since we have the data
            }
          }

          marketData.push({
            symbol: marketDataDoc.symbol,
            name: marketDataDoc.name,
            price: marketDataDoc.price,
            change24h: marketDataDoc.change24h || 0,
            volume24h: formatNumber(marketDataDoc.volume24h || 0),
            marketCap: formatNumber(marketDataDoc.marketCap || 0),
          });

          console.log(`✅ Fetched fresh data for ${assetIdTrimmed}`);
        }
      } catch (error) {
        console.error(`❌ Error fetching data for ${assetIdTrimmed}:`, error);
        // Add fallback data for this specific asset
        marketData.push(getFallbackMarketData(assetIdTrimmed));
      }
    }

    return NextResponse.json({
      success: true,
      data: marketData,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ Error in market-data API:", error);
    
    // Return fallback data instead of error
    const assets = new URL(req.url).searchParams.get("assets") || "nosana,bitcoin,solana";
    const assetList = assets.split(",");
    
    return NextResponse.json({
      success: true,
      data: assetList.map((asset) => getFallbackMarketData(asset.trim().toLowerCase())),
      timestamp: new Date().toISOString(),
      note: "Using fallback data due to API error",
    });
  }
}

// Fallback market data for when APIs fail
function getFallbackMarketData(asset: string) {
  const fallbackData: Record<string, any> = {
    nosana: {
      symbol: "NOS",
      name: "Nosana",
      price: 2.45,
      change24h: 5.2,
      volume24h: "$1.2M",
      marketCap: "$45.6M",
    },
    bitcoin: {
      symbol: "BTC",
      name: "Bitcoin",
      price: 67500,
      change24h: 2.1,
      volume24h: "$32.5B",
      marketCap: "$1.3T",
    },
    solana: {
      symbol: "SOL",
      name: "Solana",
      price: 145,
      change24h: 3.8,
      volume24h: "$2.8B",
      marketCap: "$68.9B",
    },
  };

  return fallbackData[asset] || {
    symbol: asset.toUpperCase().substring(0, 3),
    name: asset.charAt(0).toUpperCase() + asset.slice(1),
    price: 0,
    change24h: 0,
    volume24h: "$0",
    marketCap: "$0",
  };
}

// Helper to format large numbers
function formatNumber(num: number): string {
  if (num >= 1e9) {
    return `$${(num / 1e9).toFixed(2)}B`;
  } else if (num >= 1e6) {
    return `$${(num / 1e6).toFixed(2)}M`;
  } else if (num >= 1e3) {
    return `$${(num / 1e3).toFixed(2)}K`;
  }
  return `$${num.toFixed(2)}`;
}
