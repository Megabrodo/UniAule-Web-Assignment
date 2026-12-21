import { richiestaAPI, caricaImmagine } from '../data.js';
export const FormArticolo = {
    props: {
        articolo: { type: Object, default: null },
        occupato: Boolean
    },
    emits: ['salva'],
    data() {
        const a = this.articolo;
        return {
            categorie: [],
            file: null,
            errore: '',
            caricamento: true,
            invio: false,
            dati: {
                titoloarticolo: a?.titolo || '',
                testoarticolo: a?.testo || '',
                anteprimaarticolo: a?.anteprima || '',
                dataarticolo: a?.dataISO || new Date().toLocaleDateString('sv-SE'),
                imgarticolo: a?.nomeImmagine || '',
                categorie: [...(a?.idcategorie || [])]
            }
        };
    },
    async mounted() {
        try {
            this.categorie = await richiestaAPI('categorie');
        } catch (e) {
            this.errore = e.message;
        } finally {
            this.caricamento = false;
        }
    },
    methods: {
        async invia() {
            this.errore = '';
            this.invio = true;
            try {
                if (!this.dati.categorie.length) {
                    throw new Error('Selezionare almeno una categoria.');
                }
                if (this.file) {
                    this.dati.imgarticolo = await caricaImmagine(this.file);
                    this.file = null;
                    this.$refs.file.value = '';
                }
                if (!this.dati.imgarticolo) {
                    throw new Error('Selezionare una immagine.');
                }
                this.$emit('salva', { ...this.dati, categorie: [...this.dati.categorie] });
            } catch (e) {
                this.errore = e.message;
            } finally {
                this.invio = false;
            }
        }
    },
    template: `
        <form class="form-articolo" @submit.prevent="invia">
            <p v-if="errore" class="errore" role="alert">{{ errore }}</p>

            <label for="titolo">Titolo</label>
            <input id="titolo" v-model.trim="dati.titoloarticolo" maxlength="100" required>

            <label for="testo">Testo</label>
            <textarea id="testo" v-model.trim="dati.testoarticolo" rows="8" required></textarea>

            <label for="anteprima">Anteprima</label>
            <textarea id="anteprima" v-model.trim="dati.anteprimaarticolo" maxlength="255" required></textarea>

            <label for="data">Data</label>
            <input id="data" type="date" v-model="dati.dataarticolo" required>

            <fieldset>
                <legend>Categorie</legend>
                <div class="categoria-opzione" v-for="c in categorie" :key="c.idcategoria">
                    <input type="checkbox" :id="'categoria-' + c.idcategoria"
                        :value="Number(c.idcategoria)" v-model="dati.categorie">
                    <label :for="'categoria-' + c.idcategoria">{{ c.nomecategoria }}</label>
                </div>
            </fieldset>

            <img v-if="dati.imgarticolo" :src="'./img/' + dati.imgarticolo"
                alt="Immagine attuale" class="anteprima-img">

            <label for="immagine">Immagine (JPEG, PNG, WebP; max 2 MB)</label>
            <input ref="file" id="immagine" type="file" accept="image/jpeg,image/png,image/webp"
                @change="file = $event.target.files[0] || null">

            <button type="submit" :disabled="occupato || invio || caricamento || !categorie.length">
                Salva articolo
            </button>
            <router-link to="/gestione">Annulla</router-link>
        </form>
    `
};
