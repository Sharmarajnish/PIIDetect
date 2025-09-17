import { Card, CardContent } from "@/components/ui/card";
import { Database, Brain, Shield, ArrowRight } from "lucide-react";

export default function DataPipeline() {
  const stages = [
    {
      title: "Ingest",
      description: ["Process documents, emails,", "code, and repositories"],
      icon: Database,
      bgColor: "bg-blue-100",
      iconColor: "text-blue-600",
    },
    {
      title: "Analyze",
      description: ["AI models detect PII,", "secrets, and sensitive data"],
      icon: Brain,
      bgColor: "bg-purple-100",
      iconColor: "text-purple-600",
    },
    {
      title: "Secure",
      description: ["Safe data ready", "for LLM processing"],
      icon: Shield,
      bgColor: "bg-green-100",
      iconColor: "text-green-600",
    },
  ];

  return (
    <Card className="shadow-sm mb-8">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground">AI-Powered Data Protection Pipeline</h3>
            <p className="text-sm text-muted-foreground">Transformer Models</p>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm text-green-600 font-medium">Processing Active</span>
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-8">
          <div className="flex items-center justify-between">
            {stages.map((stage, index) => {
              const Icon = stage.icon;
              return (
                <div key={stage.title} className="flex items-center">
                  <div className="flex flex-col items-center space-y-3">
                    <div className={`w-16 h-16 ${stage.bgColor} rounded-full flex items-center justify-center border-4 border-white shadow-lg`}>
                      <Icon className={`h-6 w-6 ${stage.iconColor}`} />
                    </div>
                    <div className="text-center">
                      <h4 className="text-sm font-semibold text-foreground">{stage.title}</h4>
                      {stage.description.map((line, i) => (
                        <p key={i} className="text-xs text-muted-foreground">{line}</p>
                      ))}
                    </div>
                  </div>
                  
                  {index < stages.length - 1 && (
                    <div className="flex-1 flex justify-center mx-8">
                      <ArrowRight className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">Advanced ML models detect PII & secrets instantly</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
