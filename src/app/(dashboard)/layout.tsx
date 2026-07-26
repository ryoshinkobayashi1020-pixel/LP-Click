import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { DataProvider } from "@/lib/data-context";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <DataProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar />
        <div className="flex flex-1 flex-col min-w-0">
          <Topbar />
          <main className="flex-1 px-4 py-6 md:px-8 md:py-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </DataProvider>
  );
}
