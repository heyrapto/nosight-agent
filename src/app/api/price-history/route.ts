import { NextRequest } from "next/server";

// GET /api/price-history?symbol=bitcoin&days=7
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const symbol = (searchParams.get("symbol") || "bitcoin").toLowerCase();
  const days = parseInt(searchParams.get("days") || "7", 10);

  try {
    const searchRes = await fetch(
      `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(symbol)}`,
      { next: { revalidate: 60 } }
    );
    if (!searchRes.ok) return new Response("Search failed", { status: 502 });
    const searchJson = await searchRes.json();
    const coinId: string = searchJson.coins?.[0]?.id || symbol;

    const interval = days <= 1 ? "hourly" : "daily";

    const historyRes = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}&interval=${interval}`,
      { next: { revalidate: 60 } }
    );
    if (!historyRes.ok) return new Response("History fetch failed", { status: 502 });
    const history = await historyRes.json();

    const points = (history.prices as Array<[number, number]>).map(([ts, price]) => {
      const d = new Date(ts);
      const day = days <= 1 ? d.toLocaleTimeString() : d.toLocaleDateString();
      return { day, value: Number(price) };
    });

    return Response.json(points, { status: 200 });
  } catch (err) {
    console.error("/api/price-history error", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}
