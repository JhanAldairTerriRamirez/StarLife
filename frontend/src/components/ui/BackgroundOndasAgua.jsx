import React from 'react';

/**
 * BackgroundOndasAgua: Fondo oficial de StarLife Planta (Degradado de cabecera + halos azules difusos).
 * 100% fiel a Figma (Fondo · Degradado de cabecera) y conforme con la auditoría QA.
 */
export default function BackgroundOndasAgua() {
    return (
        <div
            className="fixed inset-0 pointer-events-none select-none z-0 overflow-hidden"
            aria-hidden="true"
            style={{
                backgroundImage:
                    'linear-gradient(180deg, rgb(235, 243, 255) 0%, rgb(247, 250, 255) 20.952%, rgb(245, 248, 252) 49.524%, rgb(245, 248, 252) 100%)'
            }}
        >
            <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[1100px] h-[400px] rounded-full bg-sky-300/12 blur-3xl" />
            <div className="absolute -top-20 right-10 w-[550px] h-[320px] rounded-full bg-blue-200/10 blur-3xl" />
        </div>
    );
}
