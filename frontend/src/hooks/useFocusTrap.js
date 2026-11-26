import { useEffect, useRef } from 'react';

/**
 * Selector estándar WCAG para elementos interactivos enfocables.
 */
const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Hook para atrapar el foco del teclado dentro de un contenedor modal (WCAG 2.1.2 y 2.4.3).
 *
 * - Atrapa la navegación con [Tab] y [Shift+Tab] estrictamente dentro del contenedor.
 * - Al presionar Tab en el último elemento -> cicla al primero.
 * - Al presionar Shift+Tab en el primer elemento -> cicla al último.
 * - Al montarse/activarse, guarda el elemento activo previo y enfoca el primer elemento interno.
 * - Al desmontarse/desactivarse, restaura el foco al elemento activo previo.
 *
 * @param {import('react').RefObject<HTMLElement>} containerRef - Referencia al elemento DOM contenedor
 * @param {boolean} isActive - Indica si la trampa de foco está activa
 */
export default function useFocusTrap(containerRef, isActive = true) {
    const previousActiveElementRef = useRef(null);

    useEffect(() => {
        if (!isActive) return;

        // Guardar elemento enfocado previamente para restaurarlo al cerrar
        previousActiveElementRef.current = document.activeElement;

        const container = containerRef?.current;
        if (!container) return;

        // Enfocar el primer elemento interactivo disponible tras el montaje
        const focusFirstElement = () => {
            const focusables = Array.from(
                container.querySelectorAll(FOCUSABLE_SELECTOR)
            ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);

            if (focusables.length > 0) {
                // Si el elemento actualmente enfocado no está dentro del contenedor, enfocar el primero
                if (!container.contains(document.activeElement)) {
                    focusables[0].focus();
                }
            } else {
                // Si no hay hijos enfocables, enfocar el contenedor si tiene tabindex
                if (container.getAttribute('tabindex') === null) {
                    container.setAttribute('tabindex', '-1');
                }
                container.focus();
            }
        };

        // Ejecutar en el siguiente frame para asegurar renderizado completo
        const rafId = requestAnimationFrame(focusFirstElement);

        const handleKeyDown = (e) => {
            if (e.key !== 'Tab') return;

            const currentContainer = containerRef.current;
            if (!currentContainer) return;

            const focusables = Array.from(
                currentContainer.querySelectorAll(FOCUSABLE_SELECTOR)
            ).filter((el) => {
                // Excluir elementos deshabilitados o con display:none / visibility:hidden
                if (el.disabled || el.getAttribute('aria-hidden') === 'true') return false;
                return el.offsetParent !== null || el.getClientRects().length > 0;
            });

            if (focusables.length === 0) {
                e.preventDefault();
                return;
            }

            const firstElement = focusables[0];
            const lastElement = focusables[focusables.length - 1];
            const activeElement = document.activeElement;

            if (e.shiftKey) {
                // Shift + Tab: hacia atrás
                if (activeElement === firstElement || !currentContainer.contains(activeElement)) {
                    e.preventDefault();
                    lastElement.focus();
                }
            } else {
                // Tab: hacia adelante
                if (activeElement === lastElement || !currentContainer.contains(activeElement)) {
                    e.preventDefault();
                    firstElement.focus();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('keydown', handleKeyDown);

            // Restaurar foco al elemento que lo tenía antes de abrir el modal
            if (
                previousActiveElementRef.current &&
                typeof previousActiveElementRef.current.focus === 'function'
            ) {
                try {
                    previousActiveElementRef.current.focus();
                } catch {
                    // Ignorar si el elemento ya no existe en el DOM
                }
            }
        };
    }, [containerRef, isActive]);
}

export { useFocusTrap };
