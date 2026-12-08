import React from "react";
import { createRoot } from "react-dom/client";
import "./editor.css";
import { EditorApp } from "./EditorApp";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <EditorApp />
    </React.StrictMode>,
  );
}
