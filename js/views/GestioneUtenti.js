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
            perPagina: 10,
            modifiche: {}, // { [id]: ruoloSelezionato }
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
                this.errore = e.message || 'Impossibile caricare gli utenti.';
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
                this.messaggio = 'Ruoli salvati.';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante il salvataggio dei ruoli.';
                await this.caricaUtenti();
            } finally {
                this.inSalvataggio = false;
            }
        },
        async eliminaUtente(u) {
            const id = this.idUtente(u);
            const idCorrente = this.auth.utente ? (this.auth.utente.idutente ?? this.auth.utente.id) : null;
            if (idCorrente !== null && Number(id) === Number(idCorrente)) {
                this.errore = 'Non puoi eliminare il tuo stesso account.';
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
                this.messaggio = 'Utente eliminato.';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante l’eliminazione.';
            } finally {
                this.inSalvataggio = false;
            }
        }
    },
    template: `
        <section class="gestione-utenti">
            <h2>Gestione Utenti</h2>
            <div class="utenti-toolbar">
                <input
                    type="search"
                    class="search-email"
                    v-model="filtroEmail"
                    placeholder="search by email"
                    aria-label="Cerca per email"
                >
                <button
                    type="button"
                    class="btn-salva"
                    :disabled="!haModifiche || inSalvataggio"
                    @click="salvaModifiche"
                >
                    {{ inSalvataggio ? 'Salvataggio...' : 'Salva' }}
                </button>
            </div>

            <p v-if="messaggio" class="stato">{{ messaggio }}</p>
            <p v-if="caricamento" class="stato">Caricamento utenti...</p>
            <p v-else-if="errore" class="errore-caricamento">{{ errore }}</p>
            <p v-else-if="!utentiPaginati.length" class="stato">Nessun utente trovato.</p>

            <div v-else class="utenti-lista-box">
                <div
                    v-for="u in utentiPaginati"
                    :key="idUtente(u)"
                    class="utente-riga"
                >
                    <span class="utente-email">{{ u.email }}</span>

                    <div class="utente-azioni">
                        <select
                            :value="ruoloCorrente(u)"
                            :disabled="inSalvataggio || utenteCorrente(u)"
                            @change="segnaRuolo(u, $event.target.value)"
                        >
                            <option v-for="r in ruoli" :key="r.value" :value="r.value">
                                {{ r.label }}
                            </option>
                        </select>

                        <button
                            type="button"
                            class="btn-cestino"
                            title="Elimina utente"
                            aria-label="Elimina utente"
                            :disabled="inSalvataggio || utenteCorrente(u)"
                            @click="eliminaUtente(u)"
                        >
                            &#128465;
                        </button>
                    </div>
                </div>
            </div>

            <nav v-if="!caricamento && utentiFiltrati.length" class="paginazione" aria-label="Paginazione utenti">
                <button
                    type="button"
                    :disabled="paginaCorrente <= 1"
                    @click="paginaCorrente--"
                >
                    &lt; Precedente
                </button>

                <button
                    v-for="p in totalePagine"
                    :key="p"
                    type="button"
                    :class="{ attiva: p === paginaCorrente }"
                    @click="paginaCorrente = p"
                >
                    {{ p }}
                </button>

                <button
                    type="button"
                    :disabled="paginaCorrente >= totalePagine"
                    @click="paginaCorrente++"
                >
                    Successivo &gt;
                </button>
            </nav>
        </section>
    `
};