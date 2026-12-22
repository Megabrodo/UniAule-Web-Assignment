import { caricaAule, caricaPrenotazioni } from '../data.js';
import { auth } from '../auth.js';

export const CercaAule = {
    data() {
        return {
            auth,
            aule: [],
            prenotazioni: [],
            // Filtri: data, testo, capienza minima e ore consecutive
            dataScelta: new Date().toISOString().slice(0, 10),
            filtroTesto: '',
            capienzaMinima: 0,
            oreConsecutive: 1,
            // Fasce orarie della griglia (10 intervalli di 1 ora)
            fasce: [
                { inizio: '09:00', fine: '10:00', label: '9-10' },
                { inizio: '10:00', fine: '11:00', label: '10-11' },
                { inizio: '11:00', fine: '12:00', label: '11-12' },
                { inizio: '12:00', fine: '13:00', label: '12-13' },
                { inizio: '13:00', fine: '14:00', label: '13-14' },
                { inizio: '14:00', fine: '15:00', label: '14-15' },
                { inizio: '15:00', fine: '16:00', label: '15-16' },
                { inizio: '16:00', fine: '17:00', label: '16-17' },
                { inizio: '17:00', fine: '18:00', label: '17-18' },
                { inizio: '18:00', fine: '19:00', label: '18-19' }
            ],
            caricamento: true,
            errore: null
        };
    },
    watch: {
        // Ricarica le prenotazioni ogni volta che cambia la data
        dataScelta() {
            this.caricaPrenotazioniGiorno();
        }
    },
    computed: {
        auleFiltrate() {
            const testo = this.filtroTesto.trim().toLowerCase();
            const k = Math.max(1, Number(this.oreConsecutive) || 1);

            return this.aule.filter(aula => {
                if (testo && !aula.nome.toLowerCase().includes(testo)) return false;
                if (Number(aula.capienza) < this.capienzaMinima) return false;
                if (aula.stato === 'manutenzione') return false;

                return this.haOreConsecutiveLibere(aula, k);
            });
        }
    },
    async mounted() {
        await this.caricaDatiIniziali();
    },
    methods: {
        async caricaDatiIniziali() {
            this.caricamento = true;
            this.errore = null;
            try {
                const [aule, prenotazioni] = await Promise.all([
                    caricaAule(),
                    caricaPrenotazioni(this.dataScelta)
                ]);
                this.aule = aule;
                this.prenotazioni = prenotazioni;
            } catch (e) {
                console.error(e);
                this.errore = 'Impossibile caricare le aule o le prenotazioni.';
            } finally {
                this.caricamento = false;
            }
        },
        async caricaPrenotazioniGiorno() {
            this.errore = null;
            try {
                this.prenotazioni = await caricaPrenotazioni(this.dataScelta);
            } catch (e) {
                console.error(e);
                this.errore = 'Impossibile aggiornare le prenotazioni per questa data.';
            }
        },
        // Controlla se una prenotazione si sovrappone alla fascia [inizio, fine)
        statoFascia(aula, fascia) {
            if (aula.stato === 'manutenzione') return 'manutenzione';
            const occupata = this.prenotazioni.some(p => {
                if (Number(p.idaula) !== Number(aula.idaula)) return false;
                const pInizio = (p.ora_inizio || '').slice(0, 5);
                const pFine = (p.ora_fine || '').slice(0, 5);
                if (!pInizio || !pFine) return true;
                return pInizio < fascia.fine && pFine > fascia.inizio;
            });
            return occupata ? 'occupata' : 'libera';
        },
        // Verifica se esistono almeno k fasce consecutive libere nella giornata
        haOreConsecutiveLibere(aula, k) {
            let contatore = 0;
            for (const fascia of this.fasce) {
                if (this.statoFascia(aula, fascia) === 'libera') {
                    contatore++;
                    if (contatore >= k) return true;
                } else {
                    contatore = 0;
                }
            }
            return false;
        },
        azzeraFiltri() {
            this.filtroTesto = '';
            this.capienzaMinima = 0;
            this.oreConsecutive = 1;
        }
    },
    template: `
        <section>
            <h2>Cerca Aule</h2>

            <form class="filtri-ricerca" @submit.prevent>
                <label>
                    Data
                    <input type="date" v-model="dataScelta">
                </label>

                <label>
                    Cerca nome
                    <input type="search" v-model="filtroTesto" placeholder="Es. Lab 1">
                </label>

                <label>
                    Capienza minima
                    <input type="number" min="0" step="5" v-model.number="capienzaMinima">
                </label>

                <label>
                    Ore consecutive
                    <input type="number" min="1" :max="fasce.length" v-model.number="oreConsecutive">
                </label>

                <button type="button" @click="azzeraFiltri">Azzera</button>
            </form>

            <p v-if="caricamento" class="stato">Caricamento in corso...</p>
            <p v-else-if="errore" class="errore-caricamento">{{ errore }}</p>
            <p v-else-if="!auleFiltrate.length" class="stato">Nessuna aula corrisponde ai filtri.</p>

            <div v-else class="griglia-wrapper">
                <table class="griglia-oraria">
                    <thead>
                        <tr>
                            <th>Aula</th>
                            <th v-for="fascia in fasce" :key="fascia.label">{{ fascia.label }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="aula in auleFiltrate" :key="aula.idaula">
                            <td>
                                <strong>{{ aula.nome }}</strong><br>
                                <small>{{ aula.capienza }} posti</small>
                            </td>
                            <td
                                v-for="fascia in fasce"
                                :key="fascia.label"
                                :class="['cella', 'cella-' + statoFascia(aula, fascia)]"
                            >
                                {{ statoFascia(aula, fascia) }}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>
    `
};