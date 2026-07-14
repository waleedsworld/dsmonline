import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { registerSink } from "@/lib/ab-testing";
import "./index.css";

// During development, surface experiment events in the console so variant
// assignment and conversions are easy to eyeball. Swap this for a real
// analytics sink (e.g. registerSink((e) => analytics.track(e.event, e))).
if (import.meta.env.DEV) {
  registerSink((event) => {
    console.debug("[ab]", event.experimentId, event.variantId, event.event, event.value ?? "");
  });
}

createRoot(document.getElementById("root")!).render(<App />);
