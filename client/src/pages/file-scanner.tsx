import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import FileDropZone from "@/components/scanner/file-drop-zone";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { FileText, AlertTriangle, Eye } from "lucide-react";

export default function FileScanner() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [recentScans, setRecentScans] = useState<any[]>([]);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/scans/file', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Upload failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "File uploaded successfully",
        description: "Your file is being scanned for PII and secrets.",
      });
      
      setRecentScans(prev => [data, ...prev].slice(0, 5));
      queryClient.invalidateQueries({ queryKey: ['/api/scans'] });
      queryClient.invalidateQueries({ queryKey: ['/api/metrics/today'] });
    },
    onError: (error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = async (file: File) => {
    await uploadMutation.mutateAsync(file);
  };

  return (
    <>
      <Header title="File Scanner" subtitle="Upload and scan files for PII and secrets detection" />
      
      <main className="flex-1 overflow-y-auto p-6 bg-background">
        <div className="max-w-4xl mx-auto space-y-8">
          
          {/* Upload Section */}
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-2">Upload File for Scanning</h2>
              <p className="text-muted-foreground">
                Our AI-powered scanner will detect PII, secrets, and sensitive data in your files.
              </p>
            </div>
            
            <FileDropZone onFileUpload={handleFileUpload} />
          </div>

          {/* Recent Scans */}
          {recentScans.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">Recent Scans</h3>
              <div className="grid gap-4">
                {recentScans.map((scan) => (
                  <Card key={scan.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                            <FileText className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <div className="font-medium text-foreground">{scan.fileName}</div>
                            <div className="text-sm text-muted-foreground">
                              {formatDistanceToNow(new Date(scan.createdAt), { addSuffix: true })}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-2">
                            <Eye className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{scan.piiCount || 0} PII</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{scan.secretsCount || 0} Secrets</span>
                          </div>
                          <Badge variant={scan.status === 'completed' ? 'default' : 'secondary'}>
                            {scan.status}
                          </Badge>
                          <Button variant="ghost" size="sm" data-testid={`button-view-scan-${scan.id}`}>
                            View Details
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Scanner Info */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Detection Capabilities</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-foreground mb-2">PII Detection</h4>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    <li>• Email addresses</li>
                    <li>• Social Security Numbers</li>
                    <li>• Credit card numbers</li>
                    <li>• Phone numbers</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-foreground mb-2">Secrets Detection</h4>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    <li>• API keys and tokens</li>
                    <li>• AWS access keys</li>
                    <li>• GitHub tokens</li>
                    <li>• JWT tokens</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
