import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { FileCode, GitBranch, FileText, Search, Filter, Download, Calendar } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { useState } from "react";

export default function ScanHistory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterRisk, setFilterRisk] = useState("all");

  const { data: scans, isLoading } = useQuery({
    queryKey: ["/api/scans"],
  });

  if (isLoading) {
    return (
      <>
        <Header title="Scan History" subtitle="View detailed scan results and analytics" />
        <main className="flex-1 overflow-y-auto p-6 bg-background">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <Skeleton className="h-8 w-48" />
              <div className="flex items-center space-x-2">
                <Skeleton className="h-10 w-32" />
                <Skeleton className="h-10 w-24" />
              </div>
            </div>
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center space-x-4 p-4 border rounded">
                      <Skeleton className="h-10 w-10" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-48" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                      <Skeleton className="h-6 w-16" />
                      <Skeleton className="h-6 w-20" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </>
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'scanning': return 'secondary';
      case 'failed': return 'destructive';
      case 'pending': return 'outline';
      default: return 'outline';
    }
  };

  // Filter scans based on search and filters
  const filteredScans = (scans && Array.isArray(scans)) ? scans.filter((scan: any) => {
    const matchesSearch = !searchQuery || 
      scan.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (scan.filePath && scan.filePath.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesType = filterType === "all" || scan.scanType === filterType;
    const matchesRisk = filterRisk === "all" || scan.riskLevel === filterRisk;
    
    return matchesSearch && matchesType && matchesRisk;
  }) : [];

  const totalScans = (scans && Array.isArray(scans)) ? scans.length : 0;
  const completedScans = (scans && Array.isArray(scans)) ? scans.filter((s: any) => s.status === 'completed').length : 0;
  const totalPII = (scans && Array.isArray(scans)) ? scans.reduce((sum: number, scan: any) => sum + (scan.piiCount || 0), 0) : 0;
  const totalSecrets = (scans && Array.isArray(scans)) ? scans.reduce((sum: number, scan: any) => sum + (scan.secretsCount || 0), 0) : 0;

  return (
    <>
      <Header title="Scan History" subtitle="View detailed scan results and analytics" />
      
      <main className="flex-1 overflow-y-auto p-6 bg-background">
        <div className="max-w-6xl mx-auto space-y-6">
          
          {/* Summary Stats */}
          <div className="grid md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">{totalScans}</p>
                    <p className="text-sm text-muted-foreground">Total Scans</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Calendar className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">{completedScans}</p>
                    <p className="text-sm text-muted-foreground">Completed</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Search className="h-5 w-5 text-orange-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">{totalPII}</p>
                    <p className="text-sm text-muted-foreground">PII Found</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Filter className="h-5 w-5 text-red-600" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">{totalSecrets}</p>
                    <p className="text-sm text-muted-foreground">Secrets Found</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters and Search */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-foreground">Scan History</h3>
                <Button variant="outline" size="sm" data-testid="button-export-history">
                  <Download className="h-4 w-4 mr-2" />
                  Export History
                </Button>
              </div>
              
              <div className="flex items-center space-x-4 mb-6">
                <div className="relative flex-1 max-w-md">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by filename or path..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    data-testid="input-search-scans"
                  />
                </div>
                
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-32" data-testid="select-filter-type">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="file">Files</SelectItem>
                    <SelectItem value="repository">Repositories</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={filterRisk} onValueChange={setFilterRisk}>
                  <SelectTrigger className="w-32" data-testid="select-filter-risk">
                    <SelectValue placeholder="Risk" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Risk</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="text-sm text-muted-foreground mb-4">
                Showing {filteredScans.length} of {totalScans} scans
              </div>
            </CardContent>
          </Card>

          {/* Scan Results Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>File/Repository</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>PII Found</TableHead>
                    <TableHead>Secrets</TableHead>
                    <TableHead>Risk Level</TableHead>
                    <TableHead>Scan Duration</TableHead>
                    <TableHead>Scanned</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredScans.length > 0 ? (
                    filteredScans.map((scan: any) => {
                      const Icon = getFileIcon(scan.fileType);
                      return (
                        <TableRow key={scan.id} data-testid={`scan-history-row-${scan.id}`}>
                          <TableCell>
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                <Icon className="h-5 w-5 text-blue-600" />
                              </div>
                              <div>
                                <div className="font-medium text-foreground">{scan.fileName}</div>
                                <div className="text-sm text-muted-foreground truncate max-w-48">
                                  {scan.filePath || '~/'}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {scan.scanType === 'repository' ? 'Repository' : 'File'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getStatusColor(scan.status)}>
                              {scan.status.charAt(0).toUpperCase() + scan.status.slice(1)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-medium text-foreground">
                                {scan.piiCount || 0}
                              </span>
                              {scan.piiCount > 0 && (
                                <div className="text-xs text-muted-foreground">
                                  instances
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <span className={`text-sm font-medium ${scan.secretsCount > 0 ? 'text-red-600' : 'text-foreground'}`}>
                                {scan.secretsCount || 0}
                              </span>
                              {scan.secretsCount > 0 && (
                                <div className="text-xs text-red-600">
                                  critical
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getRiskLevelColor(scan.riskLevel)}>
                              {scan.riskLevel.charAt(0).toUpperCase() + scan.riskLevel.slice(1)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {scan.scanDuration ? `${(scan.scanDuration / 1000).toFixed(1)}s` : '-'}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            <div className="space-y-1">
                              <div>
                                {formatDistanceToNow(new Date(scan.createdAt), { addSuffix: true })}
                              </div>
                              <div className="text-xs">
                                {format(new Date(scan.createdAt), 'MMM d, yyyy HH:mm')}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                data-testid={`button-view-details-${scan.id}`}
                              >
                                View Details
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-destructive hover:text-destructive"
                                data-testid={`button-delete-scan-${scan.id}`}
                              >
                                Delete
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-12">
                        <div className="space-y-3">
                          <Search className="h-12 w-12 text-muted-foreground mx-auto" />
                          <div>
                            <h3 className="font-medium text-foreground">No scans found</h3>
                            <p className="text-sm text-muted-foreground">
                              {searchQuery || filterType !== "all" || filterRisk !== "all"
                                ? "Try adjusting your search or filters"
                                : "Start by uploading a file or scanning a repository"
                              }
                            </p>
                          </div>
                          {searchQuery && (
                            <Button 
                              variant="outline" 
                              onClick={() => {
                                setSearchQuery("");
                                setFilterType("all");
                                setFilterRisk("all");
                              }}
                              data-testid="button-clear-filters"
                            >
                              Clear Filters
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              
              {filteredScans.length > 10 && (
                <div className="px-6 py-4 border-t border-border">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Showing 10 of {filteredScans.length} results
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm" disabled data-testid="button-previous-scans">
                        Previous
                      </Button>
                      <Button variant="outline" size="sm" data-testid="button-next-scans">
                        Next
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
