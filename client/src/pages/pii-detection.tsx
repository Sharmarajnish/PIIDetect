import Header from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye, CreditCard, Phone, Mail, Key, Shield } from "lucide-react";

export default function PIIDetection() {
  const detectionTypes = [
    {
      name: "Email Addresses",
      icon: Mail,
      pattern: "\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b",
      confidence: "90%",
      examples: ["user@example.com", "admin@company.org"],
      category: "Contact Information",
      risk: "Medium",
    },
    {
      name: "Social Security Numbers",
      icon: Shield,
      pattern: "\\b\\d{3}-?\\d{2}-?\\d{4}\\b",
      confidence: "95%",
      examples: ["123-45-6789", "987654321"],
      category: "Government ID",
      risk: "High",
    },
    {
      name: "Credit Card Numbers",
      icon: CreditCard,
      pattern: "\\b(?:\\d{4}[-\\s]?){3}\\d{4}\\b",
      confidence: "85%",
      examples: ["4532 1234 5678 9012", "5555-4444-3333-2222"],
      category: "Financial",
      risk: "High",
    },
    {
      name: "Phone Numbers",
      icon: Phone,
      pattern: "\\b(?:\\+?1[-\\.\\s]?)?\\(?[0-9]{3}\\)?[-\\.\\s]?[0-9]{3}[-\\.\\s]?[0-9]{4}\\b",
      confidence: "80%",
      examples: ["+1 (555) 123-4567", "555.123.4567"],
      category: "Contact Information",
      risk: "Medium",
    },
    {
      name: "API Keys",
      icon: Key,
      pattern: "(?:api[_-]?key|access[_-]?token)[\"\\s]*[:=][\"\\s]*([a-zA-Z0-9_-]{20,})",
      confidence: "95%",
      examples: ["api_key=abc123xyz789", "access_token: sk-1234567890"],
      category: "Secrets",
      risk: "Critical",
    },
  ];

  const getRiskColor = (risk: string) => {
    switch (risk.toLowerCase()) {
      case "critical": return "destructive";
      case "high": return "destructive";
      case "medium": return "default";
      case "low": return "secondary";
      default: return "secondary";
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "Secrets": return "bg-red-100 text-red-800";
      case "Financial": return "bg-orange-100 text-orange-800";
      case "Government ID": return "bg-purple-100 text-purple-800";
      case "Contact Information": return "bg-blue-100 text-blue-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <>
      <Header title="PII Detection Rules" subtitle="Configure and manage pattern-based detection rules" />
      
      <main className="flex-1 overflow-y-auto p-6 bg-background">
        <div className="max-w-6xl mx-auto space-y-6">
          
          {/* Overview Cards */}
          <div className="grid md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Eye className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">5</p>
                    <p className="text-sm text-muted-foreground">Active Rules</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Shield className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">87%</p>
                    <p className="text-sm text-muted-foreground">Avg Confidence</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Key className="h-5 w-5 text-red-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">2</p>
                    <p className="text-sm text-muted-foreground">Critical Rules</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <CreditCard className="h-5 w-5 text-orange-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">1,247</p>
                    <p className="text-sm text-muted-foreground">Detections Today</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detection Rules Table */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-foreground">Detection Rules</h3>
                <div className="text-sm text-muted-foreground">
                  AI-powered pattern matching with confidence scoring
                </div>
              </div>
              
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rule Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Risk Level</TableHead>
                    <TableHead>Examples</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detectionTypes.map((rule, index) => {
                    const Icon = rule.icon;
                    return (
                      <TableRow key={index} data-testid={`rule-row-${index}`}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                              <Icon className="h-5 w-5 text-muted-foreground" />
                            </div>
                            <div>
                              <div className="font-medium text-foreground">{rule.name}</div>
                              <div className="text-xs text-muted-foreground font-mono">
                                {rule.pattern}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getCategoryColor(rule.category)}>
                            {rule.category}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <div className="w-12 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-green-500 h-2 rounded-full" 
                                style={{ width: rule.confidence }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium">{rule.confidence}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getRiskColor(rule.risk)}>
                            {rule.risk}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {rule.examples.map((example, i) => (
                              <code key={i} className="block text-xs bg-muted px-2 py-1 rounded">
                                {example}
                              </code>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Additional Information */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Pattern Matching Engine</h3>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p>• Advanced regex patterns with context validation</p>
                  <p>• Machine learning confidence scoring</p>
                  <p>• False positive reduction algorithms</p>
                  <p>• Custom rule creation and management</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Compliance Standards</h3>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p>• GDPR compliant PII detection</p>
                  <p>• HIPAA healthcare data patterns</p>
                  <p>• PCI DSS payment card industry rules</p>
                  <p>• SOX financial data requirements</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
