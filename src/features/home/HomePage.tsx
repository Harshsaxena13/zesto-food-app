import Hero from "./sections/Hero";
import StatsBar from "./sections/StatsBar";
import Offers from "./sections/Offers";
import Categories from "./sections/Categories";
import TrendingDishes from "./sections/TrendingDishes";
import RestaurantGrid from "./sections/RestaurantGrid";
import WhyZesto from "./sections/WhyZesto";
import PartnerCta from "./sections/PartnerCta";
import styles from "./HomePage.module.css";

export default function HomePage() {
  return (
    <div className={styles.content}>
      <Hero />
      <StatsBar />
      <Offers />
      <Categories />
      <TrendingDishes />
      <RestaurantGrid />
      <WhyZesto />
      <PartnerCta />
    </div>
  );
}
