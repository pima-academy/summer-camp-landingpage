// Content of the `TalentNetwork` section: the cleared figures of the map's Notes (#118, as of
// October 2026) and report ch. 07 (text only, no names of people; GLOSSARY.md, "Talent network").

export const source = "Số liệu tháng 10/2026.";

/** The headline figure, beside "250+". */
export const headline = {
  value: "250+",
  text: "cựu trại sinh, mentor và thành viên ban tổ chức, đang sống tại 11 quốc gia.",
};

/**
 * Where members study and work, names only, no logos: 14 universities and institutes grouped by
 * region, then 8 companies.
 */
export const universities = [
  { region: "Mỹ", names: ["MIT", "Yale", "UCLA", "UC Irvine", "UIUC", "Brown", "Rutgers", "Northeastern"] },
  { region: "Châu Á", names: ["CUHK", "KAIST", "NTU"] },
  { region: "Châu Âu", names: ["Viện Max Planck", "ĐH Paris Cité"] },
  { region: "Việt Nam", names: ["ĐH Khoa học Tự nhiên, ĐHQG-HCM"] },
];

export const companies = [
  "Meta",
  "Netflix",
  "Amazon",
  "WorldQuant",
  "LINE Vietnam",
  "KMS Technology",
  "Pendle",
  "Hamming AI",
];

/** The first one is the featured, larger tile. */
export const achievements = [
  { value: "8", label: "huy chương Olympic Toán học Quốc tế (IMO)" },
  { value: "17", label: "giải Học sinh giỏi Quốc gia" },
  { value: "5", label: "thủ khoa tốt nghiệp đại học" },
  { value: "1", label: "quán quân Đường lên đỉnh Olympia" },
  { value: "1", label: "huy chương Olympic Tin học châu Á (APIO)" },
];

/** The two ch. 07 paragraphs: the mentors, then the members helping each other. */
export const paragraphs = [
  "Đội ngũ hướng dẫn kết nối, hướng dẫn và đồng hành cùng các thế hệ trại sinh tiếp theo. Mentor bảo đảm chất lượng chuyên môn và mở ra cơ hội kết nối nghề nghiệp cho các bạn trẻ. Phần lớn mentor đã hoặc đang theo học các chương trình cao học và nghiên cứu sinh thuộc lĩnh vực STEM.",
  "Các thành viên hỗ trợ nhau trong học tập, nghiên cứu, cơ hội nghề nghiệp và học bổng du học: hướng dẫn hoàn thiện hồ sơ xin học bổng, viết thư giới thiệu cho các chương trình nghiên cứu và thực tập, giới thiệu phỏng vấn tại các công ty.",
];

/** The community's other figures, beside the paragraphs. */
export const community = [
  { value: "500+", label: "học viên Math Modeling", detail: "400+ trên Discord của PiMA Academy" },
  { value: "16.000+", label: "người theo dõi", detail: "trang Facebook của PiMA Academy" },
];
