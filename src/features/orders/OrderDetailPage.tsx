import { useParams } from "react-router";
import SimplePage from "../../components/SimplePage";

export default function OrderDetailPage() {
  const { id = "" } = useParams();

  return (
    <SimplePage
      eyebrow="Order"
      title={`Order #${id}`}
      description="Live tracking, items and receipt for this order will live here."
    />
  );
}
