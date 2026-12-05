// Rows of the `Partners` section: the partners cleared for the site (issue #130, question 5),
// each with its role and years. Current partners first, then past ones, most recent first.
// The FPT Software and ĐH Quốc tế logos come from the SC27 partnership proposal; VIASM's is the
// header logo of viasm.edu.vn (the impact report's copy is cropped). The white of VIASM's and of
// FPT Software's is made transparent, since the section is not white.
import type { ImageMetadata } from "astro";
import bioturing from "../assets/images/partner-logo-03.png";
import fptSoftware from "../assets/images/partner-logo-fpt-software.png";
import hcmiu from "../assets/images/partner-logo-hcmiu.png";
import viasm from "../assets/images/partner-logo-viasm.png";
import hcmus from "../assets/images/partner-logo-05.png";

export interface Partner {
  logo: ImageMetadata;
  alt: string;
  name: string;
  role: string;
  years: string;
}

export const partners: Partner[] = [
  {
    logo: hcmus,
    alt: "Logo Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM",
    name: "Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM",
    role: "Bảo trợ chuyên môn và đồng tổ chức",
    years: "2017–2026",
  },
  {
    logo: bioturing,
    alt: "Logo BioTuring",
    name: "BioTuring",
    role: "Giảng dạy tại trại hè 2023, đồng hành cùng PiMA Academy",
    years: "2023–2026",
  },
  {
    logo: fptSoftware,
    alt: "Logo AI Center by FPT Software",
    name: "FPT Software",
    role: "Đón trại sinh Trại hè PiMA 2024 tại FTown 3",
    years: "2024",
  },
  {
    logo: viasm,
    alt: "Logo Viện Nghiên cứu Cao cấp về Toán (VIASM)",
    name: "Viện Nghiên cứu Cao cấp về Toán (VIASM)",
    role: "Đồng tổ chức khóa học trực tuyến Mô hình Toán học",
    years: "2024",
  },
  {
    logo: hcmiu,
    alt: "Logo Trường Đại học Quốc tế, ĐHQG-HCM",
    name: "Trường ĐH Quốc tế, ĐHQG-HCM",
    role: "Nơi tổ chức Trại hè PiMA 2017",
    years: "2017",
  },
];
