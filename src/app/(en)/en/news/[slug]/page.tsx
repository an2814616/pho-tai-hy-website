import type { Metadata } from "next";
import { PostDetail, postMetadata } from "@/components/public/news/PostDetail";
import { PageBody, TableSurface } from "@/components/public/TablePage";
import { getPostStaticParams } from "@/server/dal/posts";

/** Dựng sẵn mọi bài để nội dung nằm ngay trong HTML (Google, bot AI không chạy JavaScript vẫn đọc được). */
export function generateStaticParams() {
  return getPostStaticParams();
}

export async function generateMetadata({ params }: PageProps<"/en/news/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return postMetadata(slug, "en");
}

export default function PostPage({ params }: PageProps<"/en/news/[slug]">) {
  return (
    // Bài viết nằm trên tờ giấy đặt trên mặt bàn – cùng bố cục các trang khác.
    <TableSurface>
      <div className="pt-5 md:pt-10">
        <PageBody>
          {/* Không bọc Suspense: React đẩy khối lớn xuống cuối HTML (ẩn), bot không chạy JavaScript sẽ thấy trang rỗng. */}
          <PostDetail params={params} lang="en" />
        </PageBody>
      </div>
    </TableSurface>
  );
}
