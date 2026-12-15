"use client";

import RouteError from "@/components/shared/route-error";

export default function WeddingsError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <RouteError error={error} retry={retry} title="We couldn’t open your wedding spaces" description="Your wedding information hasn’t been changed. Try again, and we’ll check your access once more." />;
}
