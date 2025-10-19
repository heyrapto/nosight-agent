"use client";

import { useState, useEffect } from "react";
import { NetworkStats } from "@/types/dashboard";

export function useNetworkStats() {
  const [stats, setStats] = useState<NetworkStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNetworkStats = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/network-stats");
        
        if (!response.ok) {
          throw new Error("Failed to fetch network stats");
        }

        const result = await response.json();
        
        if (result.success && result.data) {
          setStats(result.data);
          setError(null);
        } else {
          throw new Error(result.error || "Unknown error");
        }
      } catch (err) {
        console.error("Error fetching network stats:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchNetworkStats();
    
    // Refresh every 60 seconds
    const interval = setInterval(fetchNetworkStats, 60000);
    
    return () => clearInterval(interval);
  }, []);

  return { stats, loading, error };
}
