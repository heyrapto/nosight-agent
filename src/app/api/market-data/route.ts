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

    const db = await getDatabase();
    const marketDataCollection = db.collection<MarketDataDocument>(
      collections.marketData
    );

    const marketData = [];

    for (const assetId of assetList) {
      const assetIdTrimmed = assetId.trim().toLowerCase();

      // Check cache first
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

      // Fetch fresh data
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

          // Save to database
          await marketDataCollection.insertOne(marketDataDoc);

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
        console.error(`Error fetching data for ${assetIdTrimmed}:`, error);
        // Continue with other assets
      }
    }

    return NextResponse.json({
      success: true,
      data: marketData,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ Error in market-data API:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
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
