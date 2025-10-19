"use client";

import { useState, useEffect } from "react";

interface SentimentData {
  score: number;
  label: string;
  trend: "up" | "down" | "neutral";
  sources?: {
    community?: number;
    price24h?: number;
    price7d?: number;
  };
}

export function useSentiment(asset: string = "nosana") {
  const [sentiment, setSentiment] = useState<SentimentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSentiment = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/sentiment?asset=${asset}`);
        
        if (!response.ok) {
          throw new Error("Failed to fetch sentiment data");
        }

        const result = await response.json();
        
        if (result.success && result.data) {
          setSentiment(result.data);
          setError(null);
        } else {
          throw new Error(result.error || "Unknown error");
        }
      } catch (err) {
        console.error("Error fetching sentiment:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchSentiment();
    
    // Refresh every 2 minutes
    const interval = setInterval(fetchSentiment, 120000);
    
    return () => clearInterval(interval);
  }, [asset]);

  return { sentiment, loading, error };
}
