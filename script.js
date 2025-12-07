

/* script.js
   Consolidación de scripts de Login.html, Public.html, Inicio.html y Bar.html
   Mantener tal cual para conservar comportamiento original.
*/

/* ------------------ Utilidades y sesión ------------------ */
async function fetchSession() {
    try {
        const res = await fetch("http://localhost:3000/session");
        return await res.json();
    } catch (e) {
        console.error("Error al obtener sesion:", e);
        return { logged: false };
    }
}

window.cerrarSesion = window.cerrarSesion || (async function () {
    try {
        await fetch("http://localhost:3000/logout");
    } catch (e) {
        console.warn("Error al cerrar sesion:", e);
    }
    window.location.href = "Login.html";
});

/* revisarSesion se reutiliza en varias páginas; la definimos una vez */
window.revisarSesion = window.revisarSesion || (async function () {
    const data = await fetchSession();
    const menu = document.getElementById("menu-lateral");
    if (!menu) return; // si la página no tiene menú lateral, salir

    if (data.logged) {
        menu.innerHTML = `
            <a href="Inicio.html">Inicio</a>
            <a href="Bar.html">Clubes destacados</a>
            <a href="Public.html">Publicar</a>
            <a href="#" onclick="cerrarSesion()">Cerrar sesion</a>
        `;
    } else {
        menu.innerHTML = `
            <a href="Inicio.html">Inicio</a>
            <a href="Bar.html">Clubes destacados</a>
            <a href="Login.html">Login</a>
        `;
    }
});

/* ------------------ Funciones específicas por página ------------------ */

/* Login: evita que usuarios ya logueados accedan al login */
async function evitarUsuariosLogueados() {
    const data = await fetchSession();
    if (data.logged) {
        window.location.href = "Public.html";
    }
}

/* Public: protege página (redirige si no está logueado) */
async function protegerPagina() {
    const data = await fetchSession();
    if (!data.logged) {
        window.location.href = "Login.html";
    }
}

/* Cargar datos para editar en Public.html */
async function cargarParaEditar() {
    const editarID = localStorage.getItem("editarID");
    if (!editarID) return;

    const btnPublicar = document.querySelector(".btn-publicar");
    if (btnPublicar) btnPublicar.innerText = "Actualizar";

    const btnCancelar = document.getElementById("btnCancelarEdicion");
    if (btnCancelar) btnCancelar.style.display = "block";

    try {
        const res = await fetch("http://localhost:3000/publicaciones/" + editarID);
        const datos = await res.json();

        document.getElementById("nombre_bar").value = datos.nombre_bar || "";
        document.getElementById("imagen_url").value = datos.imagen_url || "";
        document.getElementById("descripcion").value = datos.descripcion || "";
        document.getElementById("pie_carta").value = datos.pie_carta || "";
    } catch (e) {
        console.warn("Error cargando publicación para editar:", e);
    }
}

/* Inicio: funciones para cargar publicaciones y acciones globales */
window.modificarPublicacion = function (id) {
    localStorage.setItem("editarID", id);
    window.location.href = "Public.html";
};

window.eliminarPublicacion = async function (id) {
    if (!confirm("¿Seguro que deseas eliminar esta publicación?")) return;
    try {
        const res = await fetch(`http://localhost:3000/publicaciones/${id}`, { method: "DELETE" });
        const data = await res.json();
        if (data.ok) {
            alert("Publicación eliminada");
            if (typeof cargarPublicaciones === "function") cargarPublicaciones();
        } else {
            alert("Error al eliminar");
        }
    } catch (e) {
        console.error("Error eliminando publicación:", e);
        alert("Error al eliminar");
    }
};

async function cargarPublicaciones() {
    const cont = document.getElementById("contenedorTarjetas");
    if (!cont) return;

    try {
        const sesion = await fetchSession();
        const logueado = sesion.logged;

        const res = await fetch("http://localhost:3000/publicaciones");
        const publicaciones = await res.json();

        cont.innerHTML = "";

        publicaciones.forEach(pub => {
            cont.innerHTML += `
                <div class="col-md-6 col-lg-3">
                    <article class="article-card">
                        <img src="${pub.imagen_url}" class="d-block w-100" style="height:220px; object-fit:cover;">
                        <div class="article-content">
                            <h3 class="article-title">${pub.nombre_bar}</h3>
                            <p class="article-description">${pub.descripcion}</p>
                            <p class="article-zone">${pub.pie_carta}</p>

                            ${logueado ? `
                            <div class="mt-3 d-flex flex-column gap-2">
                                <button class="btn btn-warning w-100" onclick="modificarPublicacion(${pub.id})">
                                    Modificar
                                </button>
                                <button class="btn btn-danger w-100" onclick="eliminarPublicacion(${pub.id})">
                                    Eliminar
                                </button>
                            </div>
                            ` : ""}
                        </div>
                    </article>
                </div>
            `;
        });
    } catch (e) {
        console.error("Error cargando publicaciones:", e);
    }
}

/* ------------------ Manejo del menú lateral (botón) ------------------ */
/* initMenuToggle - versión robusta con diagnóstico y fallback */
function initMenuToggle() {
    // función que realmente enlaza el listener
    const attach = (btn, menu) => {
        if (!btn || !menu) {
            console.warn("initMenuToggle.attach: elementos ausentes", { btn, menu });
            return;
        }
        if (btn.dataset.menuInitialized) return;
        btn.addEventListener("click", () => {
            try {
                // Usamos getComputedStyle para saber el valor actual (más fiable)
                const currentLeft = window.getComputedStyle(menu).left;
                // si no hay valor, lo tratamos como cerrado
                if (currentLeft === "0px") {
                    menu.style.left = "-250px";
                } else {
                    menu.style.left = "0px";
                }
            } catch (err) {
                console.error("Error al togglear menu:", err);
            }
        });
        btn.dataset.menuInitialized = "true";
        console.log("initMenuToggle: listener adjuntado al boton del menu.");
    };

    // intento inmediato
    const btn = document.querySelector(".menu-btn");
    const menu = document.getElementById("menu-lateral");

    if (btn && menu) {
        attach(btn, menu);
        return;
    }

    // si no existen aún, instalar un observer que detecte cuando aparezcan (hasta 5s)
    console.warn("initMenuToggle: botón o menu no encontrados en el momento. Instalando observer para esperar elementos...");
    const observer = new MutationObserver((mutations, obs) => {
        const btnNow = document.querySelector(".menu-btn");
        const menuNow = document.getElementById("menu-lateral");
        if (btnNow && menuNow) {
            attach(btnNow, menuNow);
            obs.disconnect();
        }
    });

    observer.observe(document.documentElement || document.body, { childList: true, subtree: true });

    // timeout de seguridad: si a los 5s no aparecen, avisar en consola y desconectar
    setTimeout(() => {
        if (!document.querySelector(".menu-btn") || !document.getElementById("menu-lateral")) {
            console.error("initMenuToggle: después de 5s los elementos no aparecieron. Revisa que tu HTML tenga `.menu-btn` e `#menu-lateral` y que no haya errores JS anteriores.");
            observer.disconnect();
        }
    }, 5000);
}


/* ------------------ Handlers de formularios (Login y Publicar) ------------------ */
function initLoginForm() {
    const form = document.getElementById("formLogin");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const usuario = document.getElementById("usuario").value;
        const contrasena = document.getElementById("contrasena").value;

        try {
            const respuesta = await fetch("http://localhost:3000/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ usuario, contrasena })
            });

            const data = await respuesta.json();

            if (data.ok) {
                window.location.href = "Public.html";
            } else {
                const msg = document.getElementById("mensajeError");
                if (msg) msg.innerText = data.mensaje || "Credenciales invalidas.";
            }
        } catch (error) {
            console.error("Error fetch login:", error);
            const msg = document.getElementById("mensajeError");
            if (msg) msg.innerText = "Error al conectar con el servidor.";
        }
    });
}

function initPublicarForm() {
    const form = document.getElementById("formPublicar");
    if (!form) return;

    // cancelar edición
    const btnCancelar = document.getElementById("btnCancelarEdicion");
    if (btnCancelar && !btnCancelar.dataset.cancelInit) {
        btnCancelar.addEventListener("click", () => {
            localStorage.removeItem("editarID");
            document.getElementById("nombre_bar").value = "";
            document.getElementById("imagen_url").value = "";
            document.getElementById("descripcion").value = "";
            document.getElementById("pie_carta").value = "";
            const btnPublicar = document.querySelector(".btn-publicar");
            if (btnPublicar) btnPublicar.innerText = "Publicar";
            btnCancelar.style.display = "none";
        });
        btnCancelar.dataset.cancelInit = "true";
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const datos = {
            nombre_bar: document.getElementById("nombre_bar").value,
            imagen_url: document.getElementById("imagen_url").value,
            descripcion: document.getElementById("descripcion").value,
            pie_carta: document.getElementById("pie_carta").value
        };

        const editarID = localStorage.getItem("editarID");

        let url = "http://localhost:3000/publicar";
        let metodo = "POST";

        if (editarID) {
            url = "http://localhost:3000/publicaciones/" + editarID;
            metodo = "PUT";
        }

        try {
            const res = await fetch(url, {
                method: metodo,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(datos)
            });

            const data = await res.json();

            if (data.ok) {
                localStorage.removeItem("editarID");
                window.location.href = "Inicio.html";
            } else {
                alert("Error al guardar");
            }
        } catch (e) {
            console.error("Error guardando publicacion:", e);
            alert("Error al guardar");
        }
    });
}

/* ------------------ Inicialización por página (mantiene comportamiento original) ------------------ */
(function pageInitDispatcher() {
    // Inicializar toggle del menú si existe en la página
    const onReady = () => {
        initMenuToggle();
        initLoginForm();
        initPublicarForm();
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", onReady);
    } else {
        // ya estamos listos (script colocado al final), ejecutar inmediatamente
        onReady();
    }

    // Llamadas que en los HTML originales se ejecutaban inmediatamente
    const path = window.location.pathname.split("/").pop(); // e.g. Login.html

    if (path === "Login.html" || path === "" && window.location.href.includes("Login.html")) {
        // Login.html original ejecutaba: evitarUsuariosLogueados(); revisarSesion();
        evitarUsuariosLogueados();
        window.revisarSesion && window.revisarSesion();
    }

    if (path === "Public.html") {
        // Public.html original ejecutaba: protegerPagina(); revisarSesion(); cargarParaEditar(); (y form handlers)
        protegerPagina();
        window.revisarSesion && window.revisarSesion();
        cargarParaEditar();
    }

    if (path === "Inicio.html" || path === "" && window.location.href.includes("Inicio.html")) {
        // Inicio.html original ejecutaba: revisarSesion(); cargarPublicaciones();
        window.revisarSesion && window.revisarSesion();
        cargarPublicaciones();
    }

    if (path === "Bar.html") {
        // Bar.html original ejecutaba: revisarSesion();
        window.revisarSesion && window.revisarSesion();
    }
})();
