import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Legend } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

export default function DetectionTrendsChart() {
  const [period, setPeriod] = useState("7D");
  
  const { data: metrics, isLoading } = useQuery({
    queryKey: ["/api/metrics/period"],
    queryFn: async () => {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - 7);
      
      const response = await fetch(`/api/metrics/period?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`);
      return response.json();
    },
  });

  // Generate sample data for visualization
  const chartData = [
    { day: "Mon", piiDetected: 12, secretsFound: 2 },
    { day: "Tue", piiDetected: 19, secretsFound: 5 },
    { day: "Wed", piiDetected: 8, secretsFound: 1 },
    { day: "Thu", piiDetected: 23, secretsFound: 7 },
    { day: "Fri", piiDetected: 15, secretsFound: 3 },
    { day: "Sat", piiDetected: 6, secretsFound: 0 },
    { day: "Sun", piiDetected: 4, secretsFound: 1 },
  ];

  if (isLoading) {
    return (
      <div className="lg:col-span-2 bg-card rounded-lg border border-border p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <Skeleton className="h-6 w-32" />
          <div className="flex items-center space-x-2">
            <Skeleton className="h-8 w-12" />
            <Skeleton className="h-8 w-12" />
            <Skeleton className="h-8 w-12" />
          </div>
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="lg:col-span-2 bg-card rounded-lg border border-border p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-foreground">Detection Trends</h3>
        <div className="flex items-center space-x-2">
          {["7D", "30D", "90D"].map((p) => (
            <Button
              key={p}
              variant={period === p ? "default" : "ghost"}
              size="sm"
              onClick={() => setPeriod(p)}
              data-testid={`period-${p.toLowerCase()}`}
            >
              {p}
            </Button>
          ))}
        </div>
      </div>
      
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <XAxis dataKey="day" />
            <YAxis />
            <Bar dataKey="piiDetected" fill="hsl(var(--primary))" name="PII Detected" />
            <Bar dataKey="secretsFound" fill="hsl(var(--destructive))" name="Secrets Found" />
            <Legend />
          </BarChart>
        </ResponsiveContainer>
      </div>
      
      <div className="flex items-center justify-center mt-4 space-x-6">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-primary rounded"></div>
          <span className="text-sm text-muted-foreground">PII Detected</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-destructive rounded"></div>
          <span className="text-sm text-muted-foreground">Secrets Found</span>
        </div>
      </div>
    </div>
  );
}
