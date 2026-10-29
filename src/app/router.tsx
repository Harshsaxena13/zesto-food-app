import { createBrowserRouter } from "react-router";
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
      { index: true, element: <HomePage /> },
      { path: "search", element: <SearchPage /> },
      { path: "restaurant/:slug", element: <RestaurantPage /> },
      { path: "cart", element: <CartPage /> },
      { path: "checkout", element: <CheckoutPage /> },
      { path: "orders", element: <OrdersPage /> },
      { path: "orders/:id", element: <OrderDetailPage /> },
      { path: "login", element: <LoginPage /> },
      { path: "signup", element: <SignupPage /> },
      { path: "profile", element: <ProfilePage /> },
      { path: "favorites", element: <FavoritesPage /> },
      { path: "offers", element: <OffersPage /> },
      { path: "help", element: <HelpPage /> },
      { path: "partner", element: <PartnerPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
