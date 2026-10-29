import { useParams } from "react-router";
import SimplePage from "../../components/SimplePage";

const titleCase = (slug: string) =>
  slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export default function RestaurantPage() {
  const { slug = "" } = useParams();

  return (
    <SimplePage
      eyebrow="Restaurant"
      title={titleCase(slug)}
      description="Menu, reviews and delivery details for this restaurant will live here."
    />
  );
}
