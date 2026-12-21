import { articoliCategoria, ordinaArticoliPerData } from "../data.js";
import { ListaArticoli } from "../components/ListaArticoli.js";
import { FiltroArticoli } from "../components/FiltroArticoli.js";

export const Categoria = {
    components: { ListaArticoli, FiltroArticoli },
    props: ["categoria"],
    data() {
        return {
            articoli: [],
            caricamento: true,
            errore: null,
            ricerca: "",
            ordinamento: "recenti"
        };
    },
    computed: {
        articoliVisibili() {
            const testo = this.ricerca.trim().toLocaleLowerCase("it");
            const filtrati = this.articoli.filter(a => !testo ||
                [a.titolo, a.testo, a.autore].some(v =>
                    String(v || "").toLocaleLowerCase("it").includes(testo)));
            return this.ordinamento === "titolo"
                ? [...filtrati].sort((a, b) => a.titolo.localeCompare(b.titolo, "it"))
                : ordinaArticoliPerData(filtrati);
        }
    },
    watch: {
        categoria: { immediate: true, handler: "carica" }
    },
    methods: {
        async carica() {
            const richiesta = this.categoria;
            this.caricamento = true;
            this.errore = null;
            this.articoli = [];
            this.ricerca = "";
            try {
                const risultati = await articoliCategoria(richiesta);
                if (this.categoria === richiesta) {
                    this.articoli = risultati;
                }
            } catch (e) {
                console.error(e);
                if (this.categoria === richiesta) {
                    this.errore = "Impossibile caricare i dati. Riprova più tardi.";
                }
            } finally {
                if (this.categoria === richiesta) {
                    this.caricamento = false;
                }
            }
        }
    },
    template: `<h2>Categoria: {{ categoria }}</h2>
        <p v-if="caricamento" class="stato">Caricamento articoli...</p>
        <p v-else-if="errore" class="errore-caricamento">{{ errore }}</p>
        <template v-else>
            <filtro-articoli v-model:ricerca="ricerca" v-model:ordinamento="ordinamento" />
            <p v-if="!articoliVisibili.length" class="stato">Nessun articolo trovato per questa categoria.</p>
            <lista-articoli v-else :articoli="articoliVisibili" />
        </template>`
};
