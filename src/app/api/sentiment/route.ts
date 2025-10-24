import { NextRequest, NextResponse } from "next/server";
import { getDatabase, collections } from "@/lib/mongodb";
import { SentimentDocument } from "@/lib/mongodb-schemas";

const CACHE_DURATION = 120000; // 2 minutes

// Helper to fetch sentiment from CoinGecko (free tier)
async function fetchSentimentFromCoinGecko(coinId: string) {
  try {
    const response = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=true&developer_data=false&sparkline=false`,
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

    // Calculate sentiment score based on various metrics
    const priceChange24h = data.market_data?.price_change_percentage_24h || 0;
    const priceChange7d = data.market_data?.price_change_percentage_7d || 0;
    const sentimentVotesUp = data.sentiment_votes_up_percentage || 50;
    
    // Weighted sentiment calculation
    const priceWeight = 0.4;
    const communityWeight = 0.6;
    
    const priceSentiment = ((priceChange24h + priceChange7d) / 2 + 50) / 100;
    const communitySentiment = sentimentVotesUp / 100;
    
    const overallScore = (priceSentiment * priceWeight + communitySentiment * communityWeight);
    
    // Determine label and trend
    let label = "Neutral";
    let trend: "up" | "down" | "neutral" = "neutral";
    
    if (overallScore >= 0.65) {
      label = "Positive";
      trend = "up";
    } else if (overallScore >= 0.55) {
      label = "Slightly Positive";
      trend = "up";
    } else if (overallScore <= 0.35) {
      label = "Negative";
      trend = "down";
    } else if (overallScore <= 0.45) {
      label = "Slightly Negative";
      trend = "down";
    }

    return {
      score: parseFloat(overallScore.toFixed(2)),
      label,
      trend,
      sources: {
        community: sentimentVotesUp,
        price24h: priceChange24h,
        price7d: priceChange7d,
      },
    };
  } catch (error) {
    console.error("Error fetching sentiment from CoinGecko:", error);
    throw error;
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const asset = searchParams.get("asset") || "nosana";

    console.log("😊 Fetching sentiment for:", asset);

    let dbAvailable = true;
    let sentimentCollection;

    // Try to connect to database
    try {
      const db = await getDatabase();
      sentimentCollection = db.collection<SentimentDocument>(
        collections.sentiments
      );
    } catch (dbError) {
      console.warn("⚠️ MongoDB unavailable, using API only:", dbError);
      dbAvailable = false;
    }

    // Check cache first if DB is available
    if (dbAvailable && sentimentCollection) {
      try {
        const cachedSentiment = await sentimentCollection.findOne(
          {
            asset: asset.toLowerCase(),
            timestamp: {
              $gte: new Date(Date.now() - CACHE_DURATION),
            },
          },
          {
            sort: { timestamp: -1 },
          }
        );

        if (cachedSentiment) {
          console.log("✅ Using cached sentiment data");
          return NextResponse.json({
            success: true,
            data: {
              score: cachedSentiment.score,
              label: cachedSentiment.label,
              trend: cachedSentiment.trend,
              sources: cachedSentiment.sources,
            },
            timestamp: cachedSentiment.timestamp.toISOString(),
          });
        }
      } catch (cacheError) {
        console.warn("⚠️ Cache check failed:", cacheError);
        // Continue to fetch from API
      }
    }

    // Fetch fresh sentiment data
    try {
      const sentimentData = await fetchSentimentFromCoinGecko(asset.toLowerCase());

      const sentimentDoc: SentimentDocument = {
        asset: asset.toLowerCase(),
        score: sentimentData.score,
        label: sentimentData.label,
        trend: sentimentData.trend,
        sources: sentimentData.sources,
        timestamp: new Date(),
        createdAt: new Date(),
      };

      // Try to save to database if available
      if (dbAvailable && sentimentCollection) {
        try {
          await sentimentCollection.insertOne(sentimentDoc);
        } catch (saveError) {
          console.warn("⚠️ Failed to cache sentiment data:", saveError);
          // Continue anyway since we have the data
        }
      }

      console.log("✅ Fetched fresh sentiment data:", sentimentData);

      return NextResponse.json({
        success: true,
        data: {
          score: sentimentDoc.score,
          label: sentimentDoc.label,
          trend: sentimentDoc.trend,
          sources: sentimentDoc.sources,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (apiError) {
      console.error("❌ Error fetching sentiment from API:", apiError);
      throw apiError; // Let outer catch handle it
    }
  } catch (error) {
    console.error("❌ Error in sentiment API:", error);
    
    // Return fallback sentiment data
    return NextResponse.json({
      success: true,
      data: {
        score: 0.78,
        label: "Positive",
        trend: "up" as const,
        sources: {
          community: 75,
          price24h: 12.5,
          price7d: 8.3,
        },
      },
      timestamp: new Date().toISOString(),
      note: "Using fallback data due to API error",
    });
  }
}
