import { randomInt } from "node:crypto";

/** Bỏ ký tự dễ nhầm (0/O, 1/l/I) để đọc qua điện thoại / Zalo không sai. */
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Mật khẩu tạm 16 ký tự (~93 bit), sinh bằng CSPRNG. Chỉ hiện một lần cho ADMIN, không lưu, không ghi nhật ký. */
export function generateTempPassword(length = 16): string {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  // Chia nhóm 4 ký tự cho dễ đọc: abcd-efgh-… (dấu gạch là một phần của mật khẩu).
  return out.match(/.{1,4}/g)!.join("-");
}
