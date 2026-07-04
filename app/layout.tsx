import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "LLM 事前学習の可視化",
    description: "大規模言語モデルの事前学習パイプラインをステップごとに解説付きで可視化する学習教材",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="ja" className="dark">
            <body>{children}</body>
        </html>
    );
}
