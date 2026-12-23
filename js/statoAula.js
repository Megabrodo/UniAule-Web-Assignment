export const CLASSI_STATO_AULA = {
    disponibile: {
        badge: 'bg-emerald-100 border-emerald-300 text-emerald-900',
        svg: '#dcfce7',
        stroke: '#15803d',
        label: 'Disponibile'
    },
    occupata: {
        badge: 'bg-rose-100 border-rose-300 text-rose-900',
        svg: '#ffe4e6',
        stroke: '#be123c',
        label: 'Occupata'
    },
    manutenzione: {
        badge: 'bg-amber-100 border-amber-300 text-amber-900',
        svg: '#fef3c7',
        stroke: '#b45309',
        label: 'In manutenzione'
    }
};

const DEFAULT_STATO = {
    card: 'bg-white border-stone-200 text-stone-800',
    badge: 'bg-stone-100 border-stone-300 text-stone-700',
    svg: '#f5f5f4',
    stroke: '#57534e',
    label: 'Non disponibile'
};

export function stileStatoAula(stato) {
    return CLASSI_STATO_AULA[stato] || DEFAULT_STATO;
}