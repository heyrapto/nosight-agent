"use client";

import { useState, useEffect } from "react";
import { MarketData } from "@/types/dashboard";

export function useMarketData(assets: string[] = ["nosana", "bitcoin", "solana"]) {
  const [data, setData] = useState<MarketData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const assetsKey = assets.join(",");
    
    const fetchMarketData = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/market-data?assets=${assetsKey}`);
        
        if (!response.ok) {
          throw new Error("Failed to fetch market data");
        }

        const result = await response.json();
        
        if (result.success && result.data) {
          setData(result.data);
          setError(null);
        } else {
          throw new Error(result.error || "Unknown error");
        }
      } catch (err) {
        console.error("Error fetching market data:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchMarketData();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchMarketData, 30000);
    
    return () => clearInterval(interval);
  }, [assets]);

  return { data, loading, error };
}
