import { useState, useEffect } from "react";
import { Link, NavLink } from "react-router";
import { useAuth } from "../features/auth/authContext";
import { useCartCount } from "../features/cart/cartStore";
import { firstName } from "../lib/format";
import "./HeaderBody.css";
import HeaderSearch from "./header/HeaderSearch";
import BriefcaseIcon from "./icons/BriefcaseIcon";
import CartIcon from "./icons/CartIcon";
import ChevronDownIcon from "./icons/ChevronDownIcon";
import HelpIcon from "./icons/HelpIcon";
import LogoIcon from "./icons/LogoIcon";
import OffersIcon from "./icons/OffersIcon";
import UserIcon from "./icons/UserIcon";

const Logo = () => (
  <Link to="/" className="header-logo" aria-label="Zesto home">
    <div className="logo-icon">
      <LogoIcon size={26} halo />
    </div>
    <span className="logo-text">zesto</span>
  </Link>
);

export default function HeaderBody() {
  const [scrolled, setScrolled] = useState(false);
  const cartCount = useCartCount();
  const { user } = useAuth();
  const [locationOpen, setLocationOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={`header ${scrolled ? "header--scrolled" : ""}`}>
      <div className="header-inner">
        {/* Left: Logo + Location */}
        <div className="header-left">
          <Logo />

          <button
            className="location-picker"
            onClick={() => setLocationOpen(!locationOpen)}
            aria-expanded={locationOpen}
          >
            <span className="location-label">Deliver to</span>
            <span className="location-value">
              New Delhi
              <span className="location-pin" />
            </span>
            <span className={`location-chevron ${locationOpen ? "open" : ""}`}>
              <ChevronDownIcon />
            </span>
          </button>
        </div>

        {/* Center: Search */}
        <HeaderSearch />

        {/* Right: Nav links */}
        <nav className="header-nav" aria-label="Main navigation">
          <NavLink to="/partner" className="nav-item">
            <BriefcaseIcon />
            <span className="nav-label">Corporate</span>
          </NavLink>

          <NavLink to="/offers" className="nav-item nav-item--offers">
            <OffersIcon />
            <span className="nav-label">Offers</span>
            <span className="badge badge--new">NEW</span>
          </NavLink>

          <NavLink to="/help" className="nav-item">
            <HelpIcon />
            <span className="nav-label">Help</span>
          </NavLink>

          <NavLink to={user ? "/profile" : "/login"} className="nav-item">
            <UserIcon />
            <span className="nav-label nav-item__user">{user ? firstName(user.name) : "Sign In"}</span>
          </NavLink>

          <NavLink to="/cart" className="nav-item nav-item--cart">
            <div className="cart-icon-wrap">
              <CartIcon />
              {/* Keyed by count so the bounce replays whenever it changes */}
              {cartCount > 0 && (
                <span key={cartCount} className="cart-badge">
                  {cartCount}
                </span>
              )}
            </div>
            <span className="nav-label">Cart</span>
          </NavLink>
        </nav>
      </div>

      {/* Bottom accent line */}
      <div className="header-accent-line" />
    </header>
  );
}
