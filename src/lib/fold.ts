/**
 * Chuỗi tìm kiếm không dấu, chữ thường: "Phở Tái Đặc Biệt" → "pho tai dac biet".
 * Khách gõ có dấu hay không dấu đều so khớp được.
 */
export function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
