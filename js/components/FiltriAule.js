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
        <aside class="filtri-laterali" aria-label="Filtri aule">
            <h3>Filtri</h3>
            <hr>

            <div class="filtro-sezione">
                <p class="filtro-titolo">Status</p>

                <label class="filtro-riga">
                    <span>Disponibile</span>
                    <input
                        type="checkbox"
                        class="filtro-toggle"
                        :checked="stati.disponibile"
                        @change="toggleStato('disponibile', $event.target.checked)"
                    >
                </label>

                <label class="filtro-riga">
                    <span>Occupate</span>
                    <input
                        type="checkbox"
                        class="filtro-toggle"
                        :checked="stati.occupata"
                        @change="toggleStato('occupata', $event.target.checked)"
                    >
                </label>

                <label class="filtro-riga">
                    <span>In Manutenzione</span>
                    <input
                        type="checkbox"
                        class="filtro-toggle"
                        :checked="stati.manutenzione"
                        @change="toggleStato('manutenzione', $event.target.checked)"
                    >
                </label>
            </div>

            <div class="filtro-sezione">
                <label class="filtro-capienza">
                    <span class="filtro-titolo">Capienza Minima</span>
                    <input
                        type="number"
                        min="0"
                        step="1"
                        :value="capienzaMinima"
                        @input="onCapienza($event.target.value)"
                    >
                </label>
            </div>
        </aside>
    `
};