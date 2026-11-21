import type { Metadata } from "next";
import { Suspense } from "react";
import { PostDetail, PostDetailFallback, postMetadata } from "@/components/public/news/PostDetail";
import { PaperSheet, TableSurface } from "@/components/public/TablePage";

export async function generateMetadata({ params }: PageProps<"/tin-tuc/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return postMetadata(slug, "vi");
}

export default function PostPage({ params }: PageProps<"/tin-tuc/[slug]">) {
  return (
    // Bài viết nằm trên tờ giấy đặt trên mặt bàn – cùng bố cục các trang khác.
    <TableSurface>
      <div className="pt-5 md:pt-10">
        <PaperSheet>
          <Suspense fallback={<PostDetailFallback />}>
            <PostDetail params={params} lang="vi" />
          </Suspense>
        </PaperSheet>
      </div>
    </TableSurface>
  );
}
