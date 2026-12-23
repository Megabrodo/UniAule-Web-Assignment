import { auth } from './auth.js';
import { Home } from "./views/Home.js";
import { CercaAule } from "./views/CercaAule.js";
import { Piano } from "./views/Piano.js";
import { GestioneUtenti } from "./views/GestioneUtenti.js";
import { GestioneAule } from "./views/GestioneAule.js";
import { NonTrovata } from "./views/NonTrovata.js";
const { createRouter, createWebHashHistory } = VueRouter;
export const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: "/", component: Home },
        { path: "/cerca", component: CercaAule },
        { path: "/piano/:id", component: Piano, props: true },
        { path: "/gestione-utenti", component: GestioneUtenti, meta: { requiresAuth: true, role: 'amministrazione' } },
        { path: "/gestione-aule", component: GestioneAule, meta: { requiresAuth: true, role: 'amministrazione' } },
        { path: "/:pathMatch(.*)*", component: NonTrovata }
    ]
});

router.beforeEach(to => {
    if (to.meta.requiresAuth && !auth.utente) {
        return "/";
    }
    if (to.meta.role && auth.utente?.ruolo !== to.meta.role) {
        return "/";
    }
});
