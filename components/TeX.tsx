"use client";

import React, { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

/** KaTeX で数式を組版する。block=true でディスプレイ数式。 */
export function TeX({ math, block = false, className, style }: {
    math: string;
    block?: boolean;
    className?: string;
    style?: React.CSSProperties;
}) {
    const html = useMemo(
        () => katex.renderToString(math, { throwOnError: false, displayMode: block }),
        [math, block]
    );
    return <span className={className} style={style} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** 文中の $...$ を KaTeX のインライン数式として描画する。 */
export function MathText({ text }: { text: string }) {
    const parts = text.split(/\$([^$]+)\$/g);
    return (
        <>
            {parts.map((p, i) =>
                i % 2 === 1 ? <TeX key={i} math={p} /> : <React.Fragment key={i}>{p}</React.Fragment>
            )}
        </>
    );
}
