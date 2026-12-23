export const TendinaMenu = {
    props: {
        aperta: { type: Boolean, default: false },
        utente: { type: Object, default: null },
        piani: {
            type: Array,
            default: () => [
                { idpiano: 1, nome: 'Piano Terra' },
                { idpiano: 2, nome: 'Piano Primo' },
                { idpiano: 3, nome: 'Piano Secondo' }
            ]
        }
    },
    emits: ['chiudi', 'apri-login', 'logout'],
    computed: {
        isAdmin() {
            return this.utente && this.utente.ruolo === 'amministrazione';
        }
    },
    methods: {
        vaiA(percorso) {
            this.$router.push(percorso);
            this.$emit('chiudi');
        },
        clicLogin() {
            this.$emit('chiudi');
            this.$emit('apri-login');
        },
        clicLogout() {
            this.$emit('chiudi');
            this.$emit('logout');
        }
    },
    template: `
        <div
            v-if="aperta"
            class="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Menu di navigazione"
            @keydown.esc="$emit('chiudi')"
        >
            <!-- Backdrop -->
            <div
                class="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
                @click="$emit('chiudi')"
            ></div>

            <!-- Drawer -->
            <aside class="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-[#faf7f2] border-l border-stone-200 shadow-xl">
                <div class="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3.5">
                    <div class="min-w-0">
                        <p class="text-sm font-semibold text-[#7a1c24]">UniAule</p>
                        <p v-if="utente" class="truncate text-xs text-stone-500">
                            {{ utente.nome || utente.email || 'Utente connesso' }}
                        </p>
                    </div>
                    <button
                        type="button"
                        class="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-lg leading-none text-stone-600 hover:border-[#7a1c24] hover:text-[#7a1c24] transition cursor-pointer"
                        aria-label="Chiudi menu"
                        @click="$emit('chiudi')"
                    >
                        &times;
                    </button>
                </div>

                <nav class="flex-1 overflow-y-auto p-3 space-y-1">
                    <a
                        href="#/"
                        class="flex items-center rounded-lg px-3 py-2.5 text-sm text-stone-800 hover:bg-white hover:text-[#7a1c24] transition"
                        @click.prevent="vaiA('/')"
                    >
                        Home
                    </a>
                    <a
                        href="#/cerca"
                        class="flex items-center rounded-lg px-3 py-2.5 text-sm text-stone-800 hover:bg-white hover:text-[#7a1c24] transition"
                        @click.prevent="vaiA('/cerca')"
                    >
                        Cerca
                    </a>

                    <div class="pt-3 pb-1 px-3">
                        <p class="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                            Piani
                        </p>
                    </div>

                    <a
                        v-for="p in piani"
                        :key="p.idpiano"
                        :href="'#/piano/' + p.idpiano"
                        class="flex items-center rounded-lg px-3 py-2 text-sm text-stone-700 hover:bg-white hover:text-[#7a1c24] transition"
                        @click.prevent="vaiA('/piano/' + p.idpiano)"
                    >
                        {{ p.nome }}
                    </a>

                    <template v-if="isAdmin">
                        <div class="pt-3 pb-1 px-3">
                            <p class="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                                Amministrazione
                            </p>
                        </div>

                        <a
                            href="#/gestione-utenti"
                            class="flex items-center rounded-lg px-3 py-2 text-sm text-stone-700 hover:bg-white hover:text-[#7a1c24] transition"
                            @click.prevent="vaiA('/gestione-utenti')"
                        >
                            Gestione Utenti
                        </a>
                        <a
                            href="#/gestione-aule"
                            class="flex items-center rounded-lg px-3 py-2 text-sm text-stone-700 hover:bg-white hover:text-[#7a1c24] transition"
                            @click.prevent="vaiA('/gestione-aule')"
                        >
                            Gestione Aule
                        </a>
                    </template>
                </nav>

                <div class="border-t border-stone-200 bg-white p-3">
                    <button
                        v-if="!utente"
                        type="button"
                        class="w-full rounded-lg bg-[#7a1c24] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#62151c] transition cursor-pointer"
                        @click="clicLogin"
                    >
                        Login
                    </button>
                    <button
                        v-else
                        type="button"
                        class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3.5 py-2 text-sm font-medium text-stone-800 hover:border-[#7a1c24] hover:text-[#7a1c24] transition cursor-pointer"
                        @click="clicLogout"
                    >
                        Logout
                    </button>
                </div>
            </aside>
        </div>
    `
};