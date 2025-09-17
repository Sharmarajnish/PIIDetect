import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { FileCode, GitBranch, FileText } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function RecentScansTable() {
  const { data: scans, isLoading } = useQuery({
    queryKey: ["/api/scans"],
  });

  if (isLoading) {
    return (
      <Card className="shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <Skeleton className="h-6 w-32" />
            <div className="flex items-center space-x-2">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-16" />
            </div>
          </div>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center space-x-4 p-4 border rounded">
                <Skeleton className="h-8 w-8" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-32 mb-2" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-4 w-12" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const getFileIcon = (fileType: string) => {
    if (fileType === 'repository') return GitBranch;
    if (fileType.includes('json') || fileType.includes('javascript')) return FileCode;
    return FileText;
  };

  const getRiskLevelColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'secondary';
    }
  };

  return (
    <Card className="shadow-sm">
      <CardContent className="p-0">
        <div className="px-6 py-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">Recent Scan Results</h3>
            <div className="flex items-center space-x-2">
              <Button size="sm" data-testid="button-export-report">
                Export Report
              </Button>
              <Button variant="outline" size="sm" data-testid="button-filter-scans">
                Filter
              </Button>
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File/Repository</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>PII Found</TableHead>
                <TableHead>Secrets</TableHead>
                <TableHead>Risk Level</TableHead>
                <TableHead>Scanned</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scans && Array.isArray(scans) && scans.length > 0 ? (
                scans.slice(0, 5).map((scan: any) => {
                  const Icon = getFileIcon(scan.fileType);
                  return (
                    <TableRow key={scan.id} data-testid={`scan-row-${scan.id}`}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <Icon className="h-4 w-4 text-blue-500" />
                          <div>
                            <div className="text-sm font-medium text-foreground">{scan.fileName}</div>
                            <div className="text-sm text-muted-foreground">{scan.filePath || '~/'}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {scan.scanType === 'repository' ? 'Repository' : scan.fileType.split('/').pop() || 'File'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm font-medium text-foreground">{scan.piiCount || 0}</span>
                      </TableCell>
                      <TableCell>
                        <span className={`text-sm font-medium ${scan.secretsCount > 0 ? 'text-red-600' : 'text-foreground'}`}>
                          {scan.secretsCount || 0}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getRiskLevelColor(scan.riskLevel)}>
                          {scan.riskLevel.charAt(0).toUpperCase() + scan.riskLevel.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(scan.createdAt), { addSuffix: true })}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button variant="ghost" size="sm" data-testid={`button-view-${scan.id}`}>
                            View
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" data-testid={`button-delete-${scan.id}`}>
                            Remove
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No scans found. Start by uploading a file or scanning a repository.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        
        {scans && Array.isArray(scans) && scans.length > 5 && (
          <div className="px-6 py-4 border-t border-border">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Showing 5 of {Array.isArray(scans) ? scans.length : 0} scan results
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm" disabled data-testid="button-previous-page">
                  Previous
                </Button>
                <Button variant="outline" size="sm" data-testid="button-next-page">
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
