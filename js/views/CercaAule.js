import { richiestaAPI, jsonOptions, caricaAule, caricaPrenotazioni } from '../data.js';
import { auth } from '../auth.js';

export const CercaAule = {
    data() {
        return {
            auth,
            aule: [],
            fasce: [],
            prenotazioni: [],
            selezionate: {},
            inSelezione: {},
            // Filtri: data, testo, capienza minima e ore consecutive
            dataScelta: new Date().toLocaleDateString('en-CA'),
            filtroTesto: this.$route.query.q || '',
            capienzaMinima: 0,
            oreConsecutive: 1,
            // Fasce orarie della griglia (10 intervalli di 1 ora)
            caricamento: true,
            errore: null,
            messaggio: ''
        };
    },
    watch: {
        // Ricarica le prenotazioni ogni volta che cambia la data
        dataScelta() {
            this.caricaPrenotazioniGiorno();
        },
        'auth.utente'() {
            this.calcolaProprieSelezioni();
        },
        '$route.query.q'(query) {
            this.filtroTesto = query || '';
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
        },
        prenotazionePermessa() {
            const ruolo = this.auth.utente?.ruolo;
            return ruolo === 'professore' || ruolo === 'amministrazione';
        },
        amministratore() {
            return this.auth.utente?.ruolo === 'amministrazione';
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
                const [aule, prenotazioni, fasce] = await Promise.all([
                    caricaAule(),
                    caricaPrenotazioni(this.dataScelta),
                    richiestaAPI('fasce')
                ]);
                this.aule = aule;
                this.prenotazioni = prenotazioni;
                this.fasce = fasce;
                this.calcolaProprieSelezioni();
            } catch (e) {
                console.error(e);
                this.errore = 'Impossibile caricare le aule, prenotazioni o fasce';
            } finally {
                this.caricamento = false;
            }
        },
        async caricaPrenotazioniGiorno() {
            this.errore = null;
            this.messaggio = '';
            try {
                this.prenotazioni = await caricaPrenotazioni(this.dataScelta);
                this.calcolaProprieSelezioni();
            } catch (e) {
                console.error(e);
                this.errore = 'Impossibile aggiornare le prenotazioni per questa data';
            }
        },
        // Invia PUT /api/prenotazioni per sincronizzare le fasce dell'aula
        async salvaAula(aula) {
            const idAula = Number(aula.idaula);
            if (!this.modifichePendentiAula(idAula) || this.inSelezione[idAula])
                return;

            this.inSelezione[idAula] = true;
            this.errore = null;
            this.messaggio = '';

            try {
                await richiestaAPI('prenotazioni', jsonOptions('PUT', {
                    idaula: idAula,
                    data_prenotazione: this.dataScelta,
                    fasce: this.selezionate[idAula] || []
                }));
                await this.caricaPrenotazioniGiorno();
                this.messaggio = 'Prenotazioni aggiornate';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore nel salvataggio';
                await this.caricaPrenotazioniGiorno();
            } finally {
                this.inSelezione[idAula] = false;
            }
        },
        // Solo Amministrazione: libera forzatamente una fascia occupata
        async eliminaPrenotazioneAdmin(prenotazione) {
            if (!this.amministratore || !prenotazione)
                return;
            if (!window.confirm('Eliminare la seguente prenotazione?'))
                return;

            this.errore = null;
            this.messaggio = '';
            try {
                await richiestaAPI(`prenotazioni/${prenotazione.idprenotazione}`, { method: 'DELETE' });
                await this.caricaPrenotazioniGiorno();
                this.messaggio = 'Prenotazione eliminata';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante la eliminazione';
            }
        },
        // Popola this.selezionate con gli idfascia già prenotati dall'utente loggato
        calcolaProprieSelezioni() {
            const selezioni = {};
            const idUtente = this.auth.utente ? Number(this.auth.utente.idutente) : null;

            for (const aula of this.aule) {
                const idAula = Number(aula.idaula);
                if (!idUtente) {
                    selezioni[idAula] = [];
                } else {
                    selezioni[idAula] = this.prenotazioni.filter(p => Number(p.idaula) === idAula && Number(p.idutente) === idUtente).map(p => Number(p.idfascia));
                }
            }
            this.selezionate = selezioni;
        },
        // Trova l'eventuale prenotazione di UN ALTRO utente su quella cella
        calcolaSelezioniAltrui(aula, fascia) {
            const idUtente = this.auth.utente ? Number(this.auth.utente.idutente) : null;
            return this.prenotazioni.find(p => Number(p.idaula) === Number(aula.idaula) &&
             Number(p.idfascia) === Number(fascia.idfascia) && Number(p.idutente) !== idUtente) || null;
        },
        // Determina lo stato visivo della cella: 'manutenzione' | 'occupata' | 'mia' | 'libera'
        statoFascia(aula, fascia) {
            if (aula.stato === 'manutenzione')
                return 'manutenzione';
            if (this.calcolaSelezioniAltrui(aula, fascia))
                return 'occupata';
            if (this.prenotazionePermessa && this.selezionate[Number(aula.idaula)]?.includes(Number(fascia.idfascia)))
                return 'mia';

            return 'libera';
        },
        // Click su una fascia (solo prof e admin)
        clickFascia(aula, fascia) {
            if (!this.prenotazionePermessa) return;
            if (this.statoFascia(aula, fascia) === 'manutenzione' || this.statoFascia(aula, fascia) === 'occupata') return;

            this.messaggio = '';
            this.errore = null;
            const idAula = Number(aula.idaula);
            const idFascia = Number(fascia.idfascia);
            const selezioni = this.selezionate[idAula] || [];

            if (selezioni.includes(idFascia))
                this.selezionate[idAula] = selezioni.filter(id => id !== idFascia);
            else
                this.selezionate[idAula] = [...selezioni, idFascia];
        },
        // Controlla se l'utente ha modificato qualcosa rispetto al DB per questa aula
        modifichePendentiAula(idaula) {
            if (!this.prenotazionePermessa || !this.auth.utente)
                return false;

            const idUtente = Number(this.auth.utente.idutente);
            const idAula = Number(idaula);
            const pendenti = this.prenotazioni.filter(p => Number(p.idaula) === idAula && Number(p.idutente) === idUtente)
             .map(p => Number(p.idfascia)).sort((a, b) => a - b);
            const attuali = [...(this.selezionate[idAula] || [])].sort((a, b) => a - b);

            if (pendenti.length !== attuali.length)
                return true;
            return pendenti.some((value, index) => value !== attuali[index]);
        },
        // Verifica se esistono almeno k fasce consecutive libere nella giornata, controlla anche il DB
        haOreConsecutiveLibere(aula, k) {
            let contatore = 0;
            for (const fascia of this.fasce) {
                const occupata = this.prenotazioni.some(p => Number(p.idaula) === Number(aula.idaula) && Number(p.idfascia) === Number(fascia.idfascia));
                if (!occupata) {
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
            if (this.$route.query.q)
                this.$router.replace({ path: '/cerca' });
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
                    <input type="search" v-model="filtroTesto" placeholder="Es. Lab 101">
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

            <p v-if="messaggio" class="stato">{{ messaggio }}</p>
            <p v-if="caricamento" class="stato">Caricamento in corso...</p>
            <p v-else-if="errore" class="errore-caricamento">{{ errore }}</p>
            <p v-else-if="!auleFiltrate.length" class="stato">Nessuna aula corrisponde ai filtri.</p>

            <div v-else class="griglia-wrapper">
                <table class="griglia-oraria">
                    <thead>
                        <tr>
                            <th>Aula</th>
                            <th v-for="fascia in fasce" :key="fascia.idfascia">{{ fascia.descrizione }}</th>
                            <th v-if="prenotazionePermessa">Azione</th>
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
                                :key="fascia.idfascia"
                                :class="['cella', 'cella-' + statoFascia(aula, fascia), { cliccabile: prenotazionePermessa &&
                                (statoFascia(aula, fascia) === 'libera' || statoFascia(aula, fascia) === 'mia') }]"
                                @click="clickFascia(aula, fascia)"
                            >
                                <span v-if="statoFascia(aula, fascia) === 'mia'">Selezionata</span>
                                <span v-else-if="statoFascia(aula, fascia) === 'occupata'">
                                    Occupata
                                    <button
                                        v-if="amministratore" type="button" class="button-elimina-prenotazione" title="Libera prenotazione"
                                        @click.stop="eliminaPrenotazioneAdmin(calcolaSelezioniAltrui(aula, fascia))"
                                    >
                                        &times;
                                    </button>
                                </span>
                                <span v-else-if="statoFascia(aula, fascia) === 'manutenzione'">In Manutenzione</span>
                                <span v-else>Libera</span>
                            </td>
                            <td v-if="prenotazionePermessa">
                                <button
                                    type="button" class="button-prenotazione"
                                    :disabled="!modifichePendentiAula(aula.idaula) || inSelezione[aula.idaula]"
                                    @click="salvaAula(aula)"
                                >
                                    {{ inSelezione[aula.idaula] ? 'Salvataggio...' : 'Prenota' }}
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>
    `
};