"use client";

import React, { useContext, useEffect, useRef, useState } from "react";
import { useTime } from "@/lib/useTime";
import { TeX } from "./TeX";
import { usePalette } from "./theme";

/* ---------- 共通ヘルパー ---------- */

export const TOKEN_COLORS = ["#60a5fa", "#f472b6", "#34d399", "#fbbf24", "#a78bfa", "#f87171", "#22d3ee", "#fb923c"];

/** 決定的な疑似乱数 (SSR とクライアントで一致させるため Math.random は使わない) */
function rand(i: number): number {
    const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
}

function fmt(n: number): string {
    return Math.floor(n).toLocaleString("ja-JP");
}

const SVG_W = 900;
const SVG_H = 520;

/** Frame の実表示スケール (表示px / viewBox座標)。数式オーバーレイの位置合わせに使う。 */
const ScaleCtx = React.createContext(1);

/**
 * SVG の上に重ねる KaTeX 数式。foreignObject はブラウザによって
 * viewBox の拡縮が適用されず位置がずれるため、HTML オーバーレイで描画する。
 * 座標 (x, y, w, h) は viewBox 座標系で指定する。
 */
function TexIn({ x, y, w, h, math, color, fontSize = 18 }: {
    x: number; y: number; w: number; h: number; math: string; color?: string; fontSize?: number;
}) {
    const s = useContext(ScaleCtx);
    const P = usePalette();
    return (
        <div style={{
            position: "absolute", left: x * s, top: y * s, width: w * s, height: h * s,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: color ?? P.ink, fontSize: fontSize * s,
        }}>
            <TeX math={math} />
        </div>
    );
}

function Frame({ children, overlay }: { children: React.ReactNode; overlay?: React.ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(0);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const update = () => {
            const r = el.getBoundingClientRect();
            setScale(Math.min(r.width / SVG_W, r.height / SVG_H));
        };
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    return (
        <div ref={ref} className="w-full h-full flex items-center justify-center">
            <div className="relative" style={{ width: SVG_W * scale, height: SVG_H * scale }}>
                <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} width="100%" height="100%">
                    {children}
                </svg>
                {overlay && scale > 0 && (
                    <ScaleCtx.Provider value={scale}>
                        <div className="absolute inset-0 pointer-events-none">{overlay}</div>
                    </ScaleCtx.Provider>
                )}
            </div>
        </div>
    );
}

function Box(props: {
    x: number; y: number; w: number; h: number;
    label?: string; sub?: string; fill?: string; stroke?: string;
    labelFill?: string; rx?: number; fontSize?: number;
}) {
    const P = usePalette();
    const { x, y, w, h, label, sub, rx = 10, fontSize = 16 } = props;
    const fill = props.fill ?? P.box;
    const stroke = props.stroke ?? P.line;
    const labelFill = props.labelFill ?? P.ink;
    return (
        <g>
            <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={stroke} strokeWidth={1.5} />
            {label && (
                <text x={x + w / 2} y={y + h / 2 + (sub ? -6 : 0)} textAnchor="middle" dominantBaseline="middle"
                    fill={labelFill} fontSize={fontSize} fontWeight={600}>{label}</text>
            )}
            {sub && (
                <text x={x + w / 2} y={y + h / 2 + 16} textAnchor="middle" dominantBaseline="middle"
                    fill={P.muted} fontSize={12}>{sub}</text>
            )}
        </g>
    );
}

function Arrow({ x1, y1, x2, y2, color }: { x1: number; y1: number; x2: number; y2: number; color?: string }) {
    const P = usePalette();
    const c = color ?? P.faint;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const ah = 9;
    return (
        <g>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={2} />
            <polygon
                points={`${x2},${y2} ${x2 - ah * Math.cos(angle - 0.45)},${y2 - ah * Math.sin(angle - 0.45)} ${x2 - ah * Math.cos(angle + 0.45)},${y2 - ah * Math.sin(angle + 0.45)}`}
                fill={c}
            />
        </g>
    );
}

function TokenChip({ x, y, text, id, color, w = 74 }: { x: number; y: number; text: string; id?: number; color: string; w?: number }) {
    const P = usePalette();
    return (
        <g>
            <rect x={x} y={y} width={w} height={40} rx={8} fill={color} opacity={0.18} stroke={color} strokeWidth={1.5} />
            <text x={x + w / 2} y={y + (id !== undefined ? 16 : 21)} textAnchor="middle" dominantBaseline="middle" fill={P.chipText} fontSize={15} fontWeight={600}>{text}</text>
            {id !== undefined && (
                <text x={x + w / 2} y={y + 31} textAnchor="middle" dominantBaseline="middle" fill={color} fontSize={11}>{id}</text>
            )}
        </g>
    );
}

/* ---------- 1. イントロ: 次トークン予測 ---------- */

const INTRO_TOKENS = ["私", "は", "ネコ", "が", "好き"];
const INTRO_CANDS: { text: string; p: number }[] = [
    { text: "好き", p: 0.62 },
    { text: "苦手", p: 0.14 },
    { text: "欲しい", p: 0.11 },
    { text: "怖い", p: 0.06 },
    { text: "…", p: 0.07 },
];

export function IntroVisual() {
    const t = useTime();
    const P = usePalette();
    const shown = Math.min(INTRO_TOKENS.length - 1, Math.floor(t * 1.2));
    const revealed = t * 1.2 > INTRO_TOKENS.length + 1.2;
    return (
        <Frame>
            <text x={SVG_W / 2} y={50} textAnchor="middle" fill={P.muted} fontSize={16}>
                事前学習の目的はただひとつ ── 「次のトークン」を予測すること
            </text>
            {INTRO_TOKENS.map((tok, i) => {
                const isTarget = i === INTRO_TOKENS.length - 1;
                const visible = i <= shown || (isTarget && revealed);
                if (isTarget && !revealed) {
                    return (
                        <g key={i} opacity={0.9}>
                            <rect x={140 + i * 96} y={120} width={74} height={40} rx={8} fill="none" stroke={P.faint} strokeWidth={1.5} strokeDasharray="5 4" />
                            <text x={140 + i * 96 + 37} y={141} textAnchor="middle" dominantBaseline="middle" fill={P.faint} fontSize={16}>?</text>
                        </g>
                    );
                }
                return visible ? (
                    <TokenChip key={i} x={140 + i * 96} y={120} text={tok} color={TOKEN_COLORS[i % TOKEN_COLORS.length]} />
                ) : null;
            })}

            <Arrow x1={SVG_W / 2} y1={185} x2={SVG_W / 2} y2={225} />
            <Box x={SVG_W / 2 - 130} y={230} w={260} h={64} label="言語モデル" sub="数十億〜数兆個のパラメータ" fill={P.accentFill} stroke="#3b82f6" />
            <Arrow x1={SVG_W / 2} y1={298} x2={SVG_W / 2} y2={330} />

            <text x={SVG_W / 2} y={352} textAnchor="middle" fill={P.muted} fontSize={14}>次に来るトークンの確率分布</text>
            {INTRO_CANDS.map((c, i) => {
                const barMax = 300;
                const w = c.p * barMax * Math.min(1, Math.max(0, t - 1 - i * 0.15));
                const y = 375 + i * 27;
                const hl = c.text === "好き";
                return (
                    <g key={i}>
                        <text x={SVG_W / 2 - 170} y={y + 12} textAnchor="end" fill={hl ? P.green : P.soft} fontSize={14} fontWeight={hl ? 700 : 400}>{c.text}</text>
                        <rect x={SVG_W / 2 - 155} y={y} width={Math.max(0, w)} height={17} rx={4} fill={hl ? P.green : P.line} opacity={hl ? 0.9 : 0.7} />
                        <text x={SVG_W / 2 - 148 + Math.max(0, w)} y={y + 12} fill={P.muted} fontSize={12}>{(c.p * 100).toFixed(0)}%</text>
                    </g>
                );
            })}
        </Frame>
    );
}

/* ---------- 2. データ収集 ---------- */

const SOURCES = [
    { label: "Web ページ", sub: "Common Crawl など", color: "#60a5fa" },
    { label: "書籍・論文", sub: "長文・高品質", color: "#f472b6" },
    { label: "ソースコード", sub: "GitHub など", color: "#34d399" },
    { label: "百科事典・対話", sub: "Wikipedia など", color: "#fbbf24" },
];

export function DataVisual() {
    const t = useTime();
    const P = usePalette();
    return (
        <Frame>
            {SOURCES.map((s, i) => {
                const y = 70 + i * 105;
                return (
                    <g key={i}>
                        <Box x={60} y={y} w={200} h={70} label={s.label} sub={s.sub} stroke={s.color} />
                        {/* 流れるトークン粒 */}
                        {[0, 1, 2, 3].map(j => {
                            const phase = (t * 0.35 + j * 0.25 + rand(i * 7 + j) * 0.2) % 1;
                            const x0 = 260, y0 = y + 35;
                            const x1 = 600, y1 = 250;
                            const px = x0 + (x1 - x0) * phase;
                            const py = y0 + (y1 - y0) * phase * phase; // ゆるいカーブ
                            return <circle key={j} cx={px} cy={py} r={4.5} fill={s.color} opacity={0.4 + 0.6 * Math.sin(phase * Math.PI)} />;
                        })}
                    </g>
                );
            })}

            {/* コーパス(円筒) */}
            <g>
                <ellipse cx={710} cy={150} rx={110} ry={28} fill={P.box} stroke={P.indigo} strokeWidth={1.5} />
                <rect x={600} y={150} width={220} height={210} fill={P.box} stroke="none" />
                <line x1={600} y1={150} x2={600} y2={360} stroke={P.indigo} strokeWidth={1.5} />
                <line x1={820} y1={150} x2={820} y2={360} stroke={P.indigo} strokeWidth={1.5} />
                <ellipse cx={710} cy={360} rx={110} ry={28} fill={P.box} stroke={P.indigo} strokeWidth={1.5} />
                <text x={710} y={245} textAnchor="middle" fill={P.ink} fontSize={18} fontWeight={700}>学習コーパス</text>
                <text x={710} y={275} textAnchor="middle" fill={P.indigo} fontSize={15}>
                    {fmt(Math.min(15, t * 1.1) * 1000)} 億トークン
                </text>
                <text x={710} y={300} textAnchor="middle" fill={P.faint} fontSize={12}>(最先端モデルは数兆〜数十兆)</text>
            </g>

            <text x={SVG_W / 2} y={470} textAnchor="middle" fill={P.muted} fontSize={14}>
                多様なソースからテキストを収集し、巨大なコーパス(文書集合)を作る
            </text>
        </Frame>
    );
}

/* ---------- 3. クリーニング ---------- */

const FILTERS = [
    { x: 300, label: "重複除去", color: "#f87171" },
    { x: 470, label: "品質フィルタ", color: "#fbbf24" },
    { x: 640, label: "有害コンテンツ除去", color: "#a78bfa" },
];

export function CleanVisual() {
    const t = useTime();
    const P = usePalette();
    const docs = 10;
    return (
        <Frame>
            <text x={SVG_W / 2} y={50} textAnchor="middle" fill={P.muted} fontSize={16}>
                生データはノイズだらけ ── フィルタを通り抜けた文書だけが学習に使われる
            </text>

            {/* フィルタゲート */}
            {FILTERS.map((f, i) => (
                <g key={i}>
                    <rect x={f.x} y={110} width={14} height={300} rx={7} fill={f.color} opacity={0.25} stroke={f.color} />
                    <text x={f.x + 7} y={95} textAnchor="middle" fill={f.color} fontSize={13} fontWeight={600}>{f.label}</text>
                </g>
            ))}

            {/* 文書 */}
            {Array.from({ length: docs }).map((_, i) => {
                const speed = 90 + rand(i) * 30;
                const total = (t * speed + i * 110) % 1100;
                const x = -60 + total;
                const laneY = 140 + (i % 5) * 55;
                // どのフィルタで落ちるか (rand で決定的に)
                const dropAt = rand(i * 3 + 1) < 0.22 ? 0 : rand(i * 5 + 2) < 0.28 ? 1 : rand(i * 7 + 3) < 0.2 ? 2 : -1;
                const dropX = dropAt >= 0 ? FILTERS[dropAt].x : Infinity;
                const dropped = x > dropX;
                const fallY = dropped ? Math.min(430, laneY + (x - dropX) * 1.2) : laneY;
                const opacity = dropped ? Math.max(0, 1 - (x - dropX) / 220) : 1;
                if (x > 950) return null;
                return (
                    <g key={i} opacity={opacity}>
                        <rect x={dropped ? dropX - 20 : x} y={fallY} width={34} height={42} rx={4}
                            fill={dropped ? P.docDrop : "#1e40af"} stroke={dropped ? "#ef4444" : "#60a5fa"} strokeWidth={1.2} />
                        {[0, 1, 2].map(l => (
                            <line key={l} x1={(dropped ? dropX - 20 : x) + 6} y1={fallY + 12 + l * 9}
                                x2={(dropped ? dropX - 20 : x) + 28} y2={fallY + 12 + l * 9}
                                stroke={dropped ? "#ef4444" : "#93c5fd"} strokeWidth={2} opacity={0.7} />
                        ))}
                    </g>
                );
            })}

            <text x={130} y={470} textAnchor="middle" fill={P.faint} fontSize={13}>生の Web データ</text>
            <text x={790} y={470} textAnchor="middle" fill={P.green} fontSize={13} fontWeight={600}>クリーンな学習データ</text>
            <Arrow x1={210} y1={465} x2={700} y2={465} color={P.axis} />
        </Frame>
    );
}

/* ---------- 4. トークン化 ---------- */

const TOKENIZE_PARTS = [
    { text: "大規模", id: 30412 },
    { text: "言語", id: 8811 },
    { text: "モデル", id: 2745 },
    { text: "を", id: 51 },
    { text: "事前", id: 12083 },
    { text: "学習", id: 4396 },
    { text: "する", id: 660 },
];

export function TokenizeVisual() {
    const t = useTime();
    const P = usePalette();
    const shown = Math.floor(t * 1.6);
    return (
        <Frame>
            <text x={SVG_W / 2} y={70} textAnchor="middle" fill={P.ink} fontSize={22} fontWeight={600}>
                「大規模言語モデルを事前学習する」
            </text>
            <text x={SVG_W / 2} y={100} textAnchor="middle" fill={P.faint} fontSize={13}>テキスト(文字列)のまま ── モデルはこのままでは扱えない</text>

            <Arrow x1={SVG_W / 2} y1={125} x2={SVG_W / 2} y2={170} />
            <Box x={SVG_W / 2 - 150} y={175} w={300} h={56} label="トークナイザ (BPE など)" sub="頻出する文字列の断片に分割" fill={P.accentFill} stroke="#3b82f6" />
            <Arrow x1={SVG_W / 2} y1={235} x2={SVG_W / 2} y2={275} />

            {TOKENIZE_PARTS.map((p, i) => {
                if (i > shown) return null;
                const totalW = TOKENIZE_PARTS.length * 96;
                const x = SVG_W / 2 - totalW / 2 + i * 96 + 10;
                return (
                    <g key={i} className="step-enter">
                        <TokenChip x={x} y={290} text={p.text} id={p.id} color={TOKEN_COLORS[i % TOKEN_COLORS.length]} w={80} />
                    </g>
                );
            })}

            <text x={SVG_W / 2} y={380} textAnchor="middle" fill={P.muted} fontSize={14}>
                各トークンは語彙表の「番号 (ID)」になる ── モデルが実際に見るのはこの数列だけ
            </text>
            <text x={SVG_W / 2} y={430} textAnchor="middle" fill={P.indigo} fontSize={17} fontFamily="monospace">
                [{TOKENIZE_PARTS.slice(0, Math.max(1, Math.min(TOKENIZE_PARTS.length, shown + 1))).map(p => p.id).join(", ")}{shown < TOKENIZE_PARTS.length - 1 ? ", …" : ""}]
            </text>
            <text x={SVG_W / 2} y={475} textAnchor="middle" fill={P.faint} fontSize={13}>
                語彙サイズはおよそ 3 万〜25 万。コーパス全体がひとつの巨大なトークン列になる
            </text>
        </Frame>
    );
}

/* ---------- 5. バッチ作成 ---------- */

export function BatchVisual() {
    const t = useTime();
    const P = usePalette();
    const B = 4, T = 8;
    const cell = 74, cellH = 46;
    const gx = 120, gy = 130;
    const ids = Array.from({ length: B * T + 1 }).map((_, i) => Math.floor(rand(i + 10) * 50000));
    const hlCol = Math.floor(t * 1.5) % T;
    return (
        <Frame>
            <text x={SVG_W / 2} y={55} textAnchor="middle" fill={P.muted} fontSize={16}>
                トークン列を固定長に切り、まとめて 1 バッチ ── 正解は「同じ行を 1 トークン先へずらしたもの」
            </text>

            <text x={gx - 18} y={gy - 22} fill={P.blue} fontSize={14} fontWeight={600}>入力 x (B×T)</text>
            {Array.from({ length: B }).map((_, r) => (
                <g key={r}>
                    <text x={gx - 30} y={gy + r * (cellH + 8) + cellH / 2 + 5} textAnchor="middle" fill={P.faint} fontSize={12}>系列{r + 1}</text>
                    {Array.from({ length: T }).map((_, c) => {
                        const hl = c === hlCol;
                        return (
                            <g key={c}>
                                <rect x={gx + c * cell} y={gy + r * (cellH + 8)} width={cell - 6} height={cellH} rx={6}
                                    fill={hl ? "#1d4ed8" : P.box} stroke={hl ? "#60a5fa" : P.axis} strokeWidth={1.5} />
                                <text x={gx + c * cell + (cell - 6) / 2} y={gy + r * (cellH + 8) + cellH / 2 + 5}
                                    textAnchor="middle" fill={hl ? "#fff" : P.muted} fontSize={13} fontFamily="monospace">
                                    {ids[r * T + c]}
                                </text>
                            </g>
                        );
                    })}
                </g>
            ))}

            {/* ターゲット行 (1行目のみ例示) */}
            <text x={gx - 18} y={gy + B * (cellH + 8) + 40} fill={P.orange} fontSize={14} fontWeight={600}>
                正解 y = 同じ行を 1 トークン先へずらしたもの(系列1の例: y[t] = x[t+1])
            </text>
            {Array.from({ length: T }).map((_, c) => {
                const hl = c === hlCol;
                return (
                    <g key={c}>
                        <rect x={gx + c * cell} y={gy + B * (cellH + 8) + 55} width={cell - 6} height={cellH} rx={6}
                            fill={hl ? "#9a3412" : P.box} stroke={hl ? "#fb923c" : P.axis} strokeWidth={1.5} />
                        <text x={gx + c * cell + (cell - 6) / 2} y={gy + B * (cellH + 8) + 55 + cellH / 2 + 5}
                            textAnchor="middle" fill={hl ? "#fff" : P.muted} fontSize={13} fontFamily="monospace">
                            {ids[c + 1]}
                        </text>
                    </g>
                );
            })}

            <text x={SVG_W / 2} y={480} textAnchor="middle" fill={P.faint} fontSize={13}>
                位置 {hlCol + 1} の入力に対する正解は、その次のトークン ── 全位置で同時に予測を学習できる
            </text>
        </Frame>
    );
}

/* ---------- 6. 順伝播 ---------- */

const LAYERS = ["埋め込み層", "Transformer 層 ×1", "Transformer 層 ×2", "…", "Transformer 層 ×N", "LM ヘッド"];

function PipelineBoxes({ pulseT, backward = false }: { pulseT: number; backward?: boolean }) {
    const P = usePalette();
    const n = LAYERS.length;
    const boxW = 240, boxH = 52, gap = 16;
    const x = 110;
    const totalH = n * boxH + (n - 1) * gap;
    const y0 = (SVG_H - totalH) / 2;
    const phase = (pulseT * 0.45) % 1.15;
    return (
        <g>
            {LAYERS.map((l, i) => {
                const y = backward ? y0 + (n - 1 - i) * (boxH + gap) : y0 + i * (boxH + gap);
                const prog = phase * n;
                const active = prog > i && prog < i + 1.6;
                const color = backward ? "#f87171" : "#60a5fa";
                return (
                    <g key={i}>
                        <Box x={x} y={y} w={boxW} h={boxH} label={l}
                            fill={active ? (backward ? P.redFill : P.accentFill) : P.box}
                            stroke={active ? color : P.line} fontSize={15} />
                        {i < n - 1 && (
                            <Arrow
                                x1={x + boxW / 2} y1={backward ? y - gap + 2 + gap : y + boxH}
                                x2={x + boxW / 2} y2={backward ? y - gap + 2 : y + boxH + gap - 2}
                                color={active ? color : P.line} />
                        )}
                    </g>
                );
            })}
        </g>
    );
}

export function ForwardVisual() {
    const t = useTime();
    const P = usePalette();
    const probs = [0.42, 0.21, 0.13, 0.09, 0.15].map((p, i) => p * (0.85 + 0.3 * Math.abs(Math.sin(t * 0.8 + i * 1.3))));
    const total = probs.reduce((a, b) => a + b, 0);
    const norm = probs.map(p => p / total);
    const cands = ["好き", "苦手", "欲しい", "怖い", "その他"];
    return (
        <Frame>
            <text x={230} y={50} textAnchor="middle" fill={P.muted} fontSize={15}>入力バッチがモデルを下向きに流れる</text>
            <PipelineBoxes pulseT={t} />

            <Arrow x1={370} y1={SVG_H / 2} x2={470} y2={SVG_H / 2} color={P.blue} />

            <text x={660} y={130} textAnchor="middle" fill={P.ink} fontSize={16} fontWeight={600}>出力: 次トークンの確率分布</text>
            <text x={660} y={155} textAnchor="middle" fill={P.faint} fontSize={12}>(バッチ内の全トークン位置ぶん一度に計算)</text>
            {norm.map((p, i) => {
                const y = 190 + i * 44;
                return (
                    <g key={i}>
                        <text x={545} y={y + 15} textAnchor="end" fill={P.soft} fontSize={14}>{cands[i]}</text>
                        <rect x={558} y={y} width={p * 500} height={22} rx={5} fill={P.blue} opacity={0.85} />
                        <text x={565 + p * 500} y={y + 15} fill={P.muted} fontSize={12}>{(p * 100).toFixed(1)}%</text>
                    </g>
                );
            })}
            <text x={660} y={445} textAnchor="middle" fill={P.faint} fontSize={13}>
                学習初期のモデルは当てずっぽう ── 分布はほぼデタラメ
            </text>
        </Frame>
    );
}

/* ---------- 7. 損失計算 ---------- */

export function LossVisual() {
    const t = useTime();
    const P = usePalette();
    const p = 0.08 + 0.04 * Math.sin(t * 0.9); // 正解トークンの予測確率
    const loss = -Math.log(p);
    const cands = [
        { text: "苦手", p: 0.31 },
        { text: "好き ✔", p, correct: true },
        { text: "怖い", p: 0.22 },
        { text: "欲しい", p: 0.18 },
        { text: "その他", p: 1 - 0.31 - p - 0.22 - 0.18 },
    ];
    return (
        <Frame overlay={
            <TexIn x={190} y={375} w={520} h={44}
                math={`L = -\\log P(\\text{正解}) = -\\log(${p.toFixed(3)}) = ${loss.toFixed(2)}`} />
        }>
            <text x={SVG_W / 2} y={55} textAnchor="middle" fill={P.muted} fontSize={16}>
                「正解トークンにどれだけ確率を割り当てたか」を測る ── 交差エントロピー損失
            </text>

            {cands.map((c, i) => {
                const y = 110 + i * 48;
                const hl = !!c.correct;
                return (
                    <g key={i}>
                        <text x={230} y={y + 16} textAnchor="end" fill={hl ? P.green : P.soft} fontSize={15} fontWeight={hl ? 700 : 400}>{c.text}</text>
                        <rect x={245} y={y} width={Math.max(2, c.p * 480)} height={24} rx={5}
                            fill={hl ? P.green : P.line} opacity={hl ? 0.95 : 0.6} />
                        <text x={252 + Math.max(2, c.p * 480)} y={y + 16} fill={P.muted} fontSize={13}>{(c.p * 100).toFixed(1)}%</text>
                    </g>
                );
            })}

            <rect x={190} y={370} width={520} height={90} rx={12} fill={P.box} stroke={P.line} />
            <text x={SVG_W / 2} y={442} textAnchor="middle" fill={P.muted} fontSize={13}>
                正解の確率が低いほど損失は大きい。P(正解) → 1 なら L → 0
            </text>

            <text x={SVG_W / 2} y={495} textAnchor="middle" fill={P.faint} fontSize={13}>
                バッチ内の全トークン位置の損失を平均したものが、この 1 ステップの損失になる
            </text>
        </Frame>
    );
}

/* ---------- 8. 逆伝播 ---------- */

export function BackpropVisual() {
    const t = useTime();
    const P = usePalette();
    return (
        <Frame overlay={
            <TexIn x={480} y={158} w={360} h={56} color={P.red} fontSize={21}
                math={"\\frac{\\partial L}{\\partial w}"} />
        }>
            <text x={230} y={50} textAnchor="middle" fill={P.red} fontSize={15} fontWeight={600}>勾配が出力側から逆向きに流れる</text>
            <PipelineBoxes pulseT={t} backward />

            <g>
                <rect x={480} y={110} width={360} height={300} rx={12} fill={P.box} stroke={P.line} />
                <text x={660} y={145} textAnchor="middle" fill={P.ink} fontSize={16} fontWeight={600}>誤差逆伝播 (バックプロパゲーション)</text>
                <text x={660} y={230} textAnchor="middle" fill={P.muted} fontSize={13}>「各パラメータ w を少し動かしたら</text>
                <text x={660} y={250} textAnchor="middle" fill={P.muted} fontSize={13}>損失 L はどれだけ変わるか」を</text>
                <text x={660} y={270} textAnchor="middle" fill={P.muted} fontSize={13}>連鎖律で全パラメータぶん一括計算する</text>
                <text x={660} y={315} textAnchor="middle" fill={P.soft} fontSize={13}>出力に近い層から入力側の層へ、</text>
                <text x={660} y={335} textAnchor="middle" fill={P.soft} fontSize={13}>「責任の割り振り」が逆向きに伝わっていく</text>
                <text x={660} y={380} textAnchor="middle" fill={P.faint} fontSize={12}>順伝播の約 2 倍の計算コストがかかる</text>
            </g>

            <text x={SVG_W / 2} y={480} textAnchor="middle" fill={P.faint} fontSize={13}>
                これで「どのパラメータを、どちら向きに、どれくらい直すべきか」が全パラメータについて分かる
            </text>
        </Frame>
    );
}

/* ---------- 9. 重み更新 ---------- */

export function UpdateVisual() {
    const t = useTime();
    const P = usePalette();
    const step = Math.floor(t * 1.2);
    const N = 6;
    // 学習率スケジュール (ウォームアップ + コサイン減衰)
    const lrCurve = Array.from({ length: 60 }).map((_, i) => {
        const x = i / 59;
        const warm = 0.08;
        const lr = x < warm ? x / warm : 0.5 * (1 + Math.cos(Math.PI * (x - warm) / (1 - warm)));
        return { x: 520 + x * 320, y: 400 - lr * 110 };
    });
    return (
        <Frame overlay={
            <TexIn x={100} y={90} w={340} h={70} fontSize={20}
                math={"w \\leftarrow w - \\eta \\cdot \\frac{\\partial L}{\\partial w}"} />
        }>
            <text x={SVG_W / 2} y={55} textAnchor="middle" fill={P.muted} fontSize={16}>
                勾配の逆方向にほんの少しだけパラメータを動かす ── これが「学習」の実体
            </text>

            <rect x={100} y={90} width={340} height={70} rx={12} fill={P.accentFill} stroke="#3b82f6" />

            {/* 重み行列 */}
            <text x={270} y={205} textAnchor="middle" fill={P.faint} fontSize={13}>重み行列の一部 (毎ステップわずかに変化)</text>
            {Array.from({ length: N }).map((_, r) =>
                Array.from({ length: N }).map((_, c) => {
                    const base = rand(r * N + c) * 2 - 1;
                    const v = base + 0.25 * Math.sin(step * 0.7 + rand(c * N + r) * 9);
                    const hue = v > 0 ? "#60a5fa" : "#f87171";
                    return (
                        <g key={`${r}-${c}`}>
                            <rect x={130 + c * 48} y={220 + r * 40} width={44} height={36} rx={5}
                                fill={hue} opacity={0.12 + Math.min(0.55, Math.abs(v) * 0.4)} stroke={P.axis} />
                            <text x={130 + c * 48 + 22} y={220 + r * 40 + 22} textAnchor="middle"
                                fill={P.ink} fontSize={10.5} fontFamily="monospace">{v.toFixed(2)}</text>
                        </g>
                    );
                })
            )}

            {/* 学習率スケジュール */}
            <text x={680} y={205} textAnchor="middle" fill={P.faint} fontSize={13}>学習率 η のスケジュール</text>
            <line x1={520} y1={400} x2={850} y2={400} stroke={P.axis} />
            <line x1={520} y1={400} x2={520} y2={250} stroke={P.axis} />
            <polyline points={lrCurve.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke={P.amber} strokeWidth={2.5} />
            <text x={560} y={245} fill={P.amber} fontSize={11}>ウォームアップ</text>
            <text x={760} y={330} fill={P.amber} fontSize={11}>コサイン減衰</text>
            <text x={685} y={420} textAnchor="middle" fill={P.faint} fontSize={11}>学習ステップ →</text>

            <text x={SVG_W / 2} y={490} textAnchor="middle" fill={P.faint} fontSize={13}>
                実際には AdamW などの最適化手法が勾配の履歴も使って更新量を調整する
            </text>
        </Frame>
    );
}

/* ---------- 10. 学習ループ ---------- */

export function LoopVisual() {
    const t = useTime();
    const P = usePalette();
    const prog = Math.min(1, t / 24); // 24秒で1周
    const n = Math.floor(prog * 240);
    const pts = Array.from({ length: n }).map((_, i) => {
        const x = i / 240;
        const base = 10.8 * Math.exp(-x * 3.2) + 2.1 + 0.9 * Math.exp(-x * 14);
        const noise = (rand(i) - 0.5) * 0.55 * (1 - x * 0.6);
        return { x: 100 + x * 700, y: 420 - ((base + noise - 1.5) / 12) * 300 };
    });
    const steps = Math.floor(prog * 1_000_000);
    const tokens = steps * 4_000_000;
    return (
        <Frame>
            <text x={SVG_W / 2} y={50} textAnchor="middle" fill={P.muted} fontSize={16}>
                「バッチ取得 → 順伝播 → 損失 → 逆伝播 → 更新」を何十万〜何百万回も繰り返す
            </text>

            {/* 損失曲線 */}
            <line x1={100} y1={420} x2={820} y2={420} stroke={P.axis} />
            <line x1={100} y1={420} x2={100} y2={90} stroke={P.axis} />
            <text x={80} y={100} textAnchor="end" fill={P.faint} fontSize={12}>損失</text>
            <text x={820} y={445} textAnchor="end" fill={P.faint} fontSize={12}>学習ステップ →</text>
            {pts.length > 1 && (
                <polyline points={pts.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke={P.green} strokeWidth={2} opacity={0.9} />
            )}
            {pts.length > 0 && (
                <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={5} fill={P.green} />
            )}

            {/* カウンタ */}
            <rect x={560} y={110} width={260} height={110} rx={12} fill={P.box} stroke={P.line} />
            <text x={690} y={140} textAnchor="middle" fill={P.faint} fontSize={12}>学習ステップ</text>
            <text x={690} y={165} textAnchor="middle" fill={P.ink} fontSize={20} fontFamily="monospace">{fmt(steps)}</text>
            <text x={690} y={190} textAnchor="middle" fill={P.faint} fontSize={12}>処理済みトークン</text>
            <text x={690} y={212} textAnchor="middle" fill={P.indigo} fontSize={16} fontFamily="monospace">{fmt(tokens / 1e8)}億</text>

            <text x={SVG_W / 2} y={490} textAnchor="middle" fill={P.faint} fontSize={13}>
                数千〜数万台の GPU で数週間〜数か月。損失が下がる = 次トークン予測が上手くなる = 言語の統計構造を獲得していく
            </text>
        </Frame>
    );
}

/* ---------- 11. まとめ ---------- */

export function SummaryVisual() {
    const t = useTime();
    const P = usePalette();
    const items = [
        { label: "データ", sub: "数兆〜数十兆トークン", color: "#60a5fa" },
        { label: "パラメータ", sub: "数十億〜数兆個", color: "#f472b6" },
        { label: "計算量", sub: "GPU 数千台 × 数か月", color: "#fbbf24" },
    ];
    return (
        <Frame>
            <text x={SVG_W / 2} y={55} textAnchor="middle" fill={P.ink} fontSize={18} fontWeight={700}>
                スケーリング則: 3 つの要素を大きくするほど、損失は予測可能に下がる
            </text>
            {items.map((it, i) => {
                const x = 130 + i * 230;
                const grow = Math.min(1, Math.max(0, t * 0.8 - i * 0.3));
                return (
                    <g key={i}>
                        <circle cx={x + 90} cy={190} r={30 + grow * 38} fill={it.color} opacity={0.16} stroke={it.color} strokeWidth={1.5} />
                        <text x={x + 90} y={185} textAnchor="middle" fill={it.color} fontSize={17} fontWeight={700}>{it.label}</text>
                        <text x={x + 90} y={207} textAnchor="middle" fill={P.muted} fontSize={11.5}>{it.sub}</text>
                    </g>
                );
            })}

            <Arrow x1={SVG_W / 2} y1={295} x2={SVG_W / 2} y2={330} />
            <Box x={SVG_W / 2 - 200} y={335} w={400} h={58} label="ベースモデル (事前学習済み)" sub="次トークン予測しかできないが、言語と知識の土台を持つ" fill={P.greenFill} stroke={P.green} />
            <Arrow x1={SVG_W / 2} y1={397} x2={SVG_W / 2} y2={428} />
            <Box x={SVG_W / 2 - 200} y={432} w={400} h={58} label="ポストトレーニング (SFT / RLHF)" sub="指示に従う「アシスタント」へ仕上げる ── これは次の物語" fill={P.box} stroke="#a78bfa" />
        </Frame>
    );
}
