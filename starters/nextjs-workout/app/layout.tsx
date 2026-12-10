import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "Workout starter", description: "FitExerciseDB starter" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <Link href="/">Exercises</Link>
          <Link href="/workout">My workout</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
