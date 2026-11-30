import React, { useState, useEffect } from 'react';
import { FIGMA_ICONS } from '../../../assets/figma';

export default function RelojDigitalHeader() {
    const [horaActual, setHoraActual] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setHoraActual(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const fechaFormateada = horaActual.toLocaleDateString('es-PE', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });

    const horaFormateada = horaActual.toLocaleTimeString('es-PE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });

    return (
        <div className="hidden md:flex items-center gap-[12px] text-[12px] bg-white border border-[rgba(226,232,240,0.9)] px-[12px] py-[6px] rounded-[8px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
            <span className="flex items-center gap-[6px] capitalize font-medium text-[#475569] leading-[16px]">
                <img src={FIGMA_ICONS.calendar} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                <span>{fechaFormateada}</span>
            </span>
            <span className="text-[#cbd5e1]">|</span>
            <span className="flex items-center gap-[6px] font-sans font-semibold tabular-nums text-[#0f172a] leading-[16px]">
                <img src={FIGMA_ICONS.clockBlue} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                <span>{horaFormateada}</span>
            </span>
        </div>
    );
}
