import { richiestaAPI } from '../data.js';
import { FiltriAule } from '../components/FiltriAule.js';

export const Home = {
    components: {
        FiltriAule
    },
    data() {
        return {
            piani: [],
            aule: [],
            prenotazioniOggi: [],
            pianoSelezionato: null,
            filtri: {
                stati: {
                    disponibile: true,
                    occupata: true,
                    manutenzione: true
                },
                capienzaMinima: 0
            },
            caricamento: true,
            errore: null
        };
    },
    async mounted() {
        const oggi = new Date().toLocaleDateString('en-CA');
        try {
            const [piani, aule, prenotazioni] = await Promise.all([
                richiestaAPI("piani"),
                richiestaAPI("aule"),
                richiestaAPI(`prenotazioni?data=${oggi}`)
            ]);
            this.piani = piani;
            this.aule = aule;
            this.prenotazioniOggi = prenotazioni;
            if (piani.length) {
                this.pianoSelezionato = Number(piani[0].idpiano);
            }
        } catch (e) {
            console.error(e);
            this.errore = "Impossibile caricare i dati. Riprova più tardi.";
        } finally {
            this.caricamento = false;
        }
    },
    computed: {
        disponibiliOra() {
            return this.piani.map(p => {
                const aula = this.aule.find(a =>
                    Number(a.idpiano) === Number(p.idpiano) &&
                    this.statoAula(a) === "disponibile"
                );
                return aula ? { piano: p, aula } : null;
            }).filter(Boolean);
        },
        tutteAulePianoSelezionato() {
            if (!this.pianoSelezionato) {
                return [];
            }
            return this.aule.filter(a => Number(a.idpiano) === Number(this.pianoSelezionato));
        },
        aulePianoFiltrate() {
            const minCap = Number(this.filtri.capienzaMinima) || 0;
            return this.tutteAulePianoSelezionato.filter(aula => {
                const stato = this.statoAula(aula);
                if (this.filtri.stati[stato] === false) return false;
                return (Number(aula.capienza) || 0) >= minCap;
            });
        }
    },
    methods: {
        statoAula(aula) {
            if (!aula) return 'non disponibile';
            if (aula.stato === 'manutenzione') return 'manutenzione';

            const oraAttuale = new Date().toTimeString().slice(0, 0);
            const occupataOra = this.prenotazioniOggi.some(p => 
                Number(p.idaula) === Number(aula.idaula) &&
                oraAttuale >= p.ora_inizio &&
                oraAttuale < p.ora_fine
            );
            return occupataOra ? 'occupata' : 'disponibile';
        }
    },
    template: `
        <p v-if="caricamento" class="stato">Caricamento dati...</p>
        <p v-else-if="errore" class="errore-caricamento">{{ errore }}</p>
        <template v-else>
            <section>
                <h2>Disponibili Ora (una per piano)</h2>
                <p v-if="!disponibiliOra.length">Nessuna aula disponibile ora.</p>
                <ul v-else>
                    <li v-for="item in disponibiliOra" :key="item.aula.idaula">
                        <strong>{{ item.aula.nome }}</strong> — {{ item.piano.nome }} ({{ item.aula.capienza }} posti)
                    </li>
                </ul>
            </section>

            <section>
                <h2>Tutte le Aule per Piano</h2>
                <div role="tablist">
                    <button
                        v-for="piano in piani"
                        :key="piano.idpiano"
                        type="button"
                        :aria-selected="Number(pianoSelezionato) === Number(piano.idpiano)"
                        :class="{ attiva: Number(pianoSelezionato) === Number(piano.idpiano) }"
                        @click="pianoSelezionato = Number(piano.idpiano)"
                    >
                        {{ piano.nome }}
                    </button>
                </div>

                <div class="layout-piano">
                    <filtri-aule
                        :stati="filtri.stati"
                        :capienza-minima="filtri.capienzaMinima"
                        @aggiorna="filtri = $event"
                    ></filtri-aule>

                    <div>
                        <ul>
                            <li v-for="aula in aulePianoFiltrate" :key="aula.idaula">
                                <strong>{{ aula.nome }}</strong> — {{ aula.capienza }} posti — {{ statoAula(aula) }}
                            </li>
                        </ul>
                    </div>
                </div>
            </section>
        </template>
    `
};