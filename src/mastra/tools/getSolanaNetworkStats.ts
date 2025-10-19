import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { Connection, clusterApiUrl } from "@solana/web3.js";

const getSolanaNetworkStatsInputSchema = z.object({
  detailed: z
    .boolean()
    .default(false)
    .describe("Whether to include detailed network information"),
});

const getSolanaNetworkStatsOutputSchema = z.object({
  activeNodes: z.number(),
  tps: z.number(),
  epochInfo: z.object({
    epoch: z.number(),
    slotIndex: z.number(),
    slotsInEpoch: z.number(),
  }),
  supply: z.object({
    total: z.number(),
    circulating: z.number(),
  }),
  performance: z.object({
    avgTps: z.number(),
    samplePeriodSecs: z.number(),
  }),
  summary: z.string(),
});

export const getSolanaNetworkStats = createTool({
  id: "getSolanaNetworkStats",
  inputSchema: getSolanaNetworkStatsInputSchema,
  outputSchema: getSolanaNetworkStatsOutputSchema,
  description:
    "Fetches real-time Solana network statistics including active nodes, TPS, epoch info, and supply data",
  execute: async () => {

    console.log("🌐 Fetching Solana network stats...");

    try {
      const connection = new Connection(
        process.env.SOLANA_RPC_URL || clusterApiUrl("mainnet-beta"),
        "confirmed"
      );

      // Fetch network data in parallel
      const [epochInfo, supply, performance, voteAccounts] = await Promise.all([
        connection.getEpochInfo(),
        connection.getSupply(),
        connection.getRecentPerformanceSamples(1),
        connection.getVoteAccounts(),
      ]);

      const activeNodes =
        voteAccounts.current.length + voteAccounts.delinquent.length;
      const tps = performance[0]
        ? Math.round(
            performance[0].numTransactions / performance[0].samplePeriodSecs
          )
        : 0;

      const totalSupply = supply.value.total / 1e9; // Convert lamports to SOL
      const circulatingSupply = supply.value.circulating / 1e9;

      const result = {
        activeNodes,
        tps,
        epochInfo: {
          epoch: epochInfo.epoch,
          slotIndex: epochInfo.slotIndex,
          slotsInEpoch: epochInfo.slotsInEpoch,
        },
        supply: {
          total: Math.round(totalSupply),
          circulating: Math.round(circulatingSupply),
        },
        performance: {
          avgTps: tps,
          samplePeriodSecs: performance[0]?.samplePeriodSecs || 60,
        },
        summary: `Solana network is currently operating with ${activeNodes} active validators and processing approximately ${tps} transactions per second. The network is in epoch ${epochInfo.epoch} with ${circulatingSupply.toFixed(0)}M SOL in circulation out of ${totalSupply.toFixed(0)}M total supply.`,
      };

      console.log("✅ Solana network stats fetched:", {
        activeNodes,
        tps,
        epoch: epochInfo.epoch,
      });

      return result;
    } catch (error) {
      console.error("❌ Error fetching Solana network stats:", error);
      throw new Error(
        `Failed to fetch Solana network statistics: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  },
});
