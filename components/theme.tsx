"use client";

import { createContext, useContext } from "react";

export type ThemeName = "dark" | "light";

/** 現在のテーマ。Walkthrough が Provider になり、図 (visuals) が配色の切り替えに使う。 */
export const ThemeCtx = createContext<ThemeName>("dark");

const DARK = {
    box: "#1e293b",        // 図中のボックス塗り
    line: "#475569",       // ボックス枠線・グレーのバー
    ink: "#e2e8f0",        // 主要テキスト
    muted: "#94a3b8",      // 補足テキスト
    faint: "#64748b",      // さらに薄いテキスト
    soft: "#cbd5e1",       // やや明るいテキスト
    chipText: "#f1f5f9",   // トークンチップの文字
    axis: "#334155",       // 軸線・セル枠
    accentFill: "#172554", // 青系の強調ボックス塗り
    redFill: "#450a0a",    // 赤系の強調ボックス塗り (逆伝播)
    greenFill: "#14532d",  // 緑系の強調ボックス塗り
    docDrop: "#7f1d1d",    // 除外された文書
    blue: "#60a5fa",
    green: "#4ade80",
    red: "#f87171",
    orange: "#fb923c",
    amber: "#fbbf24",
    indigo: "#818cf8",
};

const LIGHT: typeof DARK = {
    box: "#f1f5f9",
    line: "#94a3b8",
    ink: "#1e293b",
    muted: "#475569",
    faint: "#64748b",
    soft: "#334155",
    chipText: "#0f172a",
    axis: "#cbd5e1",
    accentFill: "#dbeafe",
    redFill: "#fee2e2",
    greenFill: "#dcfce7",
    docDrop: "#fecaca",
    blue: "#2563eb",
    green: "#16a34a",
    red: "#dc2626",
    orange: "#ea580c",
    amber: "#d97706",
    indigo: "#6366f1",
};

export type Palette = typeof DARK;

export function usePalette(): Palette {
    return useContext(ThemeCtx) === "dark" ? DARK : LIGHT;
}
