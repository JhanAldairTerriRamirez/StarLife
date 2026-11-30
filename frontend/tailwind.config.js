import tailwindcssAnimate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {

            fontFamily: {
                sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
                heading: ['"Outfit"', '"Plus Jakarta Sans"', 'sans-serif'],
                outfit: ['"Outfit"', 'sans-serif'],
            },
            boxShadow: {
                '2xs': '0 1px 2px 0 rgba(0, 0, 0, 0.03)',
                'xs': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
            },
            backdropBlur: {
                'xs': '2px',
            },
            transitionTimingFunction: {
                'smooth': 'cubic-bezier(0.2, 0, 0, 1)',
                'drawer': 'cubic-bezier(0.32, 0.72, 0, 1)',
                'spring-out': 'cubic-bezier(0.23, 1, 0.32, 1)',
            },
        },
    },
    plugins: [tailwindcssAnimate],
}