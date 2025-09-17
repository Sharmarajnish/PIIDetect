import Header from "@/components/layout/header";
import MetricsCards from "@/components/dashboard/metrics-cards";
import DetectionTrendsChart from "@/components/dashboard/detection-trends-chart";
import RecentAlerts from "@/components/dashboard/recent-alerts";
import QuickActions from "@/components/dashboard/quick-actions";
import DataPipeline from "@/components/dashboard/data-pipeline";
import RecentScansTable from "@/components/dashboard/recent-scans-table";
import { useLocation } from "wouter";

export default function Dashboard() {
  const [, navigate] = useLocation();

  const handleNewScan = () => {
    navigate("/file-scanner");
  };

  return (
    <>
      <Header 
        title="Dashboard" 
        onNewScan={handleNewScan}
        showLiveStatus={true}
      />
      <main className="flex-1 overflow-y-auto p-6 bg-background">
        <MetricsCards />
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <DetectionTrendsChart />
          <RecentAlerts />
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <QuickActions />
          <div className="bg-card rounded-lg border border-border p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-foreground">File Scanner</h3>
              <button 
                className="text-xs text-primary hover:text-primary/80 font-medium"
                onClick={() => navigate("/file-scanner")}
                data-testid="link-open-scanner"
              >
                Open Scanner
              </button>
            </div>
            
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer">
              <div className="flex flex-col items-center space-y-3">
                <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                  <i className="fas fa-cloud-upload-alt text-xl text-muted-foreground"></i>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Drop files here to scan</p>
                  <p className="text-xs text-muted-foreground">or click to browse</p>
                </div>
                <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                  <span>Supports: PDF, DOC, TXT, JSON, CSV</span>
                </div>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-border">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Max file size: 100MB</span>
                <span>AI-powered detection ready</span>
              </div>
            </div>
          </div>
        </div>
        
        <DataPipeline />
        <RecentScansTable />
      </main>
    </>
  );
}
