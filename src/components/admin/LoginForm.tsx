"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";

const MIN_PASSWORD_LENGTH = 12; // khớp src/server/auth/index.ts

const loginSchema = z.object({
  email: z.email("Email không hợp lệ").max(254),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Mật khẩu tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`).max(128),
});

const GENERIC_ERROR = "Email hoặc mật khẩu không đúng.";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? GENERIC_ERROR);
      return;
    }

    setPending(true);
    const { error: signInError } = await authClient.signIn.email(parsed.data);
    if (signInError) {
      setPending(false);
      // Không phân biệt "sai email" và "sai mật khẩu" để tránh dò tài khoản.
      setError(
        signInError.status === 429
          ? "Bạn thử quá nhiều lần. Vui lòng đợi 1 phút rồi thử lại."
          : signInError.status === 403
            ? // Chỉ trả 403 khi mật khẩu đã đúng → không lộ email nào có tài khoản.
              "Tài khoản đã bị khoá. Liên hệ chủ quán."
            : GENERIC_ERROR,
      );
      return;
    }

    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium text-stone-800">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-base shadow-xs transition-colors hover:border-stone-400 focus:border-red-700 focus:outline-none focus:ring-3 focus:ring-red-700/15"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium text-stone-800">
          Mật khẩu
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-base shadow-xs transition-colors hover:border-stone-400 focus:border-red-700 focus:outline-none focus:ring-3 focus:ring-red-700/15"
        />
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-800">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 w-full rounded-lg bg-red-700 px-4 font-semibold text-white shadow-sm transition-colors hover:bg-red-800 active:bg-red-900 disabled:opacity-60"
      >
        {pending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
}
