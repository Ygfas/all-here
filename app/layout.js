import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-jakarta",
});

export const metadata = {
  title: "All Three — baca bahan, hitung data, jaga tenggat",
  description:
    "Tanya tumpukan PDF kuliahmu, hitung uji statistik dari CSV di browser, dan ubah chat penuh tenggat jadi kalender.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className={`${jakarta.variable} min-h-screen antialiased`}>{children}</body>
    </html>
  );
}
