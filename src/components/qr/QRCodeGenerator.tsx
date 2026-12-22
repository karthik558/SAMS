import { requirePermission } from "@/services/permissions";
import { useState } from "react";
import { generateQrPng, downloadDataUrl, printImagesOnA4Grid } from "@/lib/qr";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QrCode, Download, Printer, Copy } from "lucide-react";
import { toast } from "sonner";

interface QRCodeGeneratorProps {
  assetId?: string;
  assetName?: string;
  propertyName?: string;
  onGenerated?: (qrCodeUrl: string) => void;
}

export function QRCodeGenerator({ 
  assetId = "ASSET-001", 
  assetName = "Sample Asset",
  propertyName = "Main Office",
  onGenerated 
}: QRCodeGeneratorProps) {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);


  const generateQRCode = async () => {
    setIsGenerating(true);
    try {
      const composed = await generateQrPng({ assetId });
      setQrCodeUrl(composed);
      onGenerated?.(composed);
      toast.success("QR code generated successfully!");
    } catch (error) {
      console.error("Error generating QR code:", error);
      toast.error("Failed to generate QR code");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadQRCode = async () => {
    if (!qrCodeUrl) return;
    try {
      await downloadDataUrl(qrCodeUrl, `qr-code-${assetId}.png`);
      toast.success("QR code downloaded!");
    } catch { toast.error("QR export permission required"); }
  };

  const printQRCode = async () => {
    if (!qrCodeUrl) return;
    try {
      await printImagesOnA4Grid([qrCodeUrl]);
      toast.success("Sent to printer");
    } catch (e) {
      console.error(e);
      toast.error("Failed to print");
    }
  };

  const copyQRCode = async () => {
    if (!qrCodeUrl) return;

    try {
      await requirePermission("qrcodes", "export");
      // Convert data URL to blob
      const response = await fetch(qrCodeUrl);
      const blob = await response.blob();
      
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      
      toast.success("QR code copied to clipboard!");
    } catch (error) {
      console.error("Error copying QR code:", error);
      toast.error("Failed to copy QR code");
    }
  };

  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        {/* Asset Information */}
        <div className="break-words">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Asset ID</Label>
              <p className="font-mono text-sm font-medium text-foreground">{assetId}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Asset Name</Label>
              <p className="text-sm font-medium text-foreground">{assetName}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Property</Label>
              <p className="text-sm font-medium text-foreground">{propertyName}</p>
            </div>
          </div>
        </div>

        {/* Generate Button */}
        {!qrCodeUrl && (
          <Button 
            onClick={generateQRCode} 
            disabled={isGenerating} 
            className="w-full sm:w-auto"
          >
            <QrCode className="h-5 w-5" />
            {isGenerating ? "Generating..." : "Generate QR Code"}
          </Button>
        )}

        {/* QR Code Display */}
        {qrCodeUrl && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col items-center justify-center gap-6 border-t pt-5 sm:flex-row">
              <div className="relative rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                <img 
                  src={qrCodeUrl} 
                  alt="Generated QR Code" 
                  className="h-48 w-48 object-contain"
                />
              </div>
              
              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 justify-center w-full">
                <Button onClick={downloadQRCode} variant="outline" className="gap-2 min-w-[100px]">
                  <Download className="h-4 w-4" />
                  Download
                </Button>
                <Button onClick={printQRCode} variant="outline" className="gap-2 min-w-[100px]">
                  <Printer className="h-4 w-4" />
                  Print
                </Button>
                <Button onClick={copyQRCode} variant="outline" className="gap-2 min-w-[100px]">
                  <Copy className="h-4 w-4" />
                  Copy
                </Button>
                <Button onClick={generateQRCode} variant="ghost" className="gap-2 text-muted-foreground hover:text-foreground">
                  Regenerate
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
