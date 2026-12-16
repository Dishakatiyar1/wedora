"use client";

import { useRouter } from "next/navigation";
import RouteError from "@/components/shared/route-error";

export default function WeddingSpacesRecovery() {
  const router = useRouter();
  return <RouteError title="We couldn’t open your wedding spaces" description="We couldn’t confirm your wedding access right now. Please try again shortly." error={new Error("Wedding spaces could not be loaded.")} retry={() => router.refresh()} />;
}
