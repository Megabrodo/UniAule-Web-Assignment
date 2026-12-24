import { richiestaAPI, jsonOptions } from '../data.js';
import { auth } from '../auth.js';

const RUOLI_DISPONIBILI = [
    { value: 'studente', label: 'Studente' },
    { value: 'professore', label: 'Professore' },
    { value: 'amministrazione', label: 'Amministrazione' }
];

export const GestioneUtenti = {
    data() {
        return {
            auth,
            utenti: [],
            ruoli: RUOLI_DISPONIBILI,
            filtroEmail: '',
            paginaCorrente: 1,
            perPagina: 8,
            modifiche: {},
            inSalvataggio: false,
            caricamento: true,
            errore: null,
            messaggio: ''
        };
    },
    watch: {
        filtroEmail() {
            this.paginaCorrente = 1;
        }
    },
    computed: {
        utentiFiltrati() {
            const q = this.filtroEmail.trim().toLowerCase();
            if (!q) return this.utenti;
            return this.utenti.filter(u => (u.email || '').toLowerCase().includes(q));
        },
        totalePagine() {
            return Math.max(1, Math.ceil(this.utentiFiltrati.length / this.perPagina));
        },
        utentiPaginati() {
            const start = (this.paginaCorrente - 1) * this.perPagina;
            return this.utentiFiltrati.slice(start, start + this.perPagina);
        },
        haModifiche() {
            return Object.keys(this.modifiche).length > 0;
        }
    },
    async mounted() {
        await this.caricaUtenti();
    },
    methods: {
        idUtente(u) {
            return u.idutente ?? u.id;
        },
        ruoloCorrente(u) {
            const id = this.idUtente(u);
            return this.modifiche[id] ?? u.ruolo;
        },
        utenteCorrente(u) {
            const id = this.idUtente(u);
            const idCorrente = this.auth.utente ? (this.auth.utente.idutente ?? this.auth.utente.id) : null;
            return idCorrente !== null && Number(id) === Number(idCorrente);
        },
        segnaRuolo(u, nuovoRuolo) {
            const id = this.idUtente(u);
            this.messaggio = '';
            if (nuovoRuolo === u.ruolo) {
                delete this.modifiche[id];
                this.modifiche = { ...this.modifiche };
            } else {
                this.modifiche = { ...this.modifiche, [id]: nuovoRuolo };
            }
        },
        async caricaUtenti() {
            this.caricamento = true;
            this.errore = null;
            try {
                const dati = await richiestaAPI('utenti');
                this.utenti = Array.isArray(dati) ? dati : (dati.utenti || []);
                this.modifiche = {};
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Impossibile caricare gli utenti';
            } finally {
                this.caricamento = false;
            }
        },
        async salvaModifiche() {
            if (!this.haModifiche || this.inSalvataggio) return;
            this.inSalvataggio = true;
            this.errore = null;
            this.messaggio = '';
            const entries = Object.entries(this.modifiche);

            try {
                for (const [id, ruolo] of entries) {
                    const res = await richiestaAPI(`utenti/${id}`, jsonOptions('PUT', { ruolo }));
                    const aggiornato = res && res.utente ? res.utente : res;
                    const idx = this.utenti.findIndex(u => String(this.idUtente(u)) === String(id));
                    if (idx !== -1) {
                        this.utenti[idx] = {
                            ...this.utenti[idx],
                            ...(aggiornato && typeof aggiornato === 'object' ? aggiornato : {}),
                            ruolo
                        };
                    }
                }
                this.modifiche = {};
                this.messaggio = 'Ruoli salvati';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante il salvataggio dei ruoli';
                await this.caricaUtenti();
            } finally {
                this.inSalvataggio = false;
            }
        },
        async eliminaUtente(u) {
            const id = this.idUtente(u);
            const idCorrente = this.auth.utente ? (this.auth.utente.idutente ?? this.auth.utente.id) : null;
            if (idCorrente !== null && Number(id) === Number(idCorrente)) {
                this.errore = 'Non puoi eliminare il tuo stesso account';
                return;
            }
            if (!window.confirm(`Eliminare l'account ${u.email}?`)) return;

            this.inSalvataggio = true;
            this.errore = null;
            this.messaggio = '';
            try {
                await richiestaAPI(`utenti/${id}`, { method: 'DELETE' });
                this.utenti = this.utenti.filter(item => this.idUtente(item) !== id);
                if (this.modifiche[id]) {
                    const copia = { ...this.modifiche };
                    delete copia[id];
                    this.modifiche = copia;
                }
                if (this.paginaCorrente > this.totalePagine) {
                    this.paginaCorrente = this.totalePagine;
                }
                this.messaggio = 'Utente eliminato';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante l’eliminazione';
            } finally {
                this.inSalvataggio = false;
            }
        }
    },
    template: `
        <section class="space-y-5">
            <h2 class="text-lg sm:text-xl font-semibold text-stone-900">Gestione Utenti</h2>
            <div class="flex flex-wrap items-center gap-3">
                <input
                    type="search"
                    class="flex-1 min-w-[220px] max-w-md rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-[#7a1c24] focus:outline-none"
                    v-model="filtroEmail"
                    placeholder="Cerca per email"
                    aria-label="Cerca per email"
                >
                <button
                    type="button"
                    class="rounded-lg bg-[#7a1c24] px-5 py-2 text-sm font-semibold text-white hover:bg-[#62151c] disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
                    :disabled="!haModifiche || inSalvataggio"
                    @click="salvaModifiche"
                >
                    {{ inSalvataggio ? 'Salvataggio...' : 'Salva' }}
                </button>
            </div>

            <p v-if="messaggio" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">{{ messaggio }}</p>
            <p v-if="caricamento" class="bg-white border border-stone-200 rounded-xl p-6 text-center text-sm text-stone-600">Caricamento utenti</p>
            <p v-else-if="errore" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{{ errore }}</p>

            <div v-else class="bg-white border border-stone-200 rounded-xl min-h-[420px] max-h-[540px] overflow-y-auto flex flex-col">
                <p v-if="!utentiPaginati.length" class="p-8 text-center text-sm text-stone-500 my-auto">Nessun utente trovato.</p>
                <ul v-else class="divide-y divide-stone-200">
                    <li
                        v-for="u in utentiPaginati"
                        :key="idUtente(u)"
                        :class="modifiche[idUtente(u)] ? 'bg-amber-50/40' : 'hover:bg-[#faf7f2]/70'"
                        class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-3.5 transition"
                    >
                        <div class="min-w-0 flex items-center gap-2">
                            <span class="truncate text-sm font-medium text-stone-800">{{ u.email }}</span>
                            <span v-if="utenteCorrente(u)" class="shrink-0 rounded bg-stone-100 border border-stone-200 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                                Tu
                            </span>
                        </div>

                        <div class="flex items-center justify-end gap-3 shrink-0">
                            <select
                                :value="ruoloCorrente(u)"
                                :disabled="inSalvataggio || utenteCorrente(u)"
                                aria-label="Ruolo utente"
                                @change="segnaRuolo(u, $event.target.value)"
                                class="w-44 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-800 focus:border-[#7a1c24] focus:outline-none disabled:bg-stone-100 disabled:text-stone-400 disabled:cursor-not-allowed cursor-pointer"
                            >
                                <option v-for="r in ruoli" :key="r.value" :value="r.value">
                                    {{ r.label }}
                                </option>
                            </select>

                            <button
                                type="button"
                                title="Elimina utente"
                                aria-label="Elimina utente"
                                :disabled="inSalvataggio || utenteCorrente(u)"
                                @click="eliminaUtente(u)"
                                class="flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-stone-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-45 disabled:pointer-events-none transition cursor-pointer"
                            >
                                &#128465;
                            </button>
                        </div>
                    </li>
                </ul>
            </div>

            <nav v-if="!caricamento && utentiFiltrati.length" class="flex flex-wrap items-center justify-center gap-2 pt-1" aria-label="Paginazione utenti">
                <button
                    type="button"
                    :disabled="paginaCorrente <= 1"
                    @click="paginaCorrente--"
                    class="rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 hover:border-[#7a1c24] hover:text-[#7a1c24] disabled:opacity-45 disabled:pointer-events-none transition cursor-pointer"
                >
                    &lt; Precedente
                </button>

                <div class="inline-flex rounded-lg border border-stone-300 bg-white overflow-hidden divide-x divide-stone-300">
                    <button
                        v-for="p in totalePagine"
                        :key="p"
                        type="button"
                        :class="p === paginaCorrente ? 'bg-[#7a1c24] text-white font-semibold' : 'text-stone-700 hover:bg-[#faf7f2]'"
                        class="px-3 py-1.5 text-xs transition cursor-pointer"
                        @click="paginaCorrente = p"
                    >
                        {{ p }}
                    </button>
                </div>

                <button
                    type="button"
                    :disabled="paginaCorrente >= totalePagine"
                    @click="paginaCorrente++"
                    class="rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 hover:border-[#7a1c24] hover:text-[#7a1c24] disabled:opacity-45 disabled:pointer-events-none transition cursor-pointer"
                >
                    Successivo &gt;
                </button>
            </nav>
        </section>
    `
};