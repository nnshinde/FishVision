import { HistoryList } from "@/components/history-list";

export default function HistoryPage() {
    return (
        <div className="container mx-auto max-w-5xl py-8 px-4">
            <div className="mb-6">
                <h1 className="text-3xl font-bold tracking-tight">Scan History</h1>
                <p className="text-muted-foreground">Here are your last 10 scans. Click any scan to see the full details.</p>
            </div>
            <HistoryList />
        </div>
    );
}
