import { NextRequest } from "next/server";
import { mastra } from "@/mastra";
import { getDb } from "@/lib/mongodb";

// POST /api/analyze { query: string, symbol?: string, days?: number, interval?: 'daily'|'hourly' }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { query, symbol = "bitcoin", days = 7, interval = "daily" } = body || {};

    const agent = mastra.getAgent("nosightAgent");
    if (!agent) return new Response("Agent not found", { status: 500 });

    // Use the tool for structured market data
    const market = await agent.callTool("fetchMarketData", { symbol, days, interval });

    // Ask the agent to synthesize a short analysis using tool output
    const prompt = `You are Nosight. Given the following market data, produce a concise analysis with 3 bullet key findings and a 2-3 sentence insight. Query: ${query}. Market JSON: ${JSON.stringify(
      market
    )}`;

    const completion = await agent.generate({ prompt });

    const findings = (completion.text || "")
      .split(/\n|\r/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 5);

    const response = {
      market,
      analysis: {
        findings,
        insight: completion.text,
      },
    };

    try {
      // Persist analysis if MongoDB is configured
      const db = await getDb();
      await db.collection("analyses").insertOne({
        createdAt: new Date(),
        query,
        symbol,
        days,
        interval,
        market,
        analysis: response.analysis,
      });
    } catch (e) {
      // Non-fatal if Mongo is not configured
      console.warn("MongoDB persistence skipped:", (e as Error).message);
    }

    return Response.json(response, { status: 200 });
  } catch (err) {
    console.error("/api/analyze error", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}
