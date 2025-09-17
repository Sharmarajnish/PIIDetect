import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GitBranch, Users, FileText, Shield } from "lucide-react";
import { useLocation } from "wouter";

export default function QuickActions() {
  const [, navigate] = useLocation();

  const actions = [
    {
      title: "Scan Repository",
      icon: GitBranch,
      bgColor: "bg-primary hover:bg-primary/90",
      textColor: "text-primary-foreground",
      onClick: () => navigate("/repositories"),
      testId: "action-scan-repository",
    },
    {
      title: "Team Settings",
      icon: Users,
      bgColor: "bg-secondary hover:bg-secondary/80",
      textColor: "text-secondary-foreground",
      onClick: () => alert("Team settings coming soon!"),
      testId: "action-team-settings",
    },
    {
      title: "Compliance Report",
      icon: FileText,
      bgColor: "bg-green-100 hover:bg-green-200",
      textColor: "text-green-700",
      onClick: () => alert("Compliance report generation coming soon!"),
      testId: "action-compliance-report",
    },
    {
      title: "Security Rules",
      icon: Shield,
      bgColor: "bg-orange-100 hover:bg-orange-200",
      textColor: "text-orange-700",
      onClick: () => navigate("/pii-detection"),
      testId: "action-security-rules",
    },
  ];

  return (
    <Card className="shadow-sm">
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-6">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-4">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <Button
                key={action.testId}
                variant="ghost"
                className={`flex flex-col items-center p-4 h-auto ${action.bgColor} ${action.textColor} transition-colors`}
                onClick={action.onClick}
                data-testid={action.testId}
              >
                <Icon className="h-5 w-5 mb-2" />
                <span className="text-sm font-medium">{action.title}</span>
              </Button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
