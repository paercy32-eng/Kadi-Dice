import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: '--font-inter' });
const playfair = Playfair_Display({ subsets: ["latin"], variable: '--font-playfair' });

export const metadata: Metadata = {
  title: "Kadi & Dice",
  description: "Play Matatu and Ludo to win real cash.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body 
        className={`${inter.variable} ${playfair.variable}`}
        style={{ 
          backgroundColor: '#0d0b14', 
          color: '#fff', 
          margin: 0, 
          padding: 0, 
          minHeight: '100vh'
        }}
      >
        {children}
      </body>
    </html>
  );
}