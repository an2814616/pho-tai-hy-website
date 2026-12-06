/**
 * Biển hiệu thương hiệu: khung đỏ chữ "Phở Tài Hy" font Yeseva One (chọn 07/12/2026) – dùng chung cho đầu trang,
 * chân trang, đầu tờ Thực đơn để mọi nơi nhìn giống nhau. Logo nồi phở chỉ còn ở biểu tượng tab + ảnh chia sẻ link.
 */
const SIZES = {
  sm: "px-3 pb-1.5 pt-1 text-[1.4rem] md:text-[1.6rem]",
  md: "px-3.5 pb-2 pt-1.5 text-[1.75rem] md:text-[2.1rem]",
  lg: "px-4 pb-2.5 pt-2 text-[2.1rem] min-[380px]:text-[2.4rem] md:px-6 md:text-6xl",
} as const;

export function BrandMark({
  name,
  size = "md",
  as: Tag = "span",
  className = "",
}: {
  name: string;
  size?: keyof typeof SIZES;
  as?: "span" | "p";
  className?: string;
}) {
  return (
    <Tag
      className={`inline-block whitespace-nowrap rounded-sm bg-brand font-brand leading-none text-paper shadow-card ring-1 ring-inset ring-paper/15 ${SIZES[size]} ${className}`}
    >
      {name}
    </Tag>
  );
}
