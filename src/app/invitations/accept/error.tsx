"use client";

import RouteError from "@/components/shared/route-error";

export default function InvitationError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <RouteError error={error} retry={retry} title="We couldn’t check this invitation" description="Your invitation link is still safe. Check your connection and try again, or ask the wedding Admin to resend it." />;
}
