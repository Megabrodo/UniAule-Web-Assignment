import { caricaPiani, caricaAule, caricaPrenotazioni } from '../data.js';
import { FiltriAule } from '../components/FiltriAule.js';
import { stileStatoAula } from '../statoAula.js';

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
                this.errore = 'Impossibile caricare i dati del piano';
            } finally {
                this.caricamento = false;
            }
        },
        statoAula(aula) {
            if (!aula) return 'non disponibile';
            if (aula.stato === 'manutenzione') return 'manutenzione';

            const oraAttuale = new Date().toTimeString().slice(0, 8);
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
        },
        stileStato(aula) {
            return stileStatoAula(this.statoAula(aula));
        }
    },
    template: `
        <p v-if="caricamento" class="bg-white border border-stone-200 rounded-xl p-6 text-center text-sm text-stone-600">Caricamento piano...</p>
        <p v-else-if="errore" class="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800">{{ errore }}</p>
        <section v-else-if="!piano" class="bg-white border border-stone-200 rounded-xl p-8 text-center space-y-3">
            <h2 class="text-lg font-semibold text-stone-900">Piano non trovato</h2>
            <router-link
                to="/"
                class="inline-block rounded-lg bg-[#7a1c24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#62151c] transition"
            >
                Torna alla Home
            </router-link>
        </section>
        <div v-else class="space-y-8">
            <section class="space-y-3">
                <h2 class="text-lg sm:text-xl font-semibold text-stone-900">{{ piano.nome }}</h2>

                <figure v-if="piano.mappa" 
                    class="bg-white border border-stone-200 rounded-xl p-4 sm:p-6 flex items-center justify-center overflow-hidden"
                >
                    <img :src="cercaMappa(piano)" :alt="'Mappa ' + piano.nome" class="w-full max-h-[420px] object-contain mx-auto">
                </figure>
            </section>

            <section class="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start gap-6">
                <filtri-aule
                    :stati="filtri.stati"
                    :capienza-minima="filtri.capienzaMinima"
                    @aggiorna="filtri = $event"
                ></filtri-aule>

                <div class="min-w-0 space-y-3">
                    <h3 class="text-base sm:text-lg font-semibold text-stone-900">Tutte le aule del {{ piano.nome }}</h3>
                    <p v-if="!auleDelPiano.length" class="bg-white border border-stone-200 rounded-xl p-6 text-center text-sm text-stone-500">Nessuna aula presente su questo piano.</p>
                    <p v-else-if="!auleFiltrate.length" class="bg-white border border-stone-200 rounded-xl p-6 text-center text-sm text-stone-500">Nessuna aula corrisponde ai filtri.</p>
                    <ul v-else class="space-y-2 md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-3 md:space-y-0">
                        <li v-for="aula in auleFiltrate" :key="aula.idaula"
                            class="bg-white border-stone-200 rounded-xl p-4 flex items-center justify-between gap-3"
                        >
                            <div class="text-sm">
                                <strong class="text-stone-900">{{ aula.nome }}</strong>
                                <span class="text-stone-600"> — {{ aula.capienza }} posti</span>
                            </div>
                            <span :class="stileStato(aula).badge" class="shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium">
                                {{ stileStato(aula).label }}
                            </span>
                        </li>
                    </ul>
                </div>
            </section>
        </div>
    `
};