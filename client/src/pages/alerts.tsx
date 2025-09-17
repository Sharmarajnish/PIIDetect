import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Eye, Key, Mail, Clock, CheckCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Alerts() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: alerts, isLoading } = useQuery({
    queryKey: ["/api/alerts"],
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (alertId: string) => {
      const response = await fetch(`/api/alerts/${alertId}/read`, {
        method: "PATCH",
      });
      
      if (!response.ok) {
        throw new Error("Failed to mark alert as read");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
      toast({
        title: "Alert marked as read",
        description: "The alert has been marked as read successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to mark alert as read",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical": return "destructive";
      case "high": return "destructive";
      case "medium": return "default";
      case "low": return "secondary";
      default: return "secondary";
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "secret": return Key;
      case "pii": return Eye;
      case "pattern": return Mail;
      default: return AlertTriangle;
    }
  };

  const getAlertBg = (severity: string, isRead: boolean) => {
    if (isRead) return "bg-muted/30";
    
    switch (severity) {
      case "critical": return "bg-red-50 border-red-200";
      case "high": return "bg-orange-50 border-orange-200";
      case "medium": return "bg-yellow-50 border-yellow-200";
      case "low": return "bg-blue-50 border-blue-200";
      default: return "bg-gray-50 border-gray-200";
    }
  };

  const unreadCount = (alerts && Array.isArray(alerts)) ? alerts.filter((alert: any) => !alert.isRead).length : 0;

  if (isLoading) {
    return (
      <>
        <Header title="Security Alerts" subtitle="Monitor and manage security alerts" />
        <main className="flex-1 overflow-y-auto p-6 bg-background">
          <div className="max-w-4xl mx-auto">
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <div className="w-10 h-10 bg-muted rounded-lg"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-muted rounded w-3/4"></div>
                        <div className="h-3 bg-muted rounded w-1/2"></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Header title="Security Alerts" subtitle={`${unreadCount} unread alerts requiring attention`} />
      
      <main className="flex-1 overflow-y-auto p-6 bg-background">
        <div className="max-w-4xl mx-auto space-y-6">
          
          {/* Alert Statistics */}
          <div className="grid md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">{unreadCount}</p>
                    <p className="text-sm text-muted-foreground">Unread Alerts</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Key className="h-5 w-5 text-red-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">
                      {(alerts && Array.isArray(alerts)) ? alerts.filter((a: any) => a.type === "secret").length : 0}
                    </p>
                    <p className="text-sm text-muted-foreground">Secret Alerts</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Eye className="h-5 w-5 text-orange-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">
                      {(alerts && Array.isArray(alerts)) ? alerts.filter((a: any) => a.type === "pii").length : 0}
                    </p>
                    <p className="text-sm text-muted-foreground">PII Alerts</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">
                      {(alerts && Array.isArray(alerts)) ? alerts.filter((a: any) => a.isRead).length : 0}
                    </p>
                    <p className="text-sm text-muted-foreground">Resolved</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Alerts List */}
          <div className="space-y-4">
            {alerts && Array.isArray(alerts) && alerts.length > 0 ? (
              alerts.map((alert: any) => {
                const Icon = getAlertIcon(alert.type);
                
                return (
                  <Card 
                    key={alert.id}
                    className={`transition-all ${getAlertBg(alert.severity, alert.isRead)} ${!alert.isRead ? 'border-l-4' : ''}`}
                    data-testid={`alert-${alert.id}`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4">
                          <div className="w-10 h-10 bg-background rounded-lg flex items-center justify-center shadow-sm">
                            <Icon className="h-5 w-5 text-muted-foreground" />
                          </div>
                          
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center space-x-3">
                              <h3 className={`font-semibold ${alert.isRead ? 'text-muted-foreground' : 'text-foreground'}`}>
                                {alert.title}
                              </h3>
                              <Badge variant={getSeverityColor(alert.severity)}>
                                {alert.severity.toUpperCase()}
                              </Badge>
                              {!alert.isRead && (
                                <div className="w-2 h-2 bg-primary rounded-full"></div>
                              )}
                            </div>
                            
                            <p className="text-sm text-muted-foreground">
                              {alert.description}
                            </p>
                            
                            <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                              <div className="flex items-center space-x-1">
                                <Clock className="h-3 w-3" />
                                <span>
                                  {formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}
                                </span>
                              </div>
                              
                              <div className="flex items-center space-x-1">
                                <span>Type:</span>
                                <code className="bg-muted px-1 rounded text-xs">
                                  {alert.detectionType}
                                </code>
                              </div>
                              
                              {alert.location?.fileName && (
                                <div className="flex items-center space-x-1">
                                  <span>File:</span>
                                  <code className="bg-muted px-1 rounded text-xs">
                                    {alert.location.fileName}
                                  </code>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          {!alert.isRead && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => markAsReadMutation.mutate(alert.id)}
                              disabled={markAsReadMutation.isPending}
                              data-testid={`button-mark-read-${alert.id}`}
                            >
                              Mark as Read
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" data-testid={`button-view-details-${alert.id}`}>
                            View Details
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <div className="space-y-3">
                    <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
                    <h3 className="text-lg font-semibold text-foreground">No Alerts</h3>
                    <p className="text-muted-foreground">
                      All clear! No security alerts at this time.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
