import { NextRequest } from "next/server";
import { formatCurrencyUSD } from "@/lib/utils";

// GET /api/market-stats?symbol=bitcoin
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const symbol = (searchParams.get("symbol") || "bitcoin").toLowerCase();

  try {
    const searchRes = await fetch(
      `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(symbol)}`,
      { next: { revalidate: 15 } }
    );
    if (!searchRes.ok) {
      return new Response("Failed to search asset", { status: 502 });
    }
    const searchJson = await searchRes.json();
    const coin = searchJson.coins?.[0];
    const coinId: string = coin?.id || symbol;

    const marketRes = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&community_data=false&developer_data=false&sparkline=false`,
      { next: { revalidate: 15 } }
    );
    if (!marketRes.ok) {
      return new Response("Failed to fetch market data", { status: 502 });
    }
    const market = await marketRes.json();

    const price = market.market_data?.current_price?.usd ?? null;
    const change24h = market.market_data?.price_change_percentage_24h ?? 0;
    const volume24h = market.market_data?.total_volume?.usd ?? null;
    const marketCap = market.market_data?.market_cap?.usd ?? null;

    const payload = {
      symbol: (market.symbol || symbol).toUpperCase(),
      name: market.name || symbol,
      price: Number(price || 0),
      change24h: Number(change24h || 0),
      volume24h: formatCurrencyUSD(Number(volume24h || 0)),
      marketCap: marketCap != null ? formatCurrencyUSD(Number(marketCap)) : undefined,
    };

    return Response.json(payload, { status: 200 });
  } catch (err) {
    console.error("/api/market-stats error", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}
