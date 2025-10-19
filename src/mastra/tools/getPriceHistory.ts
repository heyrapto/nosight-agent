import { createTool } from "@mastra/core/tools";
import { z } from "zod";

const getPriceHistoryInputSchema = z.object({
  asset: z
    .string()
    .describe("Cryptocurrency asset (e.g., 'bitcoin', 'ethereum', 'nosana')"),
  days: z
    .number()
    .default(7)
    .describe("Number of days of historical data (1-365)"),
});

const getPriceHistoryOutputSchema = z.object({
  asset: z.string(),
  currency: z.string(),
  prices: z.array(
    z.object({
      timestamp: z.number(),
      price: z.number(),
    })
  ),
  stats: z.object({
    minPrice: z.number(),
    maxPrice: z.number(),
    avgPrice: z.number(),
    volatility: z.number(),
    changePercent: z.number(),
  }),
  summary: z.string(),
});

export const getPriceHistory = createTool({
  id: "getPriceHistory",
  inputSchema: getPriceHistoryInputSchema,
  outputSchema: getPriceHistoryOutputSchema,
  description:
    "Fetches historical price data for a cryptocurrency from CoinGecko and calculates key statistics",
  execute: async ({ context }) => {
    const { asset, days } = context;

    console.log(`📈 Fetching ${days}-day price history for:`, asset);

    try {
      const assetId = asset.toLowerCase();

      // Fetch historical market chart data from CoinGecko
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/${assetId}/market_chart?vs_currency=usd&days=${days}&interval=daily`,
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

      // Transform price data
      const prices = data.prices.map(([timestamp, price]: [number, number]) => ({
        timestamp,
        price,
      }));

      // Calculate statistics
      const priceValues = prices.map((p: { price: number }) => p.price);
      const minPrice = Math.min(...priceValues);
      const maxPrice = Math.max(...priceValues);
      const avgPrice =
        priceValues.reduce((sum: number, price: number) => sum + price, 0) /
        priceValues.length;

      // Calculate volatility (standard deviation of returns)
      const returns = [];
      for (let i = 1; i < priceValues.length; i++) {
        returns.push((priceValues[i] - priceValues[i - 1]) / priceValues[i - 1]);
      }
      const avgReturn =
        returns.reduce((sum, ret) => sum + ret, 0) / returns.length;
      const variance =
        returns.reduce((sum, ret) => sum + Math.pow(ret - avgReturn, 2), 0) /
        returns.length;
      const volatility = Math.sqrt(variance) * 100;

      // Calculate overall price change percentage
      const firstPrice = priceValues[0];
      const lastPrice = priceValues[priceValues.length - 1];
      const changePercent = ((lastPrice - firstPrice) / firstPrice) * 100;

      const stats = {
        minPrice,
        maxPrice,
        avgPrice,
        volatility: parseFloat(volatility.toFixed(2)),
        changePercent: parseFloat(changePercent.toFixed(2)),
      };

      const summary = `Over the past ${days} days, ${asset} has ${changePercent > 0 ? "gained" : "lost"} ${Math.abs(changePercent).toFixed(2)}%. The price ranged from $${minPrice.toFixed(4)} to $${maxPrice.toFixed(4)}, with an average of $${avgPrice.toFixed(4)}. Volatility is ${volatility > 5 ? "high" : volatility > 2 ? "moderate" : "low"} at ${volatility.toFixed(2)}%.`;

      const result = {
        asset,
        currency: "usd",
        prices: prices.slice(0, 30), // Limit to 30 data points for response size
        stats,
        summary,
      };

      console.log("✅ Price history fetched:", {
        asset,
        days,
        dataPoints: prices.length,
      });

      return result;
    } catch (error) {
      console.error("❌ Error fetching price history:", error);
      throw new Error(
        `Failed to fetch price history for ${asset}: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  },
});
