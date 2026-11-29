// Content of the camp overview page's own sections (spec #140): the lead and opening poster
// (Opening), the page's og:image, the three activities (Activities). Text from impact report
// ch. 05.1, without "hàng đầu" and the cost clause; photos from the camp archive's albums,
// captioned with who, doing what and which camp year.
import type { ImageMetadata } from "astro";
import shareImage from "../../assets/camp-archive/2018/02-buoi-hoc-dai-so-tuyen-tinh/anh-05.jpg";
import posterImage from "../../assets/camp-archive/2026/poster.jpg";
import lessonImage from "../../assets/camp-archive/2018/04-ben-trong-lop-hoc/anh-02.jpg";
import talkImage from "../../assets/camp-archive/2019/04-giao-luu-ly-quoc-ngoc/anh-05.jpg";
import projectImage from "../../assets/camp-archive/2019/07-chuan-bi-thuyet-trinh/anh-03.jpg";

export interface CaptionedPhoto {
  image: ImageMetadata;
  alt: string;
  caption: string;
}

/** Report ch. 05.1, "Mục tiêu", its first sentence. Also the page's meta description. */
export const lead =
  "Trại hè PiMA là chương trình trại hè học thuật về Toán học và ứng dụng, tổ chức trong 8–10 ngày dưới hình thức học tập và sinh hoạt tập trung, dành cho học sinh THPT trên toàn quốc.";

/** The opening's picture: the 2026 call-for-applicants poster, shown whole. */
export const openingPhoto: CaptionedPhoto = {
  image: posterImage,
  alt: "Poster tuyển sinh Trại hè PiMA 2026, chủ đề Toán học trong Trí tuệ Nhân tạo",
  caption: "Poster tuyển sinh Trại hè PiMA 2026.",
};

/**
 * The page's og:image: a landscape camp photo, since a link preview crops to about 1.91:1
 * and would cut the portrait poster's text. A class at the 2018 camp's linear algebra lesson.
 */
export { shareImage };

export interface Activity {
  title: string;
  text: string;
  photo: CaptionedPhoto;
}

/** Report ch. 05.1, "Các hoạt động chính", in the report's order. */
export const activities: Activity[] = [
  {
    title: "Các buổi học lý thuyết và kỹ năng lập trình",
    text: "Học sinh học nền tảng toán học bậc đại học: đại số tuyến tính, tối ưu hóa, giải tích, xác suất thống kê, cùng các mô hình toán học, thuật toán và ứng dụng thực tiễn. Đội ngũ hướng dẫn là nghiên cứu sinh, học viên cao học, cử nhân và sinh viên xuất sắc từ các trường đại học trên thế giới.",
    photo: {
      image: lessonImage,
      alt: "Trại sinh giải bài trên bảng trắng kín công thức",
      caption: "Trại sinh giải bài trên bảng, Trại hè PiMA 2018.",
    },
  },
  {
    title: "Tham quan công ty công nghệ và tọa đàm với diễn giả khách mời",
    text: "Diễn giả khách mời chia sẻ thực tiễn về Toán học trong nghiên cứu và các lĩnh vực nghề nghiệp, cùng những cơ hội và thách thức trên hành trình học thuật và sự nghiệp STEM. Học sinh có thêm định hướng cho con đường học tập và nghề nghiệp.",
    photo: {
      image: talkImage,
      alt: "PGS. TS. Lý Quốc Ngọc cầm micro nói chuyện với trại sinh",
      caption: "PGS. TS. Lý Quốc Ngọc giao lưu với trại sinh, Trại hè PiMA 2019.",
    },
  },
  {
    title: "Làm dự án nghiên cứu theo nhóm",
    text: "Trại sinh làm dự án nhóm, áp dụng kiến thức đã học để nghiên cứu và giải quyết các bài toán thực tế. Qua đó, học sinh rèn luyện kỹ năng nghiên cứu, làm việc nhóm, quản lý thời gian, viết báo cáo và trình bày ý tưởng.",
    photo: {
      image: projectImage,
      alt: "Một nhóm trại sinh chuẩn bị bài thuyết trình trên máy tính",
      caption: "Một nhóm trại sinh chuẩn bị thuyết trình dự án, Trại hè PiMA 2019.",
    },
  },
];
