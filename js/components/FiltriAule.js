export const FiltriAule = {
    props: {
        stati: {
            type: Object,
            default: () => ({
                disponibile: true,
                occupata: true,
                manutenzione: true
            })
        },
        capienzaMinima: {
            type: Number,
            default: 0
        }
    },
    emits: ['aggiorna'],
    methods: {
        toggleStato(chiave, attivo) {
            this.$emit('aggiorna', {
                stati: {
                    ...this.stati,
                    [chiave]: Boolean(attivo)
                },
                capienzaMinima: this.capienzaMinima
            });
        },
        onCapienza(valore) {
            const numero = valore === '' ? 0 : Math.max(0, parseInt(valore, 10) || 0);
            this.$emit('aggiorna', {
                stati: { ...this.stati },
                capienzaMinima: numero
            });
        }
    },
    template: `
        <aside
            class="bg-white border border-stone-200 rounded-xl p-4 space-y-4"
            aria-label="Filtri aule"
        >
            <div class="flex items-center justify-between border-b border-stone-200 pb-2.5">
                <h3 class="text-sm font-semibold text-stone-900">Filtri</h3>
            </div>

            <div class="space-y-2.5">
                <p class="text-xs font-semibold uppercase tracking-wide text-stone-500">Status</p>

                <label class="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm text-stone-700 hover:bg-[#faf7f2] transition cursor-pointer">
                    <span>Disponibile</span>
                    <input
                        type="checkbox"
                        class="h-4 w-4 rounded border-stone-300 accent-[#7a1c24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7a1c24] cursor-pointer"
                        :checked="stati.disponibile"
                        @change="toggleStato('disponibile', $event.target.checked)"
                    >
                </label>

                <label class="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm text-stone-700 hover:bg-[#faf7f2] transition cursor-pointer">
                    <span>Occupate</span>
                    <input
                        type="checkbox"
                        class="h-4 w-4 rounded border-stone-300 accent-[#7a1c24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7a1c24] cursor-pointer"
                        :checked="stati.occupata"
                        @change="toggleStato('occupata', $event.target.checked)"
                    >
                </label>

                <label class="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm text-stone-700 hover:bg-[#faf7f2] transition cursor-pointer">
                    <span>In Manutenzione</span>
                    <input
                        type="checkbox"
                        class="h-4 w-4 rounded border-stone-300 accent-[#7a1c24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7a1c24] cursor-pointer"
                        :checked="stati.manutenzione"
                        @change="toggleStato('manutenzione', $event.target.checked)"
                    >
                </label>
            </div>

            <div class="border-t border-stone-200 pt-3">
                <label class="block space-y-1.5">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Capienza Minima</span>
                    <input
                        type="number"
                        min="0"
                        step="1"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-1.5 text-sm text-stone-800 focus:border-[#7a1c24] focus:bg-white focus:outline-none"
                        :value="capienzaMinima"
                        @input="onCapienza($event.target.value)"
                    >
                </label>
            </div>
        </aside>
    `
};