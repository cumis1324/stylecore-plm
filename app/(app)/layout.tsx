import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Sidebar from "@/components/Sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <div className="min-h-screen">
      <Sidebar user={user} />
      <main className="print-area px-5 py-8 md:ml-60 md:px-10">
        {children}
      </main>
    </div>
  );
}
