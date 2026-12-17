import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import GalleryUpload from "@/components/wedding/gallery-upload";
import PhotoViewer from "@/components/wedding/photo-viewer";
import RouteLoading from "@/components/shared/route-loading";
import styles from "@/components/wedding/gallery.module.css";

export const metadata: Metadata = { title: "Wedding gallery | Wedora", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function GalleryPage({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<RouteLoading title="Opening the gallery" description="Loading published wedding photographs." />}><GalleryContent params={params} /></Suspense>;
}

async function GalleryContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^w-[a-f0-9]{32}$/.test(slug)) notFound();
  const website = await prisma.weddingWebsite.findUnique({ where: { slug }, select: { workspaceId: true, publishedAt: true, workspace: { select: { name: true, gallery: true } } } });
  if (!website?.publishedAt) notFound();
  const albums = await prisma.galleryAlbum.findMany({
    where: { workspaceId: website.workspaceId, published: true },
    select: { id: true, title: true, description: true, photos: { where: { workspaceId: website.workspaceId, status: "PUBLISHED" }, select: { id: true, caption: true }, orderBy: { createdAt: "desc" } } },
    orderBy: { createdAt: "asc" },
  });
  return <main className={`${styles.page} ${styles.public}`}><div className={`${styles.publicInner} ${styles.stack}`}>
    <a className={styles.link} href={`/wedding/${slug}`}>← Wedding website</a>
    <header><p className={styles.eyebrow}>{website.workspace.name}</p><h1>Wedding gallery</h1><p className={styles.muted}>Photographs shared by the wedding team.</p></header>
    {!albums.length && <p className={styles.empty}>No albums have been published yet.</p>}
    {albums.map(album => <section key={album.id} className={styles.stack}><h2>{album.title}</h2>{album.description && <p>{album.description}</p>}
      <PhotoViewer photos={album.photos.map(photo => ({ ...photo, src: `/api/v1/public/weddings/${slug}/gallery/${photo.id}` }))} />
      {!album.photos.length && <p className={styles.muted}>No photographs yet.</p>}
    </section>)}
    {website.workspace.gallery?.uploadsEnabled && albums.length > 0 && <section id="share-photo" className={styles.panel}><h2>Share a photo</h2><p className={styles.muted}>Your photo will appear in the album after upload.</p>
      <GalleryUpload url={`/api/v1/public/weddings/${slug}/gallery`} albums={albums} guest /></section>}
  </div></main>;
}
