import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/umpan.jsx";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-jakarta",
});

export const metadata = {
  title: "All Three — baca bahan, hitung data, jaga tenggat",
  description:
    "Workspace skripsi tanpa akun untuk semua jurusan: berkas PDF, kutipan, naskah, uji kritis, statistik CSV di browser, laporan magang/PKL, R&D, dan tenggat.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className={`${jakarta.variable} min-h-screen antialiased`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
