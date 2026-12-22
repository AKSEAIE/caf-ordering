import { notFound } from "next/navigation";

// There is no public home page: customers arrive at /{slug} via link or QR.
export default function Home() {
  notFound();
}
