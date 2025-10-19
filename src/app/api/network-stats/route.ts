import { NextRequest } from "next/server";
import { Connection, clusterApiUrl } from "@solana/web3.js";

// GET /api/network-stats
export async function GET(_req: NextRequest) {
  try {
    const rpc = process.env.SOLANA_RPC_URL || clusterApiUrl("mainnet-beta");
    const connection = new Connection(rpc, { commitment: "confirmed" });

    const [nodes, samples] = await Promise.all([
      connection.getClusterNodes(),
      connection.getRecentPerformanceSamples(60), // last 60 seconds
    ]);

    const activeNodes = nodes.length;

    const avgTps = samples.length
      ? samples.reduce((sum, s) => sum + (s.numTransactions / s.samplePeriodSecs), 0) / samples.length
      : 0;
    const peakTps = samples.length
      ? Math.max(...samples.map((s) => s.numTransactions / s.samplePeriodSecs))
      : 1;

    const jobsPerDayNum = Math.round(avgTps * 86400);
    const jobsPerDay = jobsPerDayNum >= 1_000_000
      ? `${(jobsPerDayNum / 1_000_000).toFixed(1)}M`
      : jobsPerDayNum >= 1_000
        ? `${(jobsPerDayNum / 1_000).toFixed(1)}K`
        : `${jobsPerDayNum}`;

    const utilizationRate = Math.max(0, Math.min(100, Math.round((avgTps / peakTps) * 100)));

    return Response.json({ activeNodes, jobsPerDay, utilizationRate }, { status: 200 });
  } catch (err) {
    console.error("/api/network-stats error", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}
