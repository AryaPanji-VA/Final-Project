import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import { AuthProvider } from "./hooks/use-auth.jsx";
import { I18nProvider } from "./i18n/index.jsx";
import { AppRoutes } from "./routes/app-routes.jsx";

if (localStorage.getItem("lorekeeper_reduce_motion") === "true") {
  document.documentElement.dataset.reduceMotion = "true";
}

const grain = document.createElement("div");
grain.className = "grain";
grain.setAttribute("aria-hidden", "true");
document.body.append(grain);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <I18nProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </I18nProvider>
  </StrictMode>,
);
