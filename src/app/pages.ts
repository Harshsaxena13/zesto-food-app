import { lazy } from "react";

// Route pages, each in its own chunk. AppLayout's Suspense shows PageSkeleton while one loads.
// The usual landing page ships with the app, saving a round trip before its first paint.
export { default as HomePage } from "../features/home/HomePage";
export const SearchPage = lazy(() => import("../features/search/SearchPage"));
export const RestaurantPage = lazy(
  () => import("../features/restaurant/RestaurantPage"),
);
export const CartPage = lazy(() => import("../features/cart/CartPage"));
export const CheckoutPage = lazy(
  () => import("../features/checkout/CheckoutPage"),
);
export const OrdersPage = lazy(() => import("../features/orders/OrdersPage"));
export const OrderDetailPage = lazy(
  () => import("../features/orders/OrderDetailPage"),
);
export const LoginPage = lazy(() => import("../features/auth/LoginPage"));
export const SignupPage = lazy(() => import("../features/auth/SignupPage"));
export const ProfilePage = lazy(
  () => import("../features/profile/ProfilePage"),
);
export const FavoritesPage = lazy(
  () => import("../features/favorites/FavoritesPage"),
);
export const OffersPage = lazy(() => import("../features/offers/OffersPage"));
export const HelpPage = lazy(() => import("../features/help/HelpPage"));
export const PartnerPage = lazy(
  () => import("../features/partner/PartnerPage"),
);
export const NotFoundPage = lazy(() => import("./NotFoundPage"));
