
import { BulkSearchForm } from "@/components/bulk-search-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Search } from "lucide-react";

export default function FishSearchPage() {
    return (
        <div className="container mx-auto max-w-5xl py-8 px-4">
            <div className="mb-6 flex flex-col items-center text-center">
                <Search className="h-12 w-12 text-primary" />
                <h1 className="text-3xl font-bold tracking-tight mt-4">Bulk Fish Search</h1>
                <p className="text-muted-foreground mt-2 max-w-2xl">
                    Look up multiple fish at once. Just type or paste fish names separated by commas or on new lines, and our AI will find them for you.
                </p>
            </div>
            <Card className="shadow-lg">
                <CardContent className="p-4 sm:p-6">
                    <BulkSearchForm />
                </CardContent>
            </Card>
        </div>
    );
}
