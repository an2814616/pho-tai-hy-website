import Link from "next/link";

export default function HomePage() {
  return (
    <section className="min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center p-8 text-center bg-[#fdfbf7]">
      <div className="max-w-2xl bg-white p-10 rounded-2xl shadow-sm border border-stone-200">
        <span className="inline-block px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-semibold tracking-wider uppercase mb-4">
          Hương Vị Gia Truyền
        </span>
        <h1 className="text-4xl md:text-5xl font-bold text-stone-900 tracking-tight mb-4">
          Phở Tài Hy
        </h1>
        <p className="text-stone-600 text-lg mb-8 leading-relaxed">
          Đậm đà phong vị truyền thống Hà Nội. Nước dùng thanh ngọt hầm từ xương bò tươi tuyển chọn trong 12 giờ.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/thuc-don"
            className="px-6 py-3 bg-red-700 hover:bg-red-800 text-white font-medium rounded-lg shadow transition duration-200"
          >
            Xem Thực Đơn
          </Link>
          <Link
            href="/lien-he"
            className="px-6 py-3 bg-stone-100 hover:bg-stone-200 text-stone-800 font-medium rounded-lg transition duration-200"
          >
            Liên Hệ & Chi Nhánh
          </Link>
        </div>

        <div className="mt-10 pt-6 border-t border-stone-100 grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-stone-800">100%</div>
            <div className="text-xs text-stone-500 mt-1">Bò Tươi Trong Ngày</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-stone-800">12h</div>
            <div className="text-xs text-stone-500 mt-1">Ninh Nước Dùng</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-stone-800">Gia Truyền</div>
            <div className="text-xs text-stone-500 mt-1">Công Thức Bí Truyền</div>
          </div>
        </div>
      </div>
      
      <p className="mt-8 text-xs text-stone-400">
        © 2026 Phở Tài Hy. Hệ thống Website & Quản trị CMS.
      </p>
    </section>
  );
}

