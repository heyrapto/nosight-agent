"use client";

import { useState, useEffect } from "react";
import { ChartDataPoint } from "@/types/dashboard";

export function usePriceHistory(
  asset: string = "nosana",
  days: "1" | "7" | "30" = "7"
) {
  const [data, setData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPriceHistory = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `/api/price-history?asset=${asset}&days=${days}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch price history");
        }

        const result = await response.json();

        if (result.success && result.data) {
          setData(result.data);
          setError(null);
        } else {
          throw new Error(result.error || "Unknown error");
        }
      } catch (err) {
        console.error("Error fetching price history:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchPriceHistory();
  }, [asset, days]);

  return { data, loading, error };
}
