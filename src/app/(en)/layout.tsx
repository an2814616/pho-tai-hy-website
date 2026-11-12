import type { Metadata } from "next";
import { PublicShell } from "@/components/public/PublicShell";
import "../globals.css";

export const metadata: Metadata = {
  title: {
    default: "Phở Tài Hy - Traditional Vietnamese Pho",
    template: "%s | Phở Tài Hy",
  },
  description:
    "Official website of Phở Tài Hy restaurant. Traditional family-recipe pho made with fresh ingredients.",
};

export default function EnglishLayout({ children }: LayoutProps<"/">) {
  return <PublicShell lang="en">{children}</PublicShell>;
}
