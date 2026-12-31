// Render DashboardView from a model on stdin to static HTML (offline test).
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const { model, builders, scope = null } = JSON.parse(input);

const server = await createServer({
  configFile: false, logLevel: "silent", appType: "custom",
  server: { middlewareMode: true, hmr: false },
});
try {
  const { DashboardView } = await server.ssrLoadModule("/src/components/DashboardView.tsx");
  const noop = () => {};
  process.stdout.write(renderToStaticMarkup(createElement(DashboardView, {
    model, builders, scope, projectTitle: "Example", onOpenWorkstream: noop, onOpenProject: noop, recorder: () => null,
  })));
} finally {
  await server.close();
}
