import { ScanForm } from "@/components/scan-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ScanPage() {
  return (
    <div className="container mx-auto max-w-2xl py-8">
      <Card className="w-full shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Scan a Fish</CardTitle>
          <CardDescription>Upload a photo or use your camera to identify a fish.</CardDescription>
        </CardHeader>
        <CardContent>
          <ScanForm />
        </CardContent>
      </Card>
    </div>
  );
}
