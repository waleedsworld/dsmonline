import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { AppProvider, useApp } from "@/contexts/AppContext";
import { useEffect, lazy, Suspense } from "react";
import Index from "./pages/Index";
import ProductModalWrapper from "./components/ProductModalWrapper";

// Route-level code splitting: the storefront and 404 route pull in their own
// data and UI, so they load on demand instead of bloating the landing bundle.
const Storefront = lazy(() => import("./pages/Storefront"));
const NotFound = lazy(() => import("./pages/NotFound"));
import GlobalAIChat from "./components/GlobalAIChat";
import SettingsPanel from "./components/SettingsPanel";
import ProductAIChatPopup from "./components/ProductAIChatPopup";

const queryClient = new QueryClient();

const AppContent = () => {
  const { state, setNavigate, closeProductAIChat } = useApp();
  const navigate = useNavigate();
  
  // Set navigate function in AppContext so AI actions can use it
  useEffect(() => {
    setNavigate(navigate);
  }, [navigate, setNavigate]);

  // When marketing mode is disabled, show only the chatbot
  if (!state.marketingMode) {
    return (
      <div className="fixed inset-0 bg-background">
        <GlobalAIChat />
        <SettingsPanel />
        {state.productForAIChat && (
          <ProductAIChatPopup
            product={state.productForAIChat}
            onClose={() => closeProductAIChat()}
          />
        )}
      </div>
    );
  }

  // Normal marketing mode - show full website
  return (
    <>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/store" element={<Storefront />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <ProductModalWrapper />
      <GlobalAIChat />
      <SettingsPanel />
      {state.productForAIChat && (
        <ProductAIChatPopup
          product={state.productForAIChat}
          onClose={() => closeProductAIChat()}
        />
      )}
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppProvider>
          <AppContent />
        </AppProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
