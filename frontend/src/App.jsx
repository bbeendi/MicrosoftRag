import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import NotebookList from "./pages/NotebookList";
import NotebookView from "./pages/NotebookView";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<NotebookList />} />
        <Route path="/notebooks/:id" element={<NotebookView />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
