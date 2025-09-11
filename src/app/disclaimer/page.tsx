
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Link from "next/link";

export default function DisclaimerPage() {
  return (
    <div className="container mx-auto max-w-3xl py-8 px-4">
      <Card className="shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-4">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <CardTitle className="text-2xl font-bold">Disclaimer</CardTitle>
          </div>
          <CardDescription>Important information about using this AI tool.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground">
            <p className="font-semibold text-foreground">This is not a substitute for professional advice.</p>
            <p>
                The FishkeepersClub AI scanner is a tool for educational and informational purposes only. It is not intended to be a substitute for professional veterinary or aquarist advice, diagnosis, or treatment. 
            </p>
            <p>
                While our AI is trained on a large dataset of fish species and diseases, it can make mistakes. Always consult with a qualified aquatic veterinarian or experienced aquarist for any health concerns regarding your fish. Misidentification or misdiagnosis can lead to improper care or treatment, which may harm your aquatic pets.
            </p>
             <p>
                By using this application, you acknowledge and agree that you are responsible for your own actions and the health of your fish. The creators of this tool are not liable for any damages or losses that may result from its use.
            </p>
            <div className="pt-4">
                <Link href="/" className="text-primary hover:underline">
                    &larr; Back to Home
                </Link>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
