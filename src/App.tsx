import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import Dashboard from "@/pages/Dashboard";
import Sources from "@/pages/Sources";
import Upload from "@/pages/Upload";
import ReviewQueue from "@/pages/ReviewQueue";
import RecordDetail from "@/pages/RecordDetail";
import AuditLogs from "@/pages/AuditLogs";
import NotFound from "@/pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { fontFamily: "Inter, sans-serif", fontSize: "13px" },
        }}
      />
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="sources" element={<Sources />} />
          <Route path="upload" element={<Upload />} />
          <Route path="review" element={<ReviewQueue />} />
          <Route path="review/:id" element={<RecordDetail />} />
          <Route path="audit-logs" element={<AuditLogs />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
