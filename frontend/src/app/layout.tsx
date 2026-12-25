import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Matchwise | Resume and Job Matcher",
  description:
    "Compare your resume with a job description and understand your match.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
