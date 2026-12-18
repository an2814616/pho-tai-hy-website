// Tải lại font tự host vào src/assets/fonts: node scripts/fonts/fetch-fonts.mjs
// Mỗi độ đậm = 1 file woff2 gộp bộ ký tự latin + tiếng Việt (tham số text= của Google Fonts), không có latin-ext.
// Dùng đúng user-agent mà next/font/google dùng → bản không hinting, nhẹ, glyph giống hệt bản cũ.
// Thêm/bớt độ đậm ở JOBS thì sửa luôn danh sách src trong src/app/fonts.ts.
// Chỉ tải vài file: node scripts/fonts/fetch-fonts.mjs yeseva-one-400 (tên file, không đuôi).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../src/assets/fonts");
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36";

// Đúng các dải của bộ "latin" + "vietnamese" trên Google Fonts (bỏ ký tự điều khiển).
const RANGES = [
  [0x20, 0x7e], [0xa0, 0xff], [0x131, 0x131], [0x152, 0x153], [0x2bb, 0x2bc], [0x2c6, 0x2c6], [0x2da, 0x2da],
  [0x2dc, 0x2dc], [0x304, 0x304], [0x308, 0x308], [0x329, 0x329], [0x2000, 0x206f], [0x20ac, 0x20ac],
  [0x2122, 0x2122], [0x2191, 0x2191], [0x2193, 0x2193], [0x2212, 0x2212], [0x2215, 0x2215], [0xfeff, 0xfeff],
  [0xfffd, 0xfffd],
  [0x102, 0x103], [0x110, 0x111], [0x128, 0x129], [0x168, 0x169], [0x1a0, 0x1a1], [0x1af, 0x1b0], [0x300, 0x301],
  [0x303, 0x304], [0x308, 0x309], [0x323, 0x323], [0x1ea0, 0x1ef9], [0x20ab, 0x20ab],
];

const JOBS = [
  ["be-vietnam-pro-400", "Be+Vietnam+Pro:wght@400"],
  ["be-vietnam-pro-500", "Be+Vietnam+Pro:wght@500"],
  ["be-vietnam-pro-600", "Be+Vietnam+Pro:wght@600"],
  ["be-vietnam-pro-700", "Be+Vietnam+Pro:wght@700"],
  ["newsreader-400", "Newsreader:wght@400"],
  ["newsreader-500", "Newsreader:wght@500"],
  ["newsreader-600", "Newsreader:wght@600"],
  ["newsreader-italic-400", "Newsreader:ital,wght@1,400"],
  // Chữ thương hiệu: khung đỏ "Phở Tài Hy" + khẩu hiệu (chọn ngày 07/12/2026).
  ["yeseva-one-400", "Yeseva+One"],
  // Tiêu đề khung trang Thực đơn: chữ đứng, đậm, hẹp như tờ menu in (chọn ngày 19/12/2026).
  ["anton-400", "Anton"],
];
const only = process.argv.slice(2);

const codePoints = new Set();
for (const [from, to] of RANGES) for (let c = from; c <= to; c++) codePoints.add(c);
const text = [...codePoints].sort((a, b) => a - b).map((c) => String.fromCodePoint(c)).join("");

mkdirSync(OUT, { recursive: true });
for (const [name, family] of JOBS.filter(([name]) => only.length === 0 || only.includes(name))) {
  const cssUrl = `https://fonts.googleapis.com/css2?family=${family}&display=swap&text=${encodeURIComponent(text)}`;
  const res = await fetch(cssUrl, { headers: { "User-Agent": UA } });
  const css = await res.text();
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const files = [...css.matchAll(/url\((https:[^)]+)\)\s*format\('woff2'\)/g)];
  if (files.length !== 1) throw new Error(`${name}: CSS có ${files.length} file woff2, cần đúng 1`);
  const fontRes = await fetch(files[0][1], { headers: { "User-Agent": UA } });
  if (!fontRes.ok) throw new Error(`${name}: tải font HTTP ${fontRes.status}`);
  const buf = Buffer.from(await fontRes.arrayBuffer());
  writeFileSync(join(OUT, `${name}.woff2`), buf);
  console.log(`${name}.woff2 ${Math.round(buf.length / 1024)}KB`);
}
