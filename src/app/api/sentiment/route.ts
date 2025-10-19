import { NextRequest } from "next/server";

// GET /api/sentiment?symbol=bitcoin
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const symbol = (searchParams.get("symbol") || "bitcoin").toLowerCase();

  try {
    const searchRes = await fetch(
      `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(symbol)}`,
      { next: { revalidate: 120 } }
    );
    if (!searchRes.ok) return new Response("Search failed", { status: 502 });
    const searchJson = await searchRes.json();
    const coinId: string = searchJson.coins?.[0]?.id || symbol;

    const res = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&community_data=true&developer_data=false&sparkline=false`,
      { next: { revalidate: 120 } }
    );
    if (!res.ok) return new Response("Fetch failed", { status: 502 });
    const data = await res.json();

    const up = data.sentiment_votes_up_percentage ?? 0;
    const down = data.sentiment_votes_down_percentage ?? 0;
    const score = (() => {
      const denom = up + down;
      if (!denom) return 0.5;
      return up / denom;
    })();

    const trend = (data.market_data?.price_change_percentage_24h ?? 0) > 0 ? "up" : (data.market_data?.price_change_percentage_24h ?? 0) < 0 ? "down" : "neutral";
    const label = score > 0.6 ? "Positive" : score < 0.4 ? "Negative" : "Neutral";

    return Response.json({ score, label, trend, icon: "plus" }, { status: 200 });
  } catch (err) {
    console.error("/api/sentiment error", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}
