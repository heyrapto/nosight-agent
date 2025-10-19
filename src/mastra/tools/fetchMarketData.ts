import { createTool } from "@mastra/core/tools";
import { z } from "zod";

const fetchMarketDataInputSchema = z.object({
  symbol: z
    .string()
    .describe(
      "Cryptocurrency symbol (e.g., 'bitcoin', 'ethereum', 'solana') or asset slug"
    ),
  days: z
    .number()
    .default(7)
    .describe("Number of days of historical data (1-365)"),
  interval: z
    .enum(["daily", "hourly"])
    .default("daily")
    .describe("Data interval (daily recommended for longer periods)"),
});

const fetchMarketDataOutputSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  name: z.string(),
  current_price: z.number(),
  market_cap: z.number().nullable(),
  total_volume: z.number().nullable(),
  price_change_24h: z.number().nullable(),
  price_change_percentage_24h: z.number().nullable(),
  price_change_percentage_7d: z.number().nullable(),
  rank: z.number().nullable(),
  supply: z.number().nullable(),
  max_supply: z.number().nullable(),
  historical_data: z.array(
    z.object({
      timestamp: z.number(),
      price: z.number(),
    })
  ),
  technical_indicators: z.object({
    rsi: z.number().nullable(),
    sma_20: z.number().nullable(),
    ema_20: z.number().nullable(),
    volatility: z.number(),
  }),
  analysis_summary: z.string(),
});

export const fetchMarketData = createTool({
  id: "fetchMarketData",
  inputSchema: fetchMarketDataInputSchema,
  outputSchema: fetchMarketDataOutputSchema,
  description:
    "Fetches comprehensive cryptocurrency market data from CoinGecko including current prices, historical data, and derived technical indicators",
  execute: async ({ context }) => {
    const { symbol, days, interval } = context;

    console.log("🔍 Fetching market data for:", { symbol, days, interval });

    try {
      // Add timeout for API calls
      const FETCH_TIMEOUT = 10000; // 10 seconds
      const fetchWithTimeout = async (url: string, options: RequestInit) => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

        try {
          const response = await fetch(url, {
            ...options,
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          return response;
        } catch (error) {
          clearTimeout(timeoutId);
          throw error;
        }
      };

      // Resolve CoinGecko coin id via search
      const searchUrl = `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(
        symbol
      )}`;
      const searchRes = await fetchWithTimeout(searchUrl, {});
      if (!searchRes.ok) throw new Error(`Search failed: ${searchRes.status}`);
      const searchJson = await searchRes.json();
      const coin = searchJson.coins?.[0];
      const coinId: string = coin?.id || symbol.toLowerCase();

      // Fetch market data
      const marketUrl = `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&community_data=true&developer_data=false&sparkline=false`;
      const marketRes = await fetchWithTimeout(marketUrl, {});
      if (!marketRes.ok) throw new Error(`Market fetch failed: ${marketRes.status}`);
      const market = await marketRes.json();

      // Historical data
      const histInterval = interval === "hourly" ? "hourly" : "daily";
      const historyUrl = `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}&interval=${histInterval}`;
      const histRes = await fetchWithTimeout(historyUrl, {});
      if (!histRes.ok) throw new Error(`History fetch failed: ${histRes.status}`);
      const hist = await histRes.json();
      const historical_data: Array<{ timestamp: number; price: number }> = (
        hist.prices as Array<[number, number]>
      ).map(([ts, price]) => ({ timestamp: ts, price: Number(price) }));

      // Get technical indicators (requires paid tier, so we'll calculate basic ones)
      const technical_indicators = {
        rsi: null as number | null,
        sma_20: null as number | null,
        ema_20: null as number | null,
        volatility: 0,
      };

      // Compute simple SMA/EMA locally from historical
      const closes = historical_data.map((d) => d.price);
      if (closes.length >= 20) {
        const smaWindow = closes.slice(-20);
        technical_indicators.sma_20 =
          smaWindow.reduce((s, v) => s + v, 0) / smaWindow.length;
        // EMA 20
        const k = 2 / (20 + 1);
        let ema = smaWindow[0];
        for (let i = 1; i < smaWindow.length; i++) {
          ema = smaWindow[i] * k + ema * (1 - k);
        }
        technical_indicators.ema_20 = ema;
      }

      // Calculate volatility from historical data
      const prices = historical_data.map((d) => d.price);
      technical_indicators.volatility = calculateVolatility(prices);

      // Calculate price changes
      const currentPrice = Number(market.market_data?.current_price?.usd ?? 0);
      const price_change_percentage_24h = Number(
        market.market_data?.price_change_percentage_24h ?? 0
      );
      const price_change_24h = (price_change_percentage_24h * currentPrice) / 100;

      // Calculate 7d change from historical data
      let price_change_percentage_7d = null;
      if (historical_data.length >= 2) {
        const oldestPrice = historical_data[0]?.price;
        if (oldestPrice && oldestPrice > 0) {
          price_change_percentage_7d =
            ((currentPrice - oldestPrice) / oldestPrice) * 100;
        }
      }

      const result = {
        id: market.id || coinId,
        symbol: (market.symbol || symbol).toUpperCase(),
        name: market.name || symbol,
        current_price: currentPrice,
        market_cap: market.market_data?.market_cap?.usd ?? null,
        total_volume: market.market_data?.total_volume?.usd ?? null,
        price_change_24h,
        price_change_percentage_24h,
        price_change_percentage_7d,
        rank: market.coingecko_rank ?? null,
        supply: market.market_data?.circulating_supply ?? null,
        max_supply: market.market_data?.max_supply ?? null,
        historical_data,
        technical_indicators,
        analysis_summary: generateAnalysisSummary({
          name: market.name || symbol,
          current_price: currentPrice,
          price_change_24h,
          price_change_percentage_24h,
          price_change_percentage_7d: price_change_percentage_7d || 0,
          minPrice: Math.min(...prices) || currentPrice,
          maxPrice: Math.max(...prices) || currentPrice,
          avgPrice:
            prices.length > 0
              ? prices.reduce((sum, price) => sum + price, 0) / prices.length
              : currentPrice,
          volatility: technical_indicators.volatility,
          days,
        }),
      };

      return result;
    } catch (error) {
      console.error("❌ Error fetching market data:", error);

      // Return a fallback error response instead of throwing
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new Error(
        `Failed to fetch market data for ${context.symbol}: ${errorMessage}. Please try again or use a different cryptocurrency symbol like 'bitcoin', 'ethereum', or 'solana'.`
      );
    }
  },
});

// Helper function to calculate volatility (standard deviation of returns)
function calculateVolatility(prices: number[]): number {
  if (prices.length < 2) return 0;

  const returns = [];
  for (let i = 1; i < prices.length; i++) {
    returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  }

  const avgReturn = returns.reduce((sum, ret) => sum + ret, 0) / returns.length;
  const variance =
    returns.reduce((sum, ret) => sum + Math.pow(ret - avgReturn, 2), 0) /
    returns.length;

  return Math.sqrt(variance) * 100; // Convert to percentage
}

// Helper function to generate analysis summary
function generateAnalysisSummary(data: {
  name: string;
  current_price: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d: number;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  volatility: number;
  days: number;
}): string {
  const {
    name,
    current_price,
    price_change_percentage_24h,
    price_change_percentage_7d,
    minPrice,
    maxPrice,
    volatility,
    days,
  } = data;

  const pricePosition =
    ((current_price - minPrice) / (maxPrice - minPrice)) * 100;
  const trend24h = price_change_percentage_24h > 0 ? "up" : "down";
  const trend7d = price_change_percentage_7d > 0 ? "up" : "down";
  const volatilityLevel =
    volatility > 5 ? "high" : volatility > 2 ? "moderate" : "low";

  return `${name} is currently trading at $${current_price.toFixed(4)}, ${trend24h} ${Math.abs(price_change_percentage_24h).toFixed(2)}% in 24h and ${trend7d} ${Math.abs(price_change_percentage_7d).toFixed(2)}% over 7 days. Over the past ${days} days, it's trading at ${pricePosition.toFixed(1)}% of its range ($${minPrice.toFixed(4)} - $${maxPrice.toFixed(4)}). Volatility is ${volatilityLevel} at ${volatility.toFixed(2)}%.`;
}
