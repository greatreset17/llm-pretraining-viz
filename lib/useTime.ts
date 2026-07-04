"use client";

import { useEffect, useRef, useState } from "react";

/** requestAnimationFrame で進む経過秒数。ステップの各アニメーションの時間源。 */
export function useTime(running: boolean = true): number {
    const [t, setT] = useState(0);
    const startRef = useRef<number | null>(null);

    useEffect(() => {
        if (!running) return;
        let raf = 0;
        const loop = (now: number) => {
            if (startRef.current === null) startRef.current = now;
            setT((now - startRef.current) / 1000);
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, [running]);

    return t;
}
