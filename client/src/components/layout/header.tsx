import { Button } from "@/components/ui/button";
import { Bell, Settings, Plus } from "lucide-react";

interface HeaderProps {
  title: string;
  subtitle?: string;
  onNewScan?: () => void;
  showLiveStatus?: boolean;
}

export default function Header({ title, subtitle, onNewScan, showLiveStatus }: HeaderProps) {
  return (
    <header className="bg-card border-b border-border px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          {showLiveStatus && (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <span>Real-time</span>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span>Live</span>
            </div>
          )}
          {subtitle && (
            <div className="text-sm text-muted-foreground">{subtitle}</div>
          )}
        </div>
        <div className="flex items-center space-x-3">
          {onNewScan && (
            <Button onClick={onNewScan} data-testid="button-new-scan">
              <Plus className="h-4 w-4 mr-2" />
              New Scan
            </Button>
          )}
          <Button variant="ghost" size="icon" data-testid="button-notifications">
            <Bell className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" data-testid="button-settings">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
