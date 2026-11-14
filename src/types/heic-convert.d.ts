// heic-convert@2 không kèm kiểu TypeScript – chỉ khai báo phần đang dùng (src/server/media/process.ts).
declare module "heic-convert" {
  type Options = { buffer: Buffer | Uint8Array | ArrayBuffer; format: "JPEG" | "PNG"; quality?: number };
  function convert(options: Options): Promise<ArrayBuffer>;
  export default convert;
}
