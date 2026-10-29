import { useSearchParams } from "react-router";
import SimplePage from "../../components/SimplePage";

export default function SearchPage() {
  const query = useSearchParams()[0].get("q");

  return (
    <SimplePage
      title={query ? `Results for “${query}”` : "Search"}
      description="Find restaurants, cuisines and dishes near you."
    />
  );
}
