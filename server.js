const session = require("express-session");

const express = require("express");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Conexión con MariaDB
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",       
    database: "clubes"
});

// Probar conexión
db.connect(err => {
    if (err) {
        console.log("Error al conectar con MySQL:", err);
        return;
    }
    console.log("Conectado a MariaDB");
});

// -----------------------------
//        LOGIN ENDPOINT
// -----------------------------
app.use(session({
    secret: "mi_clave_secreta_123",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 } // 1 hora
}));


app.post("/login", (req, res) => {
    const { usuario, contrasena } = req.body;

    const sql = "SELECT * FROM usuarios WHERE usuario = ?";
    db.query(sql, [usuario], (err, results) => {
        if (err) return res.json({ ok: false, mensaje: "Error interno" });

        if (results.length === 0) {
            return res.json({ ok: false, mensaje: "Usuario no encontrado" });
        }

        const user = results[0];

        // Comparación directa SIN bcrypt
        if (contrasena !== user.contrasena) {
            return res.json({ ok: false, mensaje: "Contraseña incorrecta" });
        }

        // Guardamos sesión
        req.session.user = {
            id: user.id,
            usuario: user.usuario
        };

        return res.json({ ok: true });
    });
});

app.get("/session", (req, res) => {
    if (req.session.user) {
        res.json({ logged: true, user: req.session.user });
    } else {
        res.json({ logged: false });
    }
});

app.get("/logout", (req, res) => {
    req.session.destroy();
    res.json({ ok: true });
});



// -----------------------------
//  Servir archivos estáticos
// -----------------------------
app.use(express.static(path.join(__dirname, "public")));
// Asegúrate de poner tus HTML en /public

// Iniciar servidor
app.listen(3000, () => {
    console.log("Servidor corriendo en http://localhost:3000/inicio.html");
});

// PUBLICAR:
app.post("/publicar", (req, res) => {
    const { nombre_bar, imagen_url, descripcion, pie_carta } = req.body;

    if (!nombre_bar || !imagen_url || !descripcion || !pie_carta) {
        return res.json({ ok: false, mensaje: "Completa todos los campos" });
    }

    const sql = `
        INSERT INTO publicaciones (nombre_bar, imagen_url, descripcion, pie_carta)
        VALUES (?, ?, ?, ?)
    `;

    db.query(sql, [nombre_bar, imagen_url, descripcion, pie_carta], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ ok: false, mensaje: "Error al guardar en la base de datos" });
        }

        return res.json({ ok: true, id: result.insertId });
    });
});

app.get("/publicaciones", (req, res) => {
    db.query("SELECT * FROM publicaciones ORDER BY fecha DESC", (err, results) => {
        if (err) return res.json({ ok: false });
        res.json(results);
    });
});

//DELETE
app.delete("/publicaciones/:id", (req, res) => {
    const id = req.params.id;

    db.query("DELETE FROM publicaciones WHERE id = ?", [id], (err) => {
        if (err) return res.json({ ok: false });

        res.json({ ok: true });
    });
});


app.get("/publicaciones/:id", (req, res) => {
    const id = req.params.id;

    db.query("SELECT * FROM publicaciones WHERE id = ?", [id], (err, results) => {
        if (err || results.length === 0) return res.json({ ok: false });
        res.json(results[0]);
    });
});


//ACTUALIZAR
app.put("/publicaciones/:id", (req, res) => {
    const id = req.params.id;
    const { nombre_bar, imagen_url, descripcion, pie_carta } = req.body;

    const sql = `
        UPDATE publicaciones
        SET nombre_bar=?, imagen_url=?, descripcion=?, pie_carta=?
        WHERE id=?
    `;

    db.query(sql, [nombre_bar, imagen_url, descripcion, pie_carta, id], (err) => {
        if (err) return res.json({ ok: false });

        res.json({ ok: true });
    });
});
