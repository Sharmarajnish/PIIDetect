import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { GitBranch, Plus, Trash2, Play, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Repositories() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [repoUrl, setRepoUrl] = useState("");
  const [repoName, setRepoName] = useState("");
  const [branch, setBranch] = useState("main");

  const { data: repositories, isLoading } = useQuery({
    queryKey: ["/api/repositories"],
  });

  const addRepoMutation = useMutation({
    mutationFn: async (data: { name: string; url: string; branch: string }) => {
      const response = await fetch("/api/repositories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error("Failed to add repository");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Repository added",
        description: "Repository has been added successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/repositories"] });
      setIsAddDialogOpen(false);
      setRepoUrl("");
      setRepoName("");
      setBranch("main");
    },
    onError: (error) => {
      toast({
        title: "Failed to add repository",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const scanRepoMutation = useMutation({
    mutationFn: async (repoData: { repositoryUrl: string; branch: string }) => {
      const response = await fetch("/api/scans/repository", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(repoData),
      });
      
      if (!response.ok) {
        throw new Error("Failed to start repository scan");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Scan started",
        description: "Repository scan has been initiated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/scans"] });
    },
    onError: (error) => {
      toast({
        title: "Scan failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteRepoMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/repositories/${id}`, {
        method: "DELETE",
      });
      
      if (!response.ok) {
        throw new Error("Failed to delete repository");
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Repository removed",
        description: "Repository has been removed successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/repositories"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to remove repository",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddRepository = () => {
    if (!repoName.trim() || !repoUrl.trim()) {
      toast({
        title: "Validation error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    addRepoMutation.mutate({
      name: repoName.trim(),
      url: repoUrl.trim(),
      branch: branch.trim() || "main",
    });
  };

  const handleScanRepository = (repo: any) => {
    scanRepoMutation.mutate({
      repositoryUrl: repo.url,
      branch: repo.branch,
    });
  };

  const handleDeleteRepository = (id: string) => {
    if (confirm("Are you sure you want to remove this repository?")) {
      deleteRepoMutation.mutate(id);
    }
  };

  return (
    <>
      <Header title="Repository Management" subtitle="Monitor and scan code repositories for PII and secrets" />
      
      <main className="flex-1 overflow-y-auto p-6 bg-background">
        <div className="max-w-6xl mx-auto space-y-6">
          
          {/* Actions */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Repositories</h2>
              <p className="text-muted-foreground">
                {Array.isArray(repositories) ? repositories.length : 0} repositories being monitored
              </p>
            </div>
            
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-repository">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Repository
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Repository</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Repository Name
                    </label>
                    <Input
                      placeholder="my-awesome-project"
                      value={repoName}
                      onChange={(e) => setRepoName(e.target.value)}
                      data-testid="input-repo-name"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Repository URL
                    </label>
                    <Input
                      placeholder="https://github.com/user/repo"
                      value={repoUrl}
                      onChange={(e) => setRepoUrl(e.target.value)}
                      data-testid="input-repo-url"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Branch
                    </label>
                    <Input
                      placeholder="main"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      data-testid="input-repo-branch"
                    />
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleAddRepository}
                      disabled={addRepoMutation.isPending}
                      data-testid="button-save-repository"
                    >
                      {addRepoMutation.isPending ? "Adding..." : "Add Repository"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Repositories Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Repository</TableHead>
                    <TableHead>Branch</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Scan</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {repositories && Array.isArray(repositories) && repositories.length > 0 ? (
                    repositories.map((repo: any) => (
                      <TableRow key={repo.id} data-testid={`repo-row-${repo.id}`}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                              <GitBranch className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                              <div className="font-medium text-foreground">{repo.name}</div>
                              <div className="text-sm text-muted-foreground">{repo.url}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{repo.branch}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={repo.isActive ? "default" : "secondary"}>
                            {repo.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span>
                              {repo.lastScannedAt 
                                ? formatDistanceToNow(new Date(repo.lastScannedAt), { addSuffix: true })
                                : "Never scanned"
                              }
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleScanRepository(repo)}
                              disabled={scanRepoMutation.isPending}
                              data-testid={`button-scan-${repo.id}`}
                            >
                              <Play className="h-4 w-4 mr-1" />
                              {scanRepoMutation.isPending ? "Scanning..." : "Scan"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteRepository(repo.id)}
                              disabled={deleteRepoMutation.isPending}
                              data-testid={`button-delete-${repo.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8">
                        <div className="space-y-2">
                          <p className="text-muted-foreground">No repositories added yet</p>
                          <Button 
                            variant="outline" 
                            onClick={() => setIsAddDialogOpen(true)}
                            data-testid="button-add-first-repo"
                          >
                            Add Your First Repository
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Info Cards */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Automated Scanning</h3>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p>• Continuous monitoring of repository changes</p>
                  <p>• Automatic scans on new commits</p>
                  <p>• Real-time alerts for critical findings</p>
                  <p>• Integration with CI/CD pipelines</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Security Features</h3>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p>• Deep code analysis across all file types</p>
                  <p>• Pattern matching for secrets and keys</p>
                  <p>• Custom rule configuration</p>
                  <p>• Compliance reporting and audit trails</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
