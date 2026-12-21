import { FormArticolo } from '../components/FormArticolo.js';
import { richiestaAPI, jsonOptions, modifiche } from '../data.js';
export const NuovoArticolo = {
    components: { FormArticolo },
    data() {
        return {
            errore: '',
            occupato: false
        };
    },
    methods: {
        async salva(dati) {
            this.occupato = true;
            this.errore = '';
            try {
                await richiestaAPI('articoli', jsonOptions('POST', dati));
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
        <h2>Nuovo articolo</h2>
        <p v-if="errore" class="errore" role="alert">{{ errore }}</p>
        <form-articolo :occupato="occupato" @salva="salva" />
    `
};
