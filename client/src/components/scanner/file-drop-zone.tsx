import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CloudUpload, File, AlertCircle, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileDropZoneProps {
  onFileUpload: (file: File) => Promise<void>;
  maxSize?: number;
  acceptedTypes?: string[];
}

export default function FileDropZone({ 
  onFileUpload, 
  maxSize = 100 * 1024 * 1024, // 100MB
  acceptedTypes = ['.pdf', '.doc', '.docx', '.txt', '.json', '.csv', '.js', '.ts', '.py']
}: FileDropZoneProps) {
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    try {
      setUploadStatus('uploading');
      setUploadProgress(0);
      setErrorMessage('');

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev === null || prev >= 90) return prev;
          return prev + 10;
        });
      }, 200);

      await onFileUpload(file);
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      setUploadStatus('success');
      
      // Reset after success
      setTimeout(() => {
        setUploadStatus('idle');
        setUploadProgress(null);
      }, 2000);
      
    } catch (error) {
      setUploadStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Upload failed');
      setUploadProgress(null);
    }
  }, [onFileUpload]);

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    accept: {
      'text/*': ['.txt', '.csv'],
      'application/json': ['.json'],
      'application/javascript': ['.js'],
      'text/javascript': ['.js'],
      'application/typescript': ['.ts'],
      'text/x-python': ['.py'],
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxSize,
    multiple: false,
  });

  const getStatusIcon = () => {
    switch (uploadStatus) {
      case 'uploading':
        return <CloudUpload className="h-8 w-8 text-primary animate-pulse" />;
      case 'success':
        return <CheckCircle className="h-8 w-8 text-green-600" />;
      case 'error':
        return <AlertCircle className="h-8 w-8 text-red-600" />;
      default:
        return <CloudUpload className="h-8 w-8 text-muted-foreground" />;
    }
  };

  const getStatusText = () => {
    switch (uploadStatus) {
      case 'uploading':
        return 'Uploading and scanning...';
      case 'success':
        return 'File uploaded and scan started!';
      case 'error':
        return errorMessage || 'Upload failed';
      default:
        return isDragActive ? 'Drop the file here' : 'Drop files here to scan or click to browse';
    }
  };

  return (
    <Card className="w-full">
      <CardContent className="p-0">
        <div
          {...getRootProps()}
          className={cn(
            "border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors",
            isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
            uploadStatus === 'error' && "border-red-300 bg-red-50"
          )}
          data-testid="file-drop-zone"
        >
          <input {...getInputProps()} />
          
          <div className="flex flex-col items-center space-y-4">
            {getStatusIcon()}
            
            <div className="space-y-2">
              <p className="text-lg font-medium text-foreground">
                {getStatusText()}
              </p>
              
              {uploadStatus === 'idle' && (
                <>
                  <p className="text-sm text-muted-foreground">
                    Supports: {acceptedTypes.join(', ')}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Maximum file size: {(maxSize / 1024 / 1024).toFixed(0)}MB
                  </p>
                </>
              )}
            </div>

            {uploadProgress !== null && (
              <div className="w-full max-w-xs">
                <Progress value={uploadProgress} className="w-full" />
                <p className="text-xs text-muted-foreground mt-1">{uploadProgress}% complete</p>
              </div>
            )}
            
            {fileRejections.length > 0 && (
              <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                {fileRejections[0].errors[0].message}
              </div>
            )}

            {uploadStatus === 'idle' && (
              <Button variant="outline" size="sm" data-testid="button-browse-files">
                Browse Files
              </Button>
            )}
          </div>
        </div>
        
        <div className="px-6 py-4 bg-muted/20 border-t">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <span className="text-muted-foreground">AI-powered detection</span>
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">Real-time scanning</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-green-600 font-medium">Ready</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
