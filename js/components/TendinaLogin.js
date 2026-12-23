import { login, registra } from '../auth.js';

export const TendinaLogin = {
    props: {
        aperta: { type: Boolean, default: false }
    },
    emits: ['chiudi', 'accesso-riuscito'],
    data() {
        return {
            modalita: 'login', // 'login' | 'register'
            email: '',
            password: '',
            errore: '',
            messaggio: '',
            inCorso: false
        };
    },
    watch: {
        aperta(val) {
            if (!val) {
                this.errore = '';
                this.messaggio = '';
                this.password = '';
            }
        }
    },
    methods: {
        cambiaModalita(nuova) {
            this.modalita = nuova;
            this.errore = '';
            this.messaggio = '';
        },
        async invia() {
            this.errore = '';
            this.messaggio = '';
            this.inCorso = true;
            try {
                if (this.modalita === 'login') {
                    await login({ email: this.email, password: this.password });
                    this.password = '';
                    this.$emit('accesso-riuscito');
                    this.$emit('chiudi');
                } else {
                    const res = await registra({
                        email: this.email,
                        password: this.password
                    });
                    this.password = '';
                    this.messaggio = res?.messaggio || 'Account creato con ruolo studente.';
                    this.modalita = 'login';
                }
            } catch (e) {
                this.errore = e.message || 'Operazione non riuscita.';
            } finally {
                this.inCorso = false;
            }
        }
    },
    template: `
        <div
            v-if="aperta"
            class="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Accesso e registrazione"
            @keydown.esc="$emit('chiudi')"
        >
            <div
                class="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
                @click="$emit('chiudi')"
            ></div>

            <div class="relative z-10 w-full max-w-md rounded-2xl border border-stone-200 bg-white shadow-xl overflow-hidden">
                <div class="flex items-center justify-between border-b border-stone-200 bg-[#faf7f2] px-5 py-3.5">
                    <h2 class="text-sm font-semibold text-[#7a1c24]">UniAule</h2>
                    <button
                        type="button"
                        class="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-lg leading-none text-stone-600 hover:border-[#7a1c24] hover:text-[#7a1c24] transition cursor-pointer"
                        aria-label="Chiudi"
                        @click="$emit('chiudi')"
                    >
                        &times;
                    </button>
                </div>

                <div class="grid grid-cols-2 gap-1.5 border-b border-stone-200 bg-[#faf7f2] p-2">
                    <button
                        type="button"
                        :class="modalita === 'login'
                            ? 'bg-[#7a1c24] text-white font-semibold shadow-xs'
                            : 'bg-white text-stone-700 border border-stone-200 hover:border-[#7a1c24] hover:text-[#7a1c24]'"
                        class="rounded-lg px-3 py-2 text-sm transition cursor-pointer"
                        @click="cambiaModalita('login')"
                    >
                        Accedi
                    </button>
                    <button
                        type="button"
                        :class="modalita === 'register'
                            ? 'bg-[#7a1c24] text-white font-semibold shadow-xs'
                            : 'bg-white text-stone-700 border border-stone-200 hover:border-[#7a1c24] hover:text-[#7a1c24]'"
                        class="rounded-lg px-3 py-2 text-sm transition cursor-pointer"
                        @click="cambiaModalita('register')"
                    >
                        Registrati
                    </button>
                </div>

                <form class="space-y-4 p-5" @submit.prevent="invia">
                    <label class="block space-y-1.5">
                        <span class="block text-xs font-semibold uppercase tracking-wide text-stone-600">Email</span>
                        <input
                            type="email"
                            v-model.trim="email"
                            required
                            autocomplete="username"
                            class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-2 text-sm text-stone-900 focus:border-[#7a1c24] focus:bg-white focus:outline-none"
                        >
                    </label>

                    <label class="block space-y-1.5">
                        <span class="block text-xs font-semibold uppercase tracking-wide text-stone-600">Password</span>
                        <input
                            type="password"
                            v-model="password"
                            required
                            :autocomplete="modalita === 'login' ? 'current-password' : 'new-password'"
                            class="w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3 py-2 text-sm text-stone-900 focus:border-[#7a1c24] focus:bg-white focus:outline-none"
                        >
                    </label>

                    <p
                        v-if="messaggio"
                        class="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
                    >
                        {{ messaggio }}
                    </p>
                    <p
                        v-if="errore"
                        class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
                    >
                        {{ errore }}
                    </p>

                    <div class="flex items-center justify-end gap-2 pt-2">
                        <button
                            type="button"
                            class="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-[#faf7f2] transition cursor-pointer"
                            @click="$emit('chiudi')"
                        >
                            Chiudi
                        </button>
                        <button
                            type="submit"
                            :disabled="inCorso"
                            class="rounded-lg bg-[#7a1c24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#62151c] disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                            {{ inCorso ? 'Attendere...' : (modalita === 'login' ? 'Accedi' : 'Crea account') }}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    `
};