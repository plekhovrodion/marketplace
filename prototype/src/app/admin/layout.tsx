import { SessionGate } from "./Session";
import { AdminLoading } from "./Loading";
import "./admin.css";
import "./activity.css";
import "./motion.css";
import "./mobile.css";
import { asset } from "@/lib/base";
import { Suspense } from "react";

export const metadata = {
  title: "Кабинет кружка",
  icons: { icon: asset("/admin/favicon.svg") },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="cab">
      <Suspense fallback={<AdminLoading />}>
        <SessionGate>{children}</SessionGate>
      </Suspense>
    </div>
  );
}
