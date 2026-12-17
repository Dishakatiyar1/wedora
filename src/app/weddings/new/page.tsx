import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import RouteLoading from "@/components/shared/route-loading";
import WeddingSetup from "./wedding-setup";

export const metadata: Metadata = { title: "Set up your wedding | Wedora", robots: { index: false } };

export default function NewWeddingPage() {
  return <Suspense fallback={<RouteLoading title="Preparing wedding setup" description="Checking whether this account already belongs to a wedding." />}><WeddingSetupContent /></Suspense>;
}

async function WeddingSetupContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) redirect("/sign-in?returnTo=%2Fweddings%2Fnew");
  const existingMembership = await prisma.membership.findFirst({ where: { userId: session.user.id }, select: { id: true } });
  if (existingMembership) redirect("/weddings");
  return <WeddingSetup userEmail={session.user.email} />;
}
