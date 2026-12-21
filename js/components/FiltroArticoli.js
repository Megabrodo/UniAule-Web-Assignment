export const FiltroArticoli = {
    props: {
        ricerca: { type: String, required: true },
        ordinamento: { type: String, required: true }
    },
    emits: ["update:ricerca", "update:ordinamento"],
    template: `
        <div class="filtri" role="search" aria-label="Filtri articoli">
            <label> Cerca
                <input type="search" :value="ricerca"
                    @input="$emit('update:ricerca', $event.target.value)"
                    placeholder="Titolo, testo o autore">
            </label>
            <label> Ordina
                <select :value="ordinamento"
                    @change="$emit('update:ordinamento', $event.target.value)">
                    <option value="recenti">Più recenti</option>
                    <option value="titolo">Titolo (A-Z)</option>
                </select>
            </label>
        </div>
    `
};
