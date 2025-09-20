
'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function ScanPage() {
    const router = useRouter();
    useEffect(() => {
        // Redirect to the home page with the scan tab active
        router.replace('/?tab=scan');
    }, [router]);

    return null; // Render nothing as it will redirect
}
