import { richiestaAPI, jsonOptions, caricaAule, caricaPrenotazioni, caricaPiani } from '../data.js';
import { auth } from '../auth.js';
import { stileStatoAula } from '../statoAula.js';

export const CercaAule = {
    data() {
        return {
            auth,
            aule: [],
            fasce: [],
            prenotazioni: [],
            piani: [],
            selezionate: {},
            inSelezione: {},
            // Filtri: data, testo, capienza minima e ore consecutive
            dataScelta: new Date().toLocaleDateString('en-CA'),
            filtroTesto: this.$route.query.q || '',
            filtroPiano: '',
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
                if (this.filtroPiano && Number(aula.idpiano) !== Number(this.filtroPiano)) return false;

                return this.haOreConsecutiveLibere(aula, k);
            });
        },
        prenotazionePermessa() {
            const ruolo = this.auth.utente?.ruolo;
            return ruolo === 'professore' || ruolo === 'amministrazione';
        },
        amministratore() {
            return this.auth.utente?.ruolo === 'amministrazione';
        },
        dataFormattata() {
            if (!this.dataScelta)
                return '';

            const [anno, mese, giorno] = this.dataScelta.split('-').map(Number);
            const data = new Date(anno, mese - 1, giorno);
            const dataInChiaro = data.toLocaleDateString('it-IT', {
                weekday: 'long',
                day: 'numeric',
                month: 'long'
            });
            return dataInChiaro.charAt(0).toUpperCase() + dataInChiaro.slice(1);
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
                const [aule, prenotazioni, fasce, piani] = await Promise.all([
                    caricaAule(),
                    caricaPrenotazioni(this.dataScelta),
                    richiestaAPI('fasce'),
                    caricaPiani()
                ]);
                this.aule = aule;
                this.prenotazioni = prenotazioni;
                this.fasce = fasce;
                this.piani = piani;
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
            this.filtroPiano = '';
            this.capienzaMinima = 0;
            this.oreConsecutive = 1;
            this.dataScelta = new Date().toLocaleDateString('en-CA');
            if (this.$route.query.q)
                this.$router.replace({ path: '/cerca' });
        },
        statoAula(aula) {
            if (aula.stato === 'manutenzione')
                return 'manutenzione';

            const oraAttuale = new Date().toTimeString().slice(0, 8);
            const occupataOra = this.prenotazioni.some(p => 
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
        <section class="space-y-6">
            <div>
                <h2 class="text-xl sm:text-2xl font-semibold text-stone-900">Cerca Aule</h2>
                <p class="text-sm text-stone-600 mt-1">
                    Cerca per il nome dell'aula, filtra per piano, ore consecutive libere, capacità minima di aula o giorno.
                </p>
            </div>

            <form class="bg-white border border-stone-200 rounded-xl p-4 flex flex-wrap items-end gap-3" @submit.prevent>
                <label class="flex-1 min-w-[220px] space-y-1">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Cerca aula</span>
                    <input 
                        type="search" 
                        v-model="filtroTesto"
                        placeholder="Aula 101"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3.5 py-2 text-sm text-stone-800 focus:border-[#7a1c24] focus:bg-white focus:outline-none"
                    >
                </label>

                <label class="min-w-[160px] space-y-1">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Piano</span>
                    <select
                        v-model="filtroPiano"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-2 text-sm text-stone-800 focus:border-[#7a1c24] focus:bg-white focus:outline-none cursor-pointer"
                    >
                        <option value="">Tutti i piani</option>
                        <option v-for="p in piani" :key="p.idpiano" :value="Number(p.idpiano)">{{ p.nome }}</option>
                    </select>
                </label>

                <label class="w-28 space-y-1">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-stone-500">N ore</span>
                    <input 
                        type="number"
                        min="1"
                        :max="fasce.length"
                        v-model.number="oreConsecutive"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-2 text-sm text-stone-800 focus:border-[#7a1c24] focus:bg-white focus:outline-none"
                    >
                </label>

                <label class="w-32 space-y-1">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Capienza Minima</span>
                    <input 
                        type="number"
                        min="0"
                        step="5"
                        v-model.number="capienzaMinima"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-2 text-sm text-stone-800 focus:border-[#7a1c24] focus:bg-white focus:outline-none"
                    >
                </label>

                <label class="min-w-[165px] space-y-1">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Data</span>
                    <input 
                        type="date" 
                        v-model="dataScelta"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-2 text-sm text-stone-800 focus:border-[#7a1c24] focus:bg-white focus:outline-none cursor-pointer"
                    >
                </label>

                <button
                    type="button"
                    @click="azzeraFiltri"
                    class="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:border-[#7a1c24] hover:text-[#7a1c24] transition cursor-pointer"
                >
                    Azzera
                </button>
            </form>

            <p v-if="messaggio" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">{{ messaggio }}</p>
            <p v-if="errore" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{{ errore }}</p>

            <div class="flex flex-wrap items-center justify-between gap-3">
                <h3 class="text-base sm:text-lg font-semibold text-stone-900">
                    Risultati della ricerca ({{ dataFormattata }})
                </h3>
                <div class="flex flex-wrap items-center gap-4 text-xs text-stone-600">
                    <span class="inline-flex items-center gap-1.5">
                        <span class="h-3 w-3 rounded-xs border border-stone-300 bg-white"></span>
                        Libera
                    </span>
                    <span v-if="prenotazionePermessa" class="inline-flex items-center gap-1.5">
                        <span class="h-3 w-3 rounded-xs border border-emerald-700 bg-emerald-600"></span>
                        Prenotata
                    </span>
                    <span class="inline-flex items-center gap-1.5">
                        <span class="h-3 w-3 rounded-xs border border-stone-300 bg-stone-200"></span>
                        Occupata
                    </span>
                </div>
            </div>

            <p v-if="caricamento" class="bg-white border border-stone-200 rounded-xl p-6 text-center text-sm text-stone-600">Caricamento in corso...</p>
            <p v-else-if="!auleFiltrate.length" class="bg-white border border-stone-200 rounded-xl p-8 text-center text-sm text-stone-500">Nessuna aula corrisponde ai filtri</p>

            <div v-else class="space-y-4">
                <article v-for="aula in auleFiltrate" :key="aula.idaula" class="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4 shadow-2xs">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h4 class="text-lg font-semibold text-stone-900">
                                {{ aula.nome }}
                                <span class="text-sm font-normal text-stone-500">— {{ aula.nomePiano }}</span>
                            </h4>
                            <p class="text-sm text-stone-500 mt-0.5">Capienza: {{ aula.capienza }} posti</p>
                        </div>

                        <span :class="stileStato(aula).badge" class="shrink-0 rounded-md border px-3 py-1 text-xs font-medium">
                            {{ stileStato(aula).label }}
                        </span>
                    </div>

                    <div class="rounded-xl border border-stone-200 bg-[#faf7f2]/60 p-4 space-y-3">
                        <p class="text-sm font-semibold uppercase tracking-wider text-stone-500">Orari Giornalieri</p>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            <div
                                v-for="fascia in fasce"
                                :key="fascia.idfascia"
                                :class="[
                                    'relative flex items-center justify-center rounded-lg border px-3 py-2 text-xs sm:text-sm font-medium transition select-none',
                                    statoFascia(aula, fascia) === 'mia'
                                        ? 'bg-emerald-600 border-emerald-700 text-white shadow-2xs ' + (prenotazionePermessa ? 'cursor-pointer hover:bg-emerald-700' : '')
                                        : statoFascia(aula, fascia) === 'occupata'
                                            ? 'bg-stone-200 border-stone-300 text-stone-400 cursor-not-allowed'
                                            : 'bg-white border-stone-300 text-stone-800 ' + (prenotazionePermessa ? 'cursor-pointer hover:border-[#7a1c24] hover:text-[#7a1c24]' : '')
                                ]"
                                @click="clickFascia(aula, fascia)"
                            >
                                <span>{{ fascia.descrizione }}</span>
                                <button
                                    v-if="amministratore && statoFascia(aula, fascia) === 'occupata'" 
                                    type="button" 
                                    class="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded bg-rose-600 text-white text-xs hover:bg-rose-700 transition cursor-pointer" 
                                    title="Libera prenotazione"
                                    aria-label="Libera prenotazione"
                                    @click.stop="eliminaPrenotazioneAdmin(calcolaSelezioniAltrui(aula, fascia))"
                                >
                                    &times;
                                </button>
                            </div>
                        </div>
                    </div>

                    <div v-if="prenotazionePermessa" class="flex justify-end">
                        <button
                            type="button" 
                            class="rounded-lg bg-[#7a1c24] px-5 py-2 text-sm font-semibold text-white hover:bg-[#62151c] disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
                            :disabled="!modifichePendentiAula(aula.idaula) || inSelezione[aula.idaula]"
                            @click="salvaAula(aula)"
                        >
                            {{ inSelezione[aula.idaula] ? 'Salvataggio...' : 'Prenota' }}
                        </button>
                    </div>
                </article>
            </div>
        </section>
    `
};