import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Dashboard from "@/pages/dashboard";
import FileScanner from "@/pages/file-scanner";
import Repositories from "@/pages/repositories";
import PIIDetection from "@/pages/pii-detection";
import Alerts from "@/pages/alerts";
import ScanHistory from "@/pages/scan-history";
import Sidebar from "@/components/layout/sidebar";

function Router() {
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/file-scanner" component={FileScanner} />
          <Route path="/repositories" component={Repositories} />
          <Route path="/pii-detection" component={PIIDetection} />
          <Route path="/alerts" component={Alerts} />
          <Route path="/scan-history" component={ScanHistory} />
        </Switch>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
