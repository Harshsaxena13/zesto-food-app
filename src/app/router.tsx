import { createBrowserRouter } from "react-router";
import RequireAuth from "../features/auth/RequireAuth";
import RouteError from "../pwa/RouteError";
import AppLayout from "./AppLayout";
import {
  HomePage,
  SearchPage,
  RestaurantPage,
  CartPage,
  CheckoutPage,
  OrdersPage,
  OrderDetailPage,
  LoginPage,
  SignupPage,
  ProfilePage,
  FavoritesPage,
  OffersPage,
  HelpPage,
  PartnerPage,
  NotFoundPage,
} from "./pages";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        // Errors (a page that fails to load, say offline) show inside the layout, header and all.
        errorElement: <RouteError />,
        children: [
          { index: true, element: <HomePage /> },
          { path: "search", element: <SearchPage /> },
          { path: "restaurant/:slug", element: <RestaurantPage /> },
          { path: "cart", element: <CartPage /> },
          { path: "login", element: <LoginPage /> },
          { path: "signup", element: <SignupPage /> },
          {
            // Signed-in users only; anyone else goes to /login and comes back after.
            element: <RequireAuth />,
            children: [
              { path: "checkout", element: <CheckoutPage /> },
              { path: "orders", element: <OrdersPage /> },
              { path: "orders/:id", element: <OrderDetailPage /> },
              { path: "profile", element: <ProfilePage /> },
              { path: "favorites", element: <FavoritesPage /> },
            ],
          },
          { path: "offers", element: <OffersPage /> },
          { path: "help", element: <HelpPage /> },
          { path: "partner", element: <PartnerPage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
