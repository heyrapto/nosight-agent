import { createTool } from "@mastra/core/tools";
import { z } from "zod";

const getMarketSentimentInputSchema = z.object({
  asset: z
    .string()
    .describe("Cryptocurrency asset to get sentiment for (e.g., 'bitcoin', 'ethereum', 'nosana')"),
});

const getMarketSentimentOutputSchema = z.object({
  asset: z.string(),
  score: z.number(),
  label: z.string(),
  trend: z.enum(["up", "down", "neutral"]),
  sources: z.object({
    community: z.number().nullable(),
    price24h: z.number().nullable(),
    price7d: z.number().nullable(),
  }),
  interpretation: z.string(),
});

export const getMarketSentiment = createTool({
  id: "getMarketSentiment",
  inputSchema: getMarketSentimentInputSchema,
  outputSchema: getMarketSentimentOutputSchema,
  description:
    "Analyzes market sentiment for a cryptocurrency based on price trends, community sentiment, and social metrics from CoinGecko",
  execute: async ({ context }) => {
    const { asset } = context;

    console.log("😊 Fetching market sentiment for:", asset);

    try {
      const assetId = asset.toLowerCase();

      // Fetch coin data from CoinGecko
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/${assetId}?localization=false&tickers=false&market_data=true&community_data=true&developer_data=false&sparkline=false`,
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

      // Extract sentiment data
      const priceChange24h = data.market_data?.price_change_percentage_24h || 0;
      const priceChange7d = data.market_data?.price_change_percentage_7d || 0;
      const sentimentVotesUp = data.sentiment_votes_up_percentage || 50;

      // Calculate weighted sentiment score
      const priceWeight = 0.4;
      const communityWeight = 0.6;

      const priceSentiment = ((priceChange24h + priceChange7d) / 2 + 50) / 100;
      const communitySentiment = sentimentVotesUp / 100;

      const overallScore =
        priceSentiment * priceWeight + communitySentiment * communityWeight;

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

      const interpretation = `Market sentiment for ${data.name} is ${label.toLowerCase()} with a score of ${overallScore.toFixed(2)}. Community sentiment is ${sentimentVotesUp.toFixed(1)}% positive, while the price has ${priceChange24h > 0 ? "increased" : "decreased"} by ${Math.abs(priceChange24h).toFixed(2)}% in the last 24 hours.`;

      const result = {
        asset: data.name,
        score: parseFloat(overallScore.toFixed(2)),
        label,
        trend,
        sources: {
          community: sentimentVotesUp,
          price24h: priceChange24h,
          price7d: priceChange7d,
        },
        interpretation,
      };

      console.log("✅ Market sentiment fetched:", {
        asset: data.name,
        score: result.score,
        label,
      });

      return result;
    } catch (error) {
      console.error("❌ Error fetching market sentiment:", error);
      throw new Error(
        `Failed to fetch market sentiment for ${asset}: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  },
});
