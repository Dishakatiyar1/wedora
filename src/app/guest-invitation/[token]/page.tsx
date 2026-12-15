import { Suspense } from "react";
import RouteLoading from "@/components/shared/route-loading";
import GuestInvitation from "./guest-invitation";

export const metadata = { title: "Your wedding invitation | Wedora", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default function GuestInvitationPage({ params }: { params: Promise<{ token: string }> }) {
  return <Suspense fallback={<RouteLoading title="Opening your invitation" description="Checking this personal link securely." />}><InvitationContent params={params} /></Suspense>;
}

async function InvitationContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <GuestInvitation token={token} />;
}
