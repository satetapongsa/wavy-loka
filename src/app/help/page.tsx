export default function HelpPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">ศูนย์ช่วยเหลือ (Help Center)</h1>
      <div className="space-y-4">
        {[
          {
            q: "เหตุใดบางที่พักจึงไม่แสดงราคาหรือห้องว่างแบบเรียลไทม์?",
            a: "WAVYLOKA ยึดหลัก Strict Data Integrity หากแหล่งข้อมูลต้นทาง (เช่น OpenStreetMap) หรือพาร์ตเนอร์ยังไม่ได้เชื่อมต่อราคาสด ระบบจะแจ้งอย่างตรงไปตรงมาและเชื่อมต่อไปยังเว็บไซต์ต้นทางแทนการคาดเดาตัวเลข",
          },
          {
            q: "ระยะทางเส้นตรง ต่างจากระยะทางตามเส้นทางจริงอย่างไร?",
            a: "ระยะทางเส้นตรง (Straight-Line) วัดจากพิกัดถึงพิกัดโดยตรงเพื่อการคัดกรองเบื้องต้น ส่วนหน้าวางแผนเส้นทาง (Route Planner) จะใช้ข้อมูลโครงข่ายถนน OSRM และโครงข่ายรถไฟฟ้าเพื่อคำนวณระยะทางและเวลาเดินทางจริง",
          },
          {
            q: "เจ้าของหอพัก/อพาร์ตเมนต์สามารถลงประกาศได้อย่างไร?",
            a: "สมัครสมาชิกโดยเลือกประเภทบัญชี 'เจ้าของที่พัก / ผู้ประกอบการ' จากนั้นเข้าสู่เมนู 'ลงประกาศที่พัก' เพื่อกรอกรายละเอียด ปักหมุดแผนที่ และส่งตรวจสอบได้ทันที",
          },
        ].map((faq) => (
          <div key={faq.q} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1.5">
            <h2 className="font-bold text-slate-900 text-sm">{faq.q}</h2>
            <p className="text-xs leading-relaxed text-slate-600">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
