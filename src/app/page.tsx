import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Camera, History } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center p-4 sm:p-6 md:p-8">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="items-center text-center">
          <CardTitle className="text-3xl font-bold tracking-tight">Welcome to FishkeepersClub AI</CardTitle>
          <CardDescription className="max-w-xs">
            Your AI assistant for identifying fish and detecting diseases.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Link href="/scan" passHref>
            <Button size="lg" className="w-full h-14 text-lg bg-primary hover:bg-primary/90 text-primary-foreground">
              <Camera className="mr-2 h-6 w-6" />
              Scan Fish
            </Button>
          </Link>
          <Link href="/history" passHref>
            <Button variant="secondary" size="lg" className="w-full h-14 text-lg">
              <History className="mr-2 h-6 w-6" />
              View History
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
