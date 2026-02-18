import '../globals.css';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="pl" suppressHydrationWarning>
            <body className="min-h-screen bg-background text-foreground">{children}</body>
        </html>
    );
}
