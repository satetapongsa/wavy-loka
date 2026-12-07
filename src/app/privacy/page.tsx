export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-6 text-sm leading-relaxed text-slate-700">
      <h1 className="text-2xl font-extrabold text-slate-900">นโยบายความเป็นส่วนตัว (PDPA) — WAVYLOKA</h1>
      <section className="space-y-2">
        <h2 className="font-bold text-slate-900">1. การเก็บรวบรวมและใช้ข้อมูลตำแหน่งปัจจุบัน (Location Intelligence)</h2>
        <p>
          WAVYLOKA จะเข้าถึงพิกัดตำแหน่งของคุณผ่าน Browser Geolocation API เฉพาะเมื่อคุณกดยินยอมเท่านั้น
          พิกัดจะถูกใช้เพื่อคำนวณระยะทางไปยังที่พัก สถานีรถไฟฟ้า และวางแผนเส้นทางเดินทางเท่านั้น
          เราไม่เปิดเผยตำแหน่งของคุณต่อเจ้าของที่พักหรือบุคคลภายนอกโดยไม่ได้รับอนุญาต และคุณสามารถลบประวัติตำแหน่งได้ตลอดเวลาในหน้าโปรไฟล์
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-bold text-slate-900">2. ข้อมูลบัญชีผู้ใช้งานและความปลอดภัย</h2>
        <p>
          รหัสผ่านของผู้ใช้งานถูกเข้ารหัสด้วย bcrypt (One-Way Hash) และเซสชันถูกจัดการผ่าน HTTP-Only Secure Cookie
          ผู้ใช้งานมีสิทธิ์เข้าถึง แก้ไข และขอลบข้อมูลส่วนบุคคลตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล (PDPA)
        </p>
      </section>
    </div>
  );
}
