import { QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy } from "react";
import { RouterProvider } from "react-router/dom";
import { queryClient } from "./api/queryClient";
import { router } from "./app/router";
import Toaster from "./components/toast/Toaster";
import AuthProvider from "./features/auth/AuthProvider";
import UpdatePrompt from "./pwa/UpdatePrompt";
import CartSync from "./features/cart/CartSync";
import ReplaceCartDialog from "./features/cart/ReplaceCartDialog";

// The Tauri desktop app's extras (notifications, links in the browser). Not even bundled on the web.
const DesktopShell = __DESKTOP__ ? lazy(() => import("./desktop/DesktopShell")) : null;

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
        <CartSync />
        {DesktopShell && (
          <Suspense fallback={null}>
            <DesktopShell />
          </Suspense>
        )}
      </AuthProvider>
      <ReplaceCartDialog />
      <Toaster />
      {/* The desktop app updates itself (Tauri updater) instead. */}
      {!__DESKTOP__ && <UpdatePrompt />}
    </QueryClientProvider>
  );
}
export default App;
