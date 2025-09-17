import { Link, useLocation } from "wouter";
import { Shield, BarChart3, Upload, GitBranch, Search, AlertTriangle, History, User } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: BarChart3, testId: "nav-dashboard" },
  { name: "File Scanner", href: "/file-scanner", icon: Upload, testId: "nav-file-scanner" },
  { name: "Repositories", href: "/repositories", icon: GitBranch, testId: "nav-repositories" },
  { name: "PII Detection", href: "/pii-detection", icon: Search, testId: "nav-pii-detection" },
  { name: "Alerts", href: "/alerts", icon: AlertTriangle, testId: "nav-alerts" },
  { name: "Scan History", href: "/scan-history", icon: History, testId: "nav-scan-history" },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="w-64 bg-card border-r border-border shadow-sm">
      <div className="flex flex-col h-full">
        {/* Logo and Brand */}
        <div className="flex items-center px-6 py-4 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-semibold text-foreground">PII Guardian</span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            
            return (
              <Link key={item.name} href={item.href}>
                <a
                  data-testid={item.testId}
                  className={cn(
                    "flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <Icon className="h-4 w-4 mr-3" />
                  {item.name}
                </a>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Section */}
        <div className="px-4 py-4 border-t border-border">
          <div className="flex items-center space-x-3 px-3 py-2">
            <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
              <User className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">Security Admin</p>
              <p className="text-xs text-muted-foreground truncate">admin@company.com</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
