import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App";
import { installUmami } from "./platform/umami";
import reportWebVitals from "./reportWebVitals";
import "semantic-ui-css/semantic.min.css";

const root = document.getElementById("root");
if (!root) throw new Error("Root element not found");

installUmami({
  scriptUrl: "https://analytics.ahmeto.com/script.js",
  websiteId: "4b0a1c99-6fd2-474d-a7d2-b77b33df9cf2",
  siteOrigin: "https://spoticulum.ahmeto.com",
});

createRoot(root).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
