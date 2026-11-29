// Content of the `Milestone` section: report ch. 04 in full, the 2026 camp (camp archive) and
// the SCUDEM results of 2024 and 2025 (the cleared list of the map's Notes, #118; no month).

export interface Milestone {
  /** Month as "Tháng 8"; none for a result known only by year. */
  month?: string;
  text: string;
  /** A workshop's or course's topic: the Vietnamese name in bold italic (docs/brand.md's
   * timeline rule), the English one on its own line under it. */
  topic?: { vi: string; en: string };
  /** A camp: its camp year, whose topic (from the camp archive) is shown as `topic` is. */
  camp?: number;
}

export interface MilestoneYear {
  year: string;
  entries: Milestone[];
}

/** Oldest first; one column per year. */
export const milestoneYears: MilestoneYear[] = [
  { year: "2016", entries: [{ month: "Tháng 8", text: "PiMA được thành lập và tổ chức trại hè đầu tiên:", camp: 2016 }] },
  { year: "2017", entries: [{ month: "Tháng 8", text: "Trại hè lần thứ hai:", camp: 2017 }] },
  {
    year: "2018",
    entries: [
      { month: "Tháng 2", text: "Workshop đầu tiên:", topic: { vi: "Tối ưu hóa", en: "Optimization" } },
      { month: "Tháng 8", text: "Trại hè lần thứ ba:", camp: 2018 },
    ],
  },
  {
    year: "2019",
    entries: [
      { month: "Tháng 8", text: "Trại hè lần thứ tư:", camp: 2019 },
      { month: "Tháng 8", text: "PiMA lần đầu xuất hiện trên sóng Đài Truyền hình TP.HCM." },
    ],
  },
  { year: "2021", entries: [{ month: "Tháng 7", text: "Trại hè lần thứ năm:", camp: 2021 }] },
  { year: "2023", entries: [{ month: "Tháng 7", text: "Trại hè lần thứ sáu:", camp: 2023 }] },
  {
    year: "2024",
    entries: [
      { month: "Tháng 7", text: "Trại hè lần thứ bảy:", camp: 2024 },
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
  { year: "2026", entries: [{ month: "Tháng 8", text: "Trại hè 2026 tại TP.HCM:", camp: 2026 }] },
];
