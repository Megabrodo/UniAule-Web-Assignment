import { caricaPiani, caricaAule, caricaPrenotazioni } from '../data.js';
import { FiltriAule } from '../components/FiltriAule.js';

export const Piano = {
    components: {
        FiltriAule
    },
    // Riceve :id dalla rotta /piano/:id grazie a props: true
    props: ['id'],
    data() {
        return {
            piano: null,
            aule: [],
            prenotazioniOggi: [],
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
    watch: {
        // Se passi da /piano/1 a /piano/2, Vue riusa la vista: ricarichiamo i dati
        id: {
            immediate: true,
            handler() {
                this.caricaDati();
            }
        }
    },
    computed: {
        auleDelPiano() {
            const idNum = Number(this.id);
            return this.aule.filter(a => Number(a.idpiano) === idNum);
        },
        auleFiltrate() {
            const minCap = Number(this.filtri.capienzaMinima) || 0;
            return this.auleDelPiano.filter(aula => {
                const stato = this.statoAula(aula);
                if (this.filtri.stati[stato] === false) return false;
                return (Number(aula.capienza) || 0) >= minCap;
            });
        }
    },
    methods: {
        async caricaDati() {
            const oggi = new Date().toLocaleDateString('en-CA');
            this.caricamento = true;
            this.errore = null;
            try {
                const [piani, aule, prenotazioni] = await Promise.all([
                    caricaPiani(),
                    caricaAule(),
                    caricaPrenotazioni(oggi)
                ]);
                const listaPiani = Array.isArray(piani) ? piani : (piani.piani || []);
                const listaAule = Array.isArray(aule) ? aule : (aule.aule || []);
                const listaPrenotazioni = Array.isArray(prenotazioni)
                    ? prenotazioni
                    : (prenotazioni.prenotazioni || []);

                this.piano = listaPiani.find(p => Number(p.idpiano) === Number(this.id)) || null;
                this.aule = listaAule;
                this.prenotazioniOggi = listaPrenotazioni;
            } catch (e) {
                console.error(e);
                this.errore = 'Impossibile caricare i dati del piano.';
            } finally {
                this.caricamento = false;
            }
        },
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
        },
        cercaMappa(piano) {
            if (!piano || !piano.mappa)
                return '';
            return piano.mappa.startsWith('./') || piano.mappa.startsWith('/') ? piano.mappa : './' + piano.mappa;
        }
    },
    template: `
        <p v-if="caricamento" class="stato">Caricamento piano...</p>
        <p v-else-if="errore" class="errore-caricamento">{{ errore }}</p>
        <section v-else-if="!piano">
            <h2>Piano non trovato</h2>
            <router-link to="/">Torna alla Home</router-link>
        </section>
        <section v-else class="vista-piano">
            <h2>{{ piano.nome }}</h2>

            <figure v-if="piano.mappa" class="mappa-piano">
                <img :src="cercaMappa(piano)" :alt="'Mappa ' + piano.nome">
            </figure>

            <div class="layout-piano">
                <filtri-aule
                    :stati="filtri.stati"
                    :capienza-minima="filtri.capienzaMinima"
                    @aggiorna="filtri = $event"
                ></filtri-aule>

                <div class="elenco-aule-piano">
                    <p v-if="!auleDelPiano.length" class="stato">Nessuna aula presente su questo piano.</p>
                    <p v-else-if="!auleFiltrate.length" class="stato">Nessuna aula corrisponde ai filtri.</p>
                    <ul v-else>
                        <li v-for="aula in auleFiltrate" :key="aula.idaula">
                            <strong>{{ aula.nome }}</strong> — {{ aula.capienza }} posti — {{ statoAula(aula) }}
                        </li>
                    </ul>
                </div>
            </div>
        </section>
    `
};