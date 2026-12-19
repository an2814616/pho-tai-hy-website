"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";

/**
 * Bản đồ chọn điểm giao (ADR 0003): nền Goong qua MapLibre, ghim quán (cố định) + ghim khách (chạm bản đồ
 * hoặc kéo ghim). Chỉ tải khi khách chọn giao tận nơi (`next/dynamic`, ssr: false) để các trang khác không nặng.
 * Khoá maptiles là khoá công khai, nhúng lúc build.
 */
const MAPTILES_KEY = process.env.NEXT_PUBLIC_GOONG_MAPTILES_KEY;
const STYLE_URL = MAPTILES_KEY ? `https://tiles.goong.io/assets/goong_map_web.json?api_key=${MAPTILES_KEY}` : null;
const BRAND = "#8e1f16";
const INK = "#1d1916";

// maplibre-gl 6 mặc định tìm worker cạnh file của chính nó – sau khi Next gộp chunk thì đường dẫn đó không tồn tại
// ("Worker failed to load"). Cho bundler xuất file worker (tự chứa, không import gì) thành tài nguyên riêng.
maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

type Point = { lat: number; lng: number };

export default function DeliveryMap({
  shop,
  point,
  onPick,
  onFail,
  label,
  shopLabel,
}: {
  shop: Point;
  point: Point | null;
  onPick: (lat: number, lng: number) => void;
  onFail: () => void;
  label: string;
  shopLabel: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const callbacks = useRef({ onPick, onFail });

  useEffect(() => {
    callbacks.current = { onPick, onFail };
  }, [onPick, onFail]);

  useEffect(() => {
    if (!container.current || !STYLE_URL) {
      callbacks.current.onFail();
      return;
    }
    let loaded = false;
    const m = new maplibregl.Map({
      container: container.current,
      style: STYLE_URL,
      center: [shop.lng, shop.lat],
      zoom: 13,
      attributionControl: { compact: true },
      cooperativeGestures: true, // điện thoại: 2 ngón để di bản đồ, 1 ngón vẫn cuộn trang
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    new maplibregl.Marker({ color: INK })
      .setLngLat([shop.lng, shop.lat])
      .setPopup(new maplibregl.Popup({ offset: 24, closeButton: false }).setText(shopLabel))
      .addTo(m);
    m.on("load", () => {
      loaded = true;
    });
    m.on("error", () => {
      if (!loaded) callbacks.current.onFail();
    });
    m.on("click", (event) => callbacks.current.onPick(event.lngLat.lat, event.lngLat.lng));
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      marker.current = null;
    };
  }, [shop.lat, shop.lng, shopLabel]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!point) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) {
      const pin = new maplibregl.Marker({ color: BRAND, draggable: true }).setLngLat([point.lng, point.lat]).addTo(m);
      pin.on("dragend", () => {
        const at = pin.getLngLat();
        callbacks.current.onPick(at.lat, at.lng);
      });
      marker.current = pin;
    } else {
      marker.current.setLngLat([point.lng, point.lat]);
    }
    m.easeTo({ center: [point.lng, point.lat], zoom: Math.max(m.getZoom(), 15) });
  }, [point]);

  return (
    <div
      ref={container}
      role="application"
      aria-label={label}
      data-delivery-map
      className="h-72 w-full overflow-hidden rounded-sm border border-paper/15 bg-table"
    />
  );
}
