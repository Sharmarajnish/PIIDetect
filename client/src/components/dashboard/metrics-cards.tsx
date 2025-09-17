import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, Eye, Key, GitBranch, TrendingUp, TrendingDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function MetricsCards() {
  const { data: metrics, isLoading } = useQuery({
    queryKey: ["/api/metrics/today"],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-24 mb-4" />
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-4 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: "Files Scanned Today",
      subtitle: "Active",
      value: (metrics && typeof metrics === 'object' && 'filesScanned' in metrics) ? (metrics as any).filesScanned : 0,
      change: "+12%",
      changeType: "increase" as const,
      changeLabel: "from yesterday",
      icon: FileText,
      iconColor: "text-blue-600",
      iconBg: "bg-blue-100",
      testId: "metric-files-scanned",
    },
    {
      title: "PII Instances Found",
      subtitle: "across all scans",
      value: (metrics && typeof metrics === 'object' && 'piiInstancesFound' in metrics) ? (metrics as any).piiInstancesFound : 0,
      change: "-3%",
      changeType: "decrease" as const,
      changeLabel: "from last week",
      icon: Eye,
      iconColor: "text-orange-600",
      iconBg: "bg-orange-100",
      testId: "metric-pii-instances",
    },
    {
      title: "Secrets Detected",
      subtitle: "Critical",
      subtitleColor: "text-red-600",
      value: (metrics && typeof metrics === 'object' && 'secretsDetected' in metrics) ? (metrics as any).secretsDetected : 0,
      change: "+5 this week",
      changeType: "neutral" as const,
      changeLabel: "",
      icon: Key,
      iconColor: "text-red-600",
      iconBg: "bg-red-100",
      testId: "metric-secrets-detected",
    },
    {
      title: "Repositories Monitored",
      subtitle: "",
      value: (metrics && typeof metrics === 'object' && 'repositoriesMonitored' in metrics) ? (metrics as any).repositoriesMonitored : 0,
      change: "+8 new this month",
      changeType: "neutral" as const,
      changeLabel: "",
      icon: GitBranch,
      iconColor: "text-green-600",
      iconBg: "bg-green-100",
      testId: "metric-repositories",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card) => {
        const Icon = card.icon;
        const TrendIcon = card.changeType === "increase" ? TrendingUp : card.changeType === "decrease" ? TrendingDown : null;
        
        return (
          <Card key={card.testId} className="shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <div className={`w-10 h-10 ${card.iconBg} rounded-lg flex items-center justify-center`}>
                    <Icon className={`h-5 w-5 ${card.iconColor}`} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{card.title}</p>
                    {card.subtitle && (
                      <p className={`text-xs ${card.subtitleColor || "text-muted-foreground"} ${card.subtitleColor ? "font-medium" : ""}`}>
                        {card.subtitle}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-3xl font-bold text-foreground" data-testid={`${card.testId}-value`}>
                  {(card.value as number).toLocaleString()}
                </p>
                <div className="flex items-center space-x-1">
                  {TrendIcon && (
                    <TrendIcon className={`h-3 w-3 ${card.changeType === "increase" ? "text-green-500" : "text-red-500"}`} />
                  )}
                  <span className={`text-sm font-medium ${card.changeType === "increase" ? "text-green-500" : card.changeType === "decrease" ? "text-red-500" : "text-foreground"}`}>
                    {card.change}
                  </span>
                  {card.changeLabel && (
                    <span className="text-sm text-muted-foreground">{card.changeLabel}</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
