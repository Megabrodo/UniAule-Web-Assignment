import { richiestaAPI } from '../data.js';
import { FiltriAule } from '../components/FiltriAule.js';
import { stileStatoAula } from '../statoAula.js';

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

            const oraAttuale = new Date().toTimeString().slice(0, 5);
            const occupataOra = this.prenotazioniOggi.some(p =>
                Number(p.idaula) === Number(aula.idaula) &&
                oraAttuale >= p.ora_inizio &&
                oraAttuale < p.ora_fine
            );
            return occupataOra ? 'occupata' : 'disponibile';
        },
        stileStato(aula) {
            return stileStatoAula(this.statoAula(aula));
        }
    },
    template: `
        <p v-if="caricamento" class="bg-white border border-stone-200 rounded-xl p-6 text-center text-sm text-stone-600">Caricamento dati...</p>
        <p v-else-if="errore" class="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800">{{ errore }}</p>
        <template v-else>
            <section class="space-y-3 mb-8">
                <h2 class="text-lg sm:text-xl font-semibold text-stone-900">Disponibili Ora (una per piano)</h2>
                <p v-if="!disponibiliOra.length" class="text-sm text-stone-500 bg-white border border-stone-200 rounded-xl p-4">Nessuna aula disponibile ora.</p>
                <ul v-else class="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                    <li
                        v-for="item in disponibiliOra"
                        :key="item.aula.idaula"
                        class="bg-white border border-stone-200 rounded-xl p-4 flex items-center justify-between gap-3"
                    >
                        <div class="text-sm">
                            <strong class="text-stone-900">{{ item.aula.nome }}</strong>
                            <span class="text-stone-600"> — {{ item.piano.nome }} ({{ item.aula.capienza }} posti)</span>
                        </div>
                        <span
                            :class="stileStato(item.aula).badge"
                            class="shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium"
                        >
                            {{ stileStato(item.aula).label }}
                        </span>
                    </li>
                </ul>
            </section>

            <section class="space-y-4">
                <h2 class="text-lg sm:text-xl font-semibold text-stone-900">Tutte le Aule per Piano</h2>
                <div role="tablist" class="flex gap-2 overflow-x-auto pb-2 border-b border-stone-200">
                    <button
                        v-for="piano in piani"
                        :key="piano.idpiano"
                        type="button"
                        :aria-selected="Number(pianoSelezionato) === Number(piano.idpiano)"
                        :class="Number(pianoSelezionato) === Number(piano.idpiano)
                            ? 'bg-[#7a1c24] text-white border-[#7a1c24] font-semibold'
                            : 'bg-white text-stone-700 border-stone-200 hover:border-[#7a1c24] hover:text-[#7a1c24]'"
                        class="px-3.5 py-2 rounded-lg border text-sm whitespace-nowrap transition cursor-pointer"
                        @click="pianoSelezionato = Number(piano.idpiano)"
                    >
                        {{ piano.nome }}
                    </button>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start gap-6">
                    <filtri-aule
                        :stati="filtri.stati"
                        :capienza-minima="filtri.capienzaMinima"
                        @aggiorna="filtri = $event"
                    ></filtri-aule>

                    <div class="min-w-0">
                        <ul class="space-y-2 md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-3 md:space-y-0">
                            <li
                                v-for="aula in aulePianoFiltrate"
                                :key="aula.idaula"
                                class="bg-white border border-stone-200 rounded-xl p-4 flex items-center justify-between gap-3"
                            >
                                <div class="text-sm">
                                    <strong class="text-stone-900">{{ aula.nome }}</strong>
                                    <span class="text-stone-600"> — {{ aula.capienza }} posti</span>
                                </div>
                                <span
                                    :class="stileStato(aula).badge"
                                    class="shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium"
                                >
                                    {{ stileStato(aula).label }}
                                </span>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>
        </template>
    `
};