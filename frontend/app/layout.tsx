import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Collaborative Code Editor - Production Ready Platform",
  description: "Real-time collaborative editing workspace built with Next.js and Spring Boot.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen flex-col bg-slate-950 text-slate-50 antialiased selection:bg-violet-500/30">
        {/* Navigation Bar Header */}
        <header className="sticky top-0 z-50 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              {/* Logo icon */}
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 font-bold text-white shadow-lg shadow-violet-500/20">
                &lt;/&gt;
              </div>
              <span className="bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-lg font-semibold tracking-tight text-transparent">
                CollabEditor
              </span>
            </div>

            {/* Navbar Placeholder navigation links */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
              <a href="#" className="transition-colors hover:text-white">Workspace</a>
              <a href="#" className="transition-colors hover:text-white">Documentation</a>
              <a href="#" className="transition-colors hover:text-white">Status</a>
            </nav>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-1 text-xs font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                System Scaffolding Ready
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1">
          {children}
        </main>

        {/* Footer Placeholder */}
        <footer className="border-t border-slate-900 bg-slate-950/40 py-6 text-center text-xs text-slate-500">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>&copy; {new Date().getFullYear()} Collaborative Code Editor Project. Scaffolding phase.</p>
            <div className="flex gap-4">
              <span className="text-slate-600">TypeScript</span>
              <span className="text-slate-600">Next.js 15</span>
              <span className="text-slate-600">Tailwind CSS</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
