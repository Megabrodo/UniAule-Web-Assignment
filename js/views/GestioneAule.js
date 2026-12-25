import { richiestaAPI, jsonOptions, caricaAule, caricaPiani } from '../data.js';

const STATI_AULA = [
    { value: 'usabile', label: 'Usabile' },
    { value: 'manutenzione', label: 'In Manutenzione' }
];

export const GestioneAule = {
    data() {
        return {
            aule: [],
            piani: [],
            stati: STATI_AULA,
            nuovaAula: {
                nome: '',
                idpiano: '',
                capienza: 0,
                stato: 'usabile'
            },
            filtroNome: '',
            filtroPiano: '',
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
        filtroNome() {
            this.paginaCorrente = 1;
        },
        filtroPiano() {
            this.paginaCorrente = 1;
        }
    },
    computed: {
        auleFiltrate() {
            const q = this.filtroNome.trim().toLowerCase();
            return this.aule.filter(a => {
                if (q && !(a.nome || '').toLowerCase().includes(q)) return false;
                if (this.filtroPiano && Number(a.idpiano) !== Number(this.filtroPiano)) return false;
                return true;
            });
        },
        totalePagine() {
            return Math.max(1, Math.ceil(this.auleFiltrate.length / this.perPagina));
        },
        aulePaginate() {
            const start = (this.paginaCorrente - 1) * this.perPagina;
            return this.auleFiltrate.slice(start, start + this.perPagina);
        },
        haModifiche() {
            return Object.keys(this.modifiche).length > 0;
        }
    },
    async mounted() {
        await this.caricaDati();
    },
    methods: {
        // Restituisce il valore attuale di un campo (modificato in sospeso oppure originale)
        valoreCampo(aula, campo) {
            const id = Number(aula.idaula);
            if (this.modifiche[id] && campo in this.modifiche[id]) {
                return this.modifiche[id][campo];
            }
            return aula[campo];
        },
        segnaModifica(aula, campo, valore) {
            const id = Number(aula.idaula);
            this.messaggio = '';
            this.errore = null;
            let nuovoValore = valore;
            if (campo === 'idpiano' || campo == 'capienza') {
                nuovoValore = Number(valore) || 0;
            } else if (campo === 'nome') {
                nuovoValore = String(valore).trim();
            }

            const modifica = {
                nome: this.valoreCampo(aula, 'nome'),
                idpiano: Number(this.valoreCampo(aula, 'idpiano')),
                capienza: Number(this.valoreCampo(aula, 'capienza')),
                stato: this.valoreCampo(aula, 'stato'),
                [campo]: nuovoValore
            };

            const identica = modifica.nome === String(aula.nome) && modifica.idpiano === Number(aula.idpiano) &&
             modifica.capienza === Number(aula.capienza) && modifica.stato === String(aula.stato);
            if (identica) {
                const copia = { ...this.modifiche };
                delete copia[id];
                this.modifiche = copia;
            } else {
                this.modifiche = { ...this.modifiche, [id]: modifica };
            }
        },
        async caricaDati() {
            this.caricamento = true;
            this.errore = null;
            try {
                const [aule, piani] = await Promise.all([
                    caricaAule(),
                    caricaPiani(),
                ]);
                this.aule = aule;
                this.piani = piani;
                if (this.piani.length && !this.nuovaAula.idpiano) {
                    this.nuovaAula.idpiano = Number(this.piani[0].idpiano);
                }
                this.modifiche = {};
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Impossibile caricare aule e piani';
            } finally {
                this.caricamento = false;
            }
        },
        async creaAula() {
            if (this.inSalvataggio)
                return;
            const nome = this.nuovaAula.nome.trim();
            const idpiano = Number(this.nuovaAula.idpiano);
            const capienza = Number(this.nuovaAula.capienza);
            const stato = this.nuovaAula.stato;
            if (!nome || idpiano < 1 || capienza < 0) {
                this.errore = 'Inserisci un nome, un piano e una capienza validi';
                return;
            }

            this.inSalvataggio = true;
            this.errore = null;
            this.messaggio = '';
            try {
                const aula = await richiestaAPI('aule', jsonOptions('POST', {
                    nome,
                    idpiano,
                    capienza,
                    stato
                }));
                this.aule.push(aula);
                this.nuovaAula.nome = '';
                this.nuovaAula.capienza = 0;
                this.nuovaAula.stato = 'usabile';
                this.messaggio = 'Aula creata con successo';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante la creazione della aula';
            } finally {
                this.inSalvataggio = false;
            }
        },
        async salvaModifiche() {
            if (!this.haModifiche || this.inSalvataggio) return;
            this.inSalvataggio = true;
            this.errore = null;
            this.messaggio = '';
            const entries = Object.entries(this.modifiche);

            try {
                for (const [id, dati] of entries) {
                    const res = await richiestaAPI(`aule/${id}`, jsonOptions('PUT',  dati));
                    const idx = this.aule.findIndex(aula => Number(aula.idaula) === Number(id));
                    if (idx !== -1) {
                        this.aule[idx] = {
                            ...this.aule[idx],
                            ...(res && typeof res === 'object' ? res : dati)
                        };
                    }
                }
                this.modifiche = {};
                this.messaggio = 'Modifiche alle aule salvate';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante il salvataggio delle modifiche';
                await this.caricaDati();
            } finally {
                this.inSalvataggio = false;
            }
        },
        async eliminaAula(aula) {
            const id = Number(aula.idaula);
            if (!window.confirm('Eliminare la seguente aula? Eliminerai anche le relative prenotazioni')) return;

            this.inSalvataggio = true;
            this.errore = null;
            this.messaggio = '';
            try {
                await richiestaAPI(`aule/${id}`, { method: 'DELETE' });
                this.aule = this.aule.filter(aula => Number(aula.idaula) !== id);
                if (this.modifiche[id]) {
                    const copia = { ...this.modifiche };
                    delete copia[id];
                    this.modifiche = copia;
                }
                if (this.paginaCorrente > this.totalePagine) {
                    this.paginaCorrente = this.totalePagine;
                }
                this.messaggio = 'Aula eliminata';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante la eliminazione';
            } finally {
                this.inSalvataggio = false;
            }
        }
    },
    template: `
        <section class="space-y-5">
            <h2 class="text-lg sm:text-xl font-semibold text-stone-900">Gestione Aule</h2>

            <form class="bg-white border border-stone-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-end gap-3" @submit.prevent="creaAula" @input="errore=null">
                <label class="flex-1 min-w-[160px] space-y-1">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Nome</span>
                    <input
                        type="text"
                        v-model.trim="nuovaAula.nome"
                        placeholder="Aula 101"
                        required
                        :disabled="inSalvataggio"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-1.5 text-sm text-stone-800 focus:border-[#7a1c24] focus:bg-white focus:outline-none"
                    >
                </label>
                <label class="min-w-[150px] space-y-1">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Piano</span>
                    <select 
                        v-model.number="nuovaAula.idpiano" 
                        required 
                        :disabled="inSalvataggio"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-1.5 text-sm text-stone-800 focus:border-[#7a1c24] focus:bg-white focus:outline-none cursor-pointer"
                    >
                        <option v-for="p in piani" :key="p.idpiano" :value="Number(p.idpiano)">
                            {{ p.nome }}
                        </option>
                    </select>
                </label>
                <label class="w-28 space-y-1">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Capienza</span>
                    <input
                        type="number"
                        min="0"
                        step="5"
                        v-model.number="nuovaAula.capienza"
                        required
                        :disabled="inSalvataggio"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-1.5 text-sm text-stone-800 focus:border-[#7a1c24] focus:bg-white focus:outline-none"
                    >
                </label>
                <label class="min-w-[160px] space-y-1">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-stone-500">Stato</span>
                    <select 
                        v-model="nuovaAula.stato" 
                        :disabled="inSalvataggio"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-1.5 text-sm text-stone-800 focus:border-[#7a1c24] focus:bg-white focus:outline-none cursor-pointer"    
                    >
                        <option v-for="s in stati" :key="s.value" :value="s.value">
                            {{ s.label }}
                        </option>
                    </select>
                </label>
                <button 
                    type="submit" 
                    :disabled="inSalvataggio"
                    class="rounded-lg border bg-[#7a1c24] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#62151c] disabled:opacity-45 transition cursor-pointer"    
                >
                    {{ inSalvataggio ? 'Creazione in corso...' : 'Aggiungi Aula' }}
                </button>
            </form>    

            <div class="flex flex-wrap items-center gap-3">
                <input
                    type="search"
                    class="flex-1 min-w-[220px] max-w-md rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-[#7a1c24] focus:outline-none"
                    v-model="filtroNome"
                    placeholder="Cerca per il nome"
                    aria-label="Cerca una aula per il nome"
                >
                <select 
                    v-model="filtroPiano" 
                    aria-label="Filtra per piano" 
                    class="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700 focus:border-[#7a1c24] focus:outline-none cursor-pointer"
                >
                    <option value="">Tutti i piani</option>
                    <option v-for="p in piani" :key="p.idpiano" :value="Number(p.idpiano)">
                      {{ p.nome }}
                    </option>
                </select>
                <button
                    type="button"
                    :disabled="!haModifiche || inSalvataggio"
                    @click="salvaModifiche"
                    class="rounded-lg bg-[#7a1c24] px-5 py-2 text-sm font-semibold text-white hover:bg-[#62151c] disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
                >
                    {{ inSalvataggio ? 'Salvataggio...' : 'Salva' }}
                </button>
            </div>

            <p v-if="messaggio" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">{{ messaggio }}</p>
            <p v-if="errore" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{{ errore }}</p>
            <p v-if="caricamento" class="bg-white border border-stone-200 rounded-xl p-6 text-center text-sm text-stone-600">Caricamento aule...</p>

            <div v-else class="bg-white border border-stone-200 rounded-xl min-h-[420px] max-h-[540px] overflow-y-auto flex flex-col">
                <p v-if="!aulePaginate.length" class="p-8 text-center text-sm text-stone-500 my-auto">Nessun aula trovata</p>
                <ul v-else class="divide-y divide-stone-200">
                    <li
                        v-for="aula in aulePaginate"
                        :key="aula.idaula"
                        :class="modifiche[Number(aula.idaula)] ? 'bg-amber-50/40' : 'hover:bg-[#faf7f2]/70'"
                        class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 sm:px-5 py-3.5 transition"
                    >
                        <div class="flex flex-wrap items-center gap-2.5">
                            <input
                                type="text"
                                :value="valoreCampo(aula, 'nome')"
                                aria-label="Nome Aula"
                                :disabled="inSalvataggio"
                                @input="segnaModifica(aula, 'nome', $event.target.value)"
                                class="w-40 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-800 font-medium focus:border-[#7a1c24] focus:outline-none"
                            >
                            <select
                                :value="Number(valoreCampo(aula, 'idpiano'))"
                                :disabled="inSalvataggio"
                                aria-label="Piano Aula"
                                @change="segnaModifica(aula, 'idpiano', $event.target.value)"
                                class="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-800 focus:border-[#7a1c24] focus:outline-none cursor-pointer"
                            >
                                <option v-for="p in piani" :key="p.idpiano" :value="Number(p.idpiano)">
                                    {{ p.nome }}
                                </option>
                            </select>
                            <label class="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600">
                                <span>Posti</span>
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    :value="Number(valoreCampo(aula, 'capienza'))"
                                    aria-label="Capienza Aula"
                                    :disabled="inSalvataggio"
                                    @input="segnaModifica(aula, 'capienza', $event.target.value)"
                                    class="w-20 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-800 focus:border-[#7a1c24] focus:outline-none"
                                >
                            </label>
                            <select
                                :value="valoreCampo(aula, 'stato')"
                                :disabled="inSalvataggio"
                                aria-label="Stato Aula"
                                @change="segnaModifica(aula, 'stato', $event.target.value)"
                                class="w-44 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-800 focus:border-[#7a1c24] focus:outline-none cursor-pointer"
                            >
                                <option v-for="s in stati" :key="s.value" :value="s.value">
                                    {{ s.label }}
                                </option>
                            </select>
                        </div>
                        <div class="flex items-center justify-end gap-3 shrink-0">
                            <button
                                type="button"
                                title="Elimina aula"
                                aria-label="Elimina aula"
                                :disabled="inSalvataggio"
                                @click="eliminaAula(aula)"
                                class="flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-stone-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-45 disabled:pointer-events-none transition cursor-pointer"
                            >
                                &#128465;
                            </button>
                        </div>
                    </li>
                </ul>
            </div>

            <nav v-if="!caricamento && auleFiltrate.length" class="flex flex-wrap items-center justify-center gap-2 pt-1" aria-label="Paginazione aule">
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