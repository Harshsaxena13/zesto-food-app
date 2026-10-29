import { useState, useEffect } from "react";
import { Link, NavLink } from "react-router";
import { useCartCount } from "../features/cart/cartStore";
import "./HeaderBody.css";
import BriefcaseIcon from "./icons/BriefcaseIcon";
import CartIcon from "./icons/CartIcon";
import ChevronDownIcon from "./icons/ChevronDownIcon";
import HelpIcon from "./icons/HelpIcon";
import LogoIcon from "./icons/LogoIcon";
import OffersIcon from "./icons/OffersIcon";
import SearchIcon from "./icons/SearchIcon";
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
        <div className="header-search-wrap">
          <div className="header-search">
            <SearchIcon />
            <input
              className="search-input"
              type="text"
              placeholder="Search for food, restaurants…"
            />
            <kbd className="search-shortcut">⌘K</kbd>
          </div>
        </div>

        {/* Right: Nav links */}
        <nav className="header-nav" aria-label="Main navigation">
          <NavLink to="/partner" className="nav-item">
            <BriefcaseIcon />
            <span>Corporate</span>
          </NavLink>

          <NavLink to="/offers" className="nav-item nav-item--offers">
            <OffersIcon />
            <span>Offers</span>
            <span className="badge badge--new">NEW</span>
          </NavLink>

          <NavLink to="/help" className="nav-item">
            <HelpIcon />
            <span>Help</span>
          </NavLink>

          <NavLink to="/login" className="nav-item">
            <UserIcon />
            <span>Sign In</span>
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
            <span>Cart</span>
          </NavLink>
        </nav>
      </div>

      {/* Bottom accent line */}
      <div className="header-accent-line" />
    </header>
  );
}
