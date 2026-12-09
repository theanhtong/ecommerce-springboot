import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { ProductDetail } from "@/components/product/product-detail";
import { getItem } from "@/lib/api/catalog";

const GENDER_LABEL = { MEN: "Nam", WOMEN: "Nữ", UNISEX: "Unisex" } as const;

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const item = await getItem((await params).slug);
  if (!item) return { title: "Không tìm thấy sản phẩm" };
  return {
    title: item.name,
    description: item.description?.slice(0, 160) ?? `${item.name} – ${item.category?.name ?? "Shop"}`,
    openGraph: item.thumbnailUrl ? { images: [item.thumbnailUrl] } : undefined,
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 md:px-8">
      <Suspense fallback={<DetailSkeleton />}>
        <Product params={params} />
      </Suspense>
    </div>
  );
}

async function Product({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const item = await getItem((await params).slug);
  if (!item) notFound();

  return (
    <>
      <nav aria-label="Breadcrumb" className="flex h-14 items-center gap-1.5 overflow-hidden whitespace-nowrap text-body-sm text-ink-muted">
        <Link href="/" className="hover:text-ink">
          Trang chủ
        </Link>
        {item.category && (
          <>
            <ChevronRight aria-hidden className="size-3.5 shrink-0" />
            <Link href={`/?category=${item.category.slug}`} className="hover:text-ink">
              {item.category.name}
            </Link>
          </>
        )}
        <ChevronRight aria-hidden className="size-3.5 shrink-0" />
        <span className="truncate text-ink">{item.name}</span>
      </nav>
      <ProductDetail item={item} genderLabel={GENDER_LABEL[item.gender]} />
    </>
  );
}

function DetailSkeleton() {
  return (
    <div aria-busy className="grid animate-pulse gap-10 pt-14 motion-reduce:animate-none md:grid-cols-2 md:gap-12">
      <div className="aspect-[3/4] bg-surface-muted" />
      <div className="flex flex-col gap-4">
        <div className="h-9 w-2/3 rounded-sm bg-surface-muted" />
        <div className="h-7 w-40 rounded-sm bg-surface-muted" />
        <div className="mt-6 h-24 rounded-sm bg-surface-muted" />
        <div className="h-11 w-64 rounded-sm bg-surface-muted" />
      </div>
    </div>
  );
}
