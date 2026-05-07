import { TopNav } from "@/components/dashboard/top-nav";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-black flex flex-col dovetail-grid selection:bg-brand-500 selection:text-white">
      <TopNav />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-[1600px] mx-auto px-12 py-16">
          {children}
        </div>
      </main>
      
      {/* Decorative Blur Backgrounds */}
      <div className="fixed top-0 left-0 w-[50vw] h-[50vh] bg-brand-600/5 blur-[120px] pointer-events-none -z-10" />
      <div className="fixed bottom-0 right-0 w-[50vw] h-[50vh] bg-indigo-600/5 blur-[120px] pointer-events-none -z-10" />
    </div>
  );
}
