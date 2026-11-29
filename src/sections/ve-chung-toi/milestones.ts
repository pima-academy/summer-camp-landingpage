// Content of the `Milestone` section: report ch. 04 in full, the 2026 camp (camp archive) and
// the SCUDEM results of 2024 and 2025 (the cleared list of the map's Notes, #118; no month).

export interface Milestone {
  /** Month as "Tháng 8"; none for a result known only by year. */
  month?: string;
  text: string;
  /** The camp's or course's topic: the Vietnamese name in bold italic (docs/brand.md's timeline
   * rule), the English one on its own line under it. */
  topic?: { vi: string; en: string };
}

export interface MilestoneYear {
  year: string;
  entries: Milestone[];
}

/** Oldest first; one column per year. */
export const milestoneYears: MilestoneYear[] = [
  { year: "2016", entries: [{ month: "Tháng 8", text: "PiMA được thành lập và tổ chức trại hè đầu tiên:", topic: { vi: "Toán mô hình", en: "Mathematical Modeling" } }] },
  { year: "2017", entries: [{ month: "Tháng 8", text: "Trại hè lần thứ hai:", topic: { vi: "Các mô hình toán đa lĩnh vực", en: "Mathematical and Multidisciplinary Models" } }] },
  {
    year: "2018",
    entries: [
      { month: "Tháng 2", text: "Workshop đầu tiên:", topic: { vi: "Tối ưu hóa", en: "Optimization" } },
      { month: "Tháng 8", text: "Trại hè lần thứ ba:", topic: { vi: "Toán học trong Học máy", en: "The Mathematics of Machine Learning" } },
    ],
  },
  {
    year: "2019",
    entries: [
      { month: "Tháng 8", text: "Trại hè lần thứ tư:", topic: { vi: "Toán học trong Học sâu", en: "The Mathematics of Deep Learning" } },
      { month: "Tháng 8", text: "PiMA lần đầu xuất hiện trên sóng Đài Truyền hình TP.HCM." },
    ],
  },
  { year: "2021", entries: [{ month: "Tháng 7", text: "Trại hè lần thứ năm:", topic: { vi: "Toán học trong Khoa học Dữ liệu", en: "The Mathematics of Data Science" } }] },
  { year: "2023", entries: [{ month: "Tháng 7", text: "Trại hè lần thứ sáu:", topic: { vi: "Toán học và Ứng dụng trong Tin Sinh học", en: "Applied Mathematics in Bioinformatics" } }] },
  {
    year: "2024",
    entries: [
      { month: "Tháng 7", text: "Trại hè lần thứ bảy:", topic: { vi: "Quy hoạch Tuyến tính", en: "Linear Programming" } },
      { month: "Tháng 10", text: "Podcast đầu tiên: Thành công ở các cuộc thi toán và con đường tương lai." },
      { month: "Tháng 11", text: "Khóa học trực tuyến đầu tiên:", topic: { vi: "Toán mô hình", en: "Mathematical Modeling" } },
      { text: "Một đội PiMA dự thi mô hình toán học quốc tế SCUDEM và đạt 1 giải Outstanding." },
    ],
  },
  {
    year: "2025",
    entries: [
      { month: "Tháng 1", text: "Công ty Cổ phần PiMA Academy được thành lập." },
      { month: "Tháng 8", text: "Lần đầu tổ chức trại hè ở cả TP.HCM và Hà Nội." },
      { text: "Năm đội PiMA Academy dự thi SCUDEM, đạt 2 giải Outstanding và 3 giải Meritorious." },
    ],
  },
  { year: "2026", entries: [{ month: "Tháng 8", text: "Trại hè 2026 tại TP.HCM:", topic: { vi: "Toán học trong Trí tuệ Nhân tạo", en: "Mathematics in Artificial Intelligence" } }] },
];
