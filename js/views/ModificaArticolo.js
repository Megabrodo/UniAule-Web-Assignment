import { FormArticolo } from '../components/FormArticolo.js';
import { caricaArticolo, richiestaAPI, jsonOptions, modifiche } from '../data.js';
import { auth } from '../auth.js';
export const ModificaArticolo = {
    components: { FormArticolo },
    props: ['id'],
    data() {
        return {
            articolo: null,
            errore: '',
            occupato: false,
            caricamento: true
        };
    },
    watch: {
        id: { immediate: true, handler: 'carica' }
    },
    methods: {
        async carica() {
            this.caricamento = true;
            this.articolo = null;
            this.errore = '';
            try {
                const a = await caricaArticolo(this.id);
                if (!a || a.idautore !== Number(auth.utente?.idautore)) {
                    throw new Error('Articolo non disponibile.');
                }
                this.articolo = a;
            } catch (e) {
                this.errore = e.message;
            } finally {
                this.caricamento = false;
            }
        },
        async salva(dati) {
            this.occupato = true;
            this.errore = '';
            try {
                await richiestaAPI('articoli/' + this.id, jsonOptions('PUT', dati));
                modifiche.value++;
                await this.$router.push('/gestione');
            } catch (e) {
                this.errore = e.message;
            } finally {
                this.occupato = false;
            }
        }
    },
    template: `
        <h2>Modifica articolo</h2>
        <p v-if="errore" class="errore" role="alert">{{ errore }}</p>
        <p v-if="caricamento">Caricamento...</p>
        <form-articolo v-if="articolo" :key="id" :articolo="articolo"
            :occupato="occupato" @salva="salva" />
    `
};
