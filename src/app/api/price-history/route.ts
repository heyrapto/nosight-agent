import { NextRequest, NextResponse } from "next/server";

const COINGECKO_API = "https://api.coingecko.com/api/v3";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const asset = searchParams.get("asset") || "nosana";
    const days = searchParams.get("days") || "7";

    console.log(`📈 Fetching ${days}-day price history for:`, asset);

    const response = await fetch(
      `${COINGECKO_API}/coins/${asset}/market_chart?vs_currency=usd&days=${days}`,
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

    // Transform data for the chart
    const chartData = data.prices.map(([timestamp, price]: [number, number]) => {
      const date = new Date(timestamp);
      return {
        day: date.toLocaleDateString("en-US", { weekday: "short" }),
        value: price,
        timestamp,
      };
    });

    // Sample data points based on timeframe
    let sampledData = chartData;
    if (days === "30" && chartData.length > 30) {
      // Sample every ~3 hours for 30-day view
      sampledData = chartData.filter((_item: unknown, i: number) => i % 3 === 0);
    } else if (days === "7" && chartData.length > 24) {
      // Sample every ~2 hours for 7-day view
      sampledData = chartData.filter((_item: unknown, i: number) => i % 2 === 0);
    }

    return NextResponse.json({
      success: true,
      data: sampledData.slice(-50), // Limit to last 50 points for performance
      asset,
      days,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ Error in price-history API:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
