"use client";

import { useLayoutEffect } from "react";

/**
 * Báo cho thanh đầu trang biết ảnh lớn trang chủ có đang hiện hay không. CSS tự nhận ra trang chủ bằng
 * `:has([data-hero="image"])` (đúng cả khi chưa có JS), nhưng khi bấm link sang trang khác Next chỉ *ẩn* trang chủ
 * (vẫn nằm trong DOM) → thanh cứ trong suốt và đè lên nội dung trang mới. React chạy cleanup cả khi trang bị ẩn →
 * đặt `data-hero-away` trên <html>; quay lại trang chủ thì gỡ ra.
 */
export function HeroHeaderMode() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.removeAttribute("data-hero-away");
    return () => root.setAttribute("data-hero-away", "");
  }, []);
  return null;
}
