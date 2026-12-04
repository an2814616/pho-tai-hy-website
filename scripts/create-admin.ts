/**
 * Tạo tài khoản CMS (vì website tắt tự đăng ký) hoặc đặt lại mật khẩu.
 *
 *   npm run admin:create -- --email chu@quan.vn --name "Anh Tài" --role ADMIN
 *   npm run admin:create -- --email chu@quan.vn --reset-password
 *
 * Mật khẩu nhập khi chạy (không hiện ra màn hình), không truyền qua tham số dòng lệnh.
 * Chỉ chạy với database local.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { PrismaClient } from "../src/generated/prisma/client";

const MIN_PASSWORD_LENGTH = 12; // khớp src/server/auth/index.ts
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

function assertLocalDatabase(url: string | undefined): string {
  if (!url) throw new Error("DATABASE_URL is not set");
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run when NODE_ENV=production");
  }
  const host = new URL(url).hostname;
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(`Refusing to run against non-local database host "${host}"`);
  }
  return url;
}

const argsSchema = z.object({
  email: z.email("Email không hợp lệ").max(254).transform((v) => v.toLowerCase()),
  name: z.string().trim().min(1).max(100).optional(),
  role: z.enum(["ADMIN", "EDITOR"]).default("EDITOR"),
  "reset-password": z.boolean().default(false),
});

const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Mật khẩu tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`)
  .max(128, "Mật khẩu tối đa 128 ký tự");

let pipedLines: Promise<string[]> | null = null;

/** Không phải TTY (dữ liệu được pipe vào): đọc hết stdin một lần, chia theo dòng. */
function readPipedLines(): Promise<string[]> {
  pipedLines ??= new Promise((resolve, reject) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk: string) => (data += chunk));
    process.stdin.once("end", () => resolve(data.split(/\r?\n/)));
    process.stdin.once("error", reject);
  });
  return pipedLines;
}

/** Đọc một dòng từ bàn phím mà không hiện ký tự (TTY); không phải TTY thì đọc dòng kế tiếp từ pipe. */
async function promptHidden(question: string): Promise<string> {
  const { stdin, stdout } = process;
  stdout.write(question);

  if (!stdin.isTTY) {
    const line = (await readPipedLines()).shift() ?? "";
    stdout.write("\n");
    return line;
  }

  return new Promise((resolve, reject) => {
    let value = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u0003") {
          stdin.setRawMode(false);
          reject(new Error("Cancelled"));
          return;
        }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else value += char;
      }
    };
    stdin.on("data", onData);
  });
}

async function readNewPassword(): Promise<string> {
  const password = passwordSchema.parse(await promptHidden("Mật khẩu mới: "));
  const confirm = await promptHidden("Nhập lại mật khẩu: ");
  if (password !== confirm) throw new Error("Hai lần nhập mật khẩu không khớp");
  return password;
}

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      name: { type: "string" },
      role: { type: "string" },
      "reset-password": { type: "boolean" },
    },
    strict: true,
  });
  const args = argsSchema.parse(values);

  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: assertLocalDatabase(process.env.DATABASE_URL) }),
  });

  try {
    const existing = await db.user.findUnique({ where: { email: args.email } });

    if (args["reset-password"]) {
      if (!existing) throw new Error(`Không có tài khoản ${args.email}`);
      const hash = await hashPassword(await readNewPassword());
      await db.$transaction([
        db.account.updateMany({
          where: { userId: existing.id, providerId: "credential" },
          data: { password: hash },
        }),
        db.session.deleteMany({ where: { userId: existing.id } }), // đăng xuất mọi thiết bị
      ]);
      console.log(`Đã đặt lại mật khẩu cho ${args.email} và đăng xuất mọi phiên.`);
      return;
    }

    if (existing) {
      throw new Error(`Email ${args.email} đã có tài khoản (dùng --reset-password để đổi mật khẩu)`);
    }
    if (!args.name) throw new Error("Thiếu --name");

    const hash = await hashPassword(await readNewPassword());
    const userId = randomUUID();
    await db.$transaction([
      db.user.create({
        data: { id: userId, name: args.name, email: args.email, emailVerified: true, role: args.role },
      }),
      db.account.create({
        data: {
          id: randomUUID(),
          userId,
          accountId: userId,
          providerId: "credential",
          password: hash,
        },
      }),
    ]);
    console.log(`Đã tạo tài khoản ${args.role} cho ${args.email}.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  if (error instanceof z.ZodError) {
    console.error(error.issues.map((issue) => issue.message).join("\n"));
  } else {
    console.error(error instanceof Error ? error.message : error);
  }
  process.exit(1);
});
