import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Workspace } from "@/components/Workspace";
import { HomePage } from "./pages/HomePage";
import { MethodPage } from "./pages/MethodPage";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/workspace" element={<Workspace />} />
        <Route path="/method" element={<MethodPage />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
