import type { Metadata } from "next";
import { Suspense } from "react";
import { PostDetail, PostDetailFallback, postMetadata } from "@/components/public/news/PostDetail";

export async function generateMetadata({ params }: PageProps<"/en/news/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return postMetadata(slug, "en");
}

export default function PostPage({ params }: PageProps<"/en/news/[slug]">) {
  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <Suspense fallback={<PostDetailFallback />}>
        <PostDetail params={params} lang="en" />
      </Suspense>
    </div>
  );
}
