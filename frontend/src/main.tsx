import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import { Dashboard } from "./components/Dashboard";
import "./styles.css";
import "./app.css";

// Service-worker update handling (cockpit v0): when a new worker takes
// control of a page that already had one, reload once so updates take
// effect without the user clearing site data. The first controller
// (null -> controller on a fresh visit) must not reload.
if ("serviceWorker" in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController && !refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });
  // updateViaCache "none": the sw.js update check must bypass the HTTP
  // cache, or a heuristic-cached worker file delays updates indefinitely.
  void navigator.serviceWorker
    .register("/sw.js", { scope: "/", updateViaCache: "none" })
    .catch(() => undefined);
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,          // cached data is fresh for 1 min
      gcTime: 30 * 60_000,        // keep unused cache 30 min (tab switches)
      retry: 1,
      refetchOnWindowFocus: true, // coming back to the PWA revalidates
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* /overview alone needs no coordinator backend (scripts/overview.sh) */}
      {window.location.pathname === "/overview" ? <Dashboard /> : <App />}
    </QueryClientProvider>
  </React.StrictMode>,
);
