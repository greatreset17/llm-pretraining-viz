"use client";

import React, { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { STEPS } from "./stepsData";
import { MathText } from "./TeX";
import { ThemeCtx, ThemeName } from "./theme";

const THEME_KEY = "llm-pretrain-theme";

export default function Walkthrough() {
    const [idx, setIdx] = useState(0);
    const [theme, setTheme] = useState<ThemeName>("dark");
    const step = STEPS[idx];

    const go = useCallback((next: number) => {
        setIdx(Math.max(0, Math.min(STEPS.length - 1, next)));
    }, []);

    useEffect(() => {
        const saved = localStorage.getItem(THEME_KEY);
        if (saved === "light" || saved === "dark") setTheme(saved);
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark");
        document.documentElement.style.colorScheme = theme;
        localStorage.setItem(THEME_KEY, theme);
    }, [theme]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight" || e.key === " ") go(idx + 1);
            if (e.key === "ArrowLeft") go(idx - 1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [idx, go]);

    return (
        <ThemeCtx.Provider value={theme}>
            <div className="h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0b1020] dark:text-slate-200">
                {/* ヘッダー */}
                <header className="flex items-center gap-4 px-6 py-3 border-b border-slate-200 bg-white/80 dark:border-slate-700/60 dark:bg-slate-900/60">
                    <h1 className="text-lg font-bold tracking-wide">LLM 事前学習の可視化</h1>
                    <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                        次トークン予測から損失曲線まで、事前学習パイプラインをステップで学ぶ
                    </span>
                    <div className="ml-auto flex items-center gap-3">
                        <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:inline">← / → キーで移動</span>
                        <button
                            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                            className="px-2.5 py-1.5 rounded-lg text-sm border border-slate-300 hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800 transition-colors"
                            title={theme === "dark" ? "ライトモードに切り替え" : "ダークモードに切り替え"}
                            aria-label="テーマ切り替え"
                        >
                            {theme === "dark" ? "☀️" : "🌙"}
                        </button>
                    </div>
                </header>

                {/* ステップナビ */}
                <nav className="flex gap-1 px-4 py-2 overflow-x-auto border-b border-slate-200 bg-white/60 dark:border-slate-800 dark:bg-slate-900/40">
                    {STEPS.map((s, i) => (
                        <button
                            key={s.id}
                            onClick={() => go(i)}
                            className={clsx(
                                "px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors",
                                i === idx
                                    ? "bg-blue-600 text-white font-semibold"
                                    : i < idx
                                        ? "bg-slate-200 text-slate-600 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                        : "bg-slate-100 text-slate-400 hover:bg-slate-200 dark:bg-slate-800/50 dark:text-slate-500 dark:hover:bg-slate-700/70"
                            )}
                        >
                            {s.short}
                        </button>
                    ))}
                </nav>

                {/* 本体 */}
                <main className="flex-1 flex flex-col lg:flex-row min-h-0">
                    {/* 解説パネル */}
                    <aside className="lg:w-[420px] shrink-0 order-last lg:order-first border-t lg:border-t-0 lg:border-r border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50 overflow-y-auto">
                        <div key={step.id} className="p-6 step-enter">
                            <div className="text-xs text-blue-600 dark:text-blue-400 font-semibold mb-1">
                                ステップ {idx + 1} / {STEPS.length}
                            </div>
                            <h2 className="text-xl font-bold mb-4">{step.title}</h2>
                            {step.paragraphs.map((p, i) => (
                                <p key={i} className="text-sm leading-7 text-slate-700 dark:text-slate-300 mb-4"><MathText text={p} /></p>
                            ))}
                            {step.points && (
                                <div className="mt-5 rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/60 p-4">
                                    <div className="text-xs font-bold text-amber-600 dark:text-amber-400 mb-2">ポイント</div>
                                    <ul className="space-y-2">
                                        {step.points.map((pt, i) => (
                                            <li key={i} className="text-[13px] leading-6 text-slate-700 dark:text-slate-300 pl-4 relative">
                                                <span className="absolute left-0 text-amber-500 dark:text-amber-400">•</span>
                                                <MathText text={pt} />
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            <div className="flex gap-3 mt-8">
                                <button
                                    onClick={() => go(idx - 1)}
                                    disabled={idx === 0}
                                    className="flex-1 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                    ← 前へ
                                </button>
                                <button
                                    onClick={() => go(idx + 1)}
                                    disabled={idx === STEPS.length - 1}
                                    className="flex-1 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                    次へ →
                                </button>
                            </div>
                        </div>
                    </aside>

                    {/* ビジュアル */}
                    <section className="flex-1 min-h-[45vh] lg:min-h-0 p-4 flex items-center justify-center bg-white dark:bg-[#0b1020]">
                        <div key={step.id} className="w-full h-full max-w-5xl step-enter">
                            <step.Visual />
                        </div>
                    </section>
                </main>
            </div>
        </ThemeCtx.Provider>
    );
}
