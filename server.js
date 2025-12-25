require('dotenv').config({ path: __dirname + '/.env' });
const API_KEY = process.env.SERVICE_KEY;
console.log('Clave cargada:', API_KEY);

const express = require("express");

const axios = require("axios");

const app = express();

app.use((req, res, next) => {
    console.log("🔍 Host de la solicitud:", req.headers.host);
    next();
});

const PORT = process.env.PORT || 3005;

// Middleware para manejar JSON
app.use(express.json());

app.post("/tracking", async (req, res) => {
    const { apiKey, numeroGuia } = req.body;

    // Validar API Key
    if (apiKey !== process.env.SERVICE_KEY) {
        return res.status(401).json({ error: "API Key inválida" });
    }

    // Validar Número de guía
    if (!numeroGuia) {
        return res.status(400).json({ error: "El número de guía es obligatorio" });
    }

    try {
        // Autenticarse en la API de Busplus
        const authResponse = await axios.post(
            process.env.API_AUTH_URL,
            {
                clave_acceso: process.env.CLAVE_ACCESO,
                usuario: process.env.USUARIO,
                usuario_clave: process.env.USUARIO_CLAVE,
            },
            {
                headers: {
                    // "Service_Key": process.env.SERVICE_KEY,
                    "Content-Type": "application/json; charset=utf8",
                },
            }
        );

        const token = authResponse.data.key;
        if (!token) {
            return res.status(500).json({ error: "Error al obtener el token de autenticación" });
        }

        // Realizar la consulta del número de guía
        const trackingResponse = await axios.get(
            `${process.env.API_TRACKING_URL}?NumeroEnvio=${numeroGuia}`,
            {
                headers: {
                    "x-api-key": token,
                },
            }
        );

        const objeto = trackingResponse.data.ok[0]?.objeto;
        if (!objeto) {
            return res.status(404).json({ error: "No se encontraron datos para esta guía." });
        }

        // Determinar entrega según codigoServicio
        const codigosDomicilio = ["0001", "1003", "1004", "4000", "4001"];
        const entrega = codigosDomicilio.includes(objeto.codigoServicio) ? "A Domicilio" : "En Agencia";

        // Obtener parámetros adicionales
        const portes = objeto.portes;
        const bultos = objeto.numeroTotalPiezas;

        // Determinar el estado a partir de los eventos
        const listaEventos = objeto.listaEventos || [];

        let estado = "En tránsito"; // Default si no se cumplen otras condiciones
        let tieneRCPV = false;
        let tieneENTR = false;
        let tieneANCO = false;

        for (const evento of listaEventos) {
            if (evento.tipoEvento === "RCPV") tieneRCPV = true;
            if (evento.tipoEvento === "ENTR") tieneENTR = true;
            if (evento.tipoEvento === "ANCO") tieneANCO = true;
        }

        if (tieneENTR && !tieneANCO) {
            estado = "Entregada";
        } else if (tieneRCPV && !tieneENTR) {
            estado = "Recibida en destino";
        }

        // Determinar si está demorado (más de 72 horas sin movimiento y en tránsito)
        let demorado = false;
        if (estado === "En tránsito" && listaEventos.length > 0) {
            const ultimoEvento = listaEventos[0]; // Último evento (más reciente)
            const [dia, mes, añoHora] = ultimoEvento.fechaEvento.split("/");
            const [año, hora] = añoHora.split(" ");
            
            // Convertimos la fecha correctamente a formato UTC
            const ultimoEventoFecha = new Date(`${año}-${mes}-${dia}T${hora}:00-03:00`); // Argentina GMT-3
            const ahora = new Date();

            const diferenciaHoras = (ahora.getTime() - ultimoEventoFecha.getTime()) / (1000 * 60 * 60); // Diferencia en horas
            if (diferenciaHoras > 72) {
                demorado = true;
            }
        }

        // Generar el mensaje consolidado
        const mensaje = listaEventos
            .map((evento) => {
                return `Descripción: ${evento.descripcion}\n` +
                       `Fecha: ${evento.fechaEvento}\n` +
                       `Lugar: ${evento.deleNombre}\n`;
            })
            .join("\n-------------------------\n");

        // Responder con los datos consolidados, incluyendo el objeto completo
        res.status(200).json({
            mensaje,
            origen: objeto.poblacionRemitente,
            destino: objeto.poblacionDestinatario,
            entrega,
            portes,
            bultos,
            estado,
            demorado,
            objeto // Agregado: Devuelve todo el objeto completo de Busplus
        });
    } catch (error) {
        console.error("Error en el proceso:", error.message);
        res.status(500).json({ error: "Error interno del servidor" });
    }
});

app.get("/agencia", async (req, res) => {
    const idAlerce = req.query.idAlerce;

    if (!idAlerce) {
        return res.status(400).json({ error: "El parámetro idAlerce es obligatorio" });
    }

    try {
        // Autenticarse con Busplus
        const authResponse = await axios.post(
            process.env.API_AUTH_URL,
            {
                clave_acceso: process.env.CLAVE_ACCESO,
                usuario: process.env.USUARIO,
                usuario_clave: process.env.USUARIO_CLAVE,
            },
            {
                headers: {
                    "Content-Type": "application/json; charset=utf8",
                },
            }
        );

        const token = authResponse.data.key;
        if (!token) {
            return res.status(500).json({ error: "Error al obtener el token de autenticación" });
        }

        // Construir URL y loguearla
        const urlFinal = `${process.env.API_AGENCIAS_URL}${idAlerce}`;
        console.log("🔗 URL consultada:", urlFinal);

        // Consultar API de agencias con x-api-key
        const agenciaResponse = await axios.get(urlFinal, {
            headers: {
                "x-api-key": token,
                "Content-Type": "application/json",
            },
        });

        // Devolver tal cual la respuesta
        res.status(200).json(agenciaResponse.data);

    } catch (error) {
        console.error("❌ Error en el endpoint /agencia:", error.message);
        if (error.response) {
            console.error("🔍 Respuesta de Busplus:", error.response.data);
            console.error("📡 Código de estado:", error.response.status);
        } else if (error.request) {
            console.error("📭 Sin respuesta de Busplus:", error.request);
        } else {
            console.error("⚙️ Error en la configuración:", error.message);
        }

        res.status(500).json({ error: "Error al consultar los datos de la agencia" });
    }
});

app.get("/gps/:numeroViaje", async (req, res) => {
	console.log("recibida peticion GPS")
    const { numeroViaje } = req.params;

    if (!numeroViaje) {
        return res.status(400).json({ error: "El número de viaje es obligatorio" });
    }

    try {
        // Autenticarse con Busplus
        const authResponse = await axios.post(
            process.env.API_AUTH_URL,
            {
                clave_acceso: process.env.CLAVE_ACCESO,
                usuario: process.env.USUARIO,
                usuario_clave: process.env.USUARIO_CLAVE,
            },
            {
                headers: {
                    "Content-Type": "application/json; charset=utf8",
                },
            }
        );

        const token = authResponse.data.key;
        if (!token) {
            return res.status(500).json({ error: "Error al obtener el token de autenticación" });
        }

        // Construir URL para consultar posicionamiento
        const urlGPS = `https://ws.busplus.com.ar//viajes/posicionamiento?cam=${numeroViaje}`;
        console.log("🔗 URL GPS consultada:", urlGPS);

        // Consultar API de posicionamiento GPS
        const gpsResponse = await axios.get(urlGPS, {
            headers: {
                "x-api-key": token,
                "Content-Type": "application/json",
            },
        });

        // Devolver tal cual la respuesta de Busplus
        res.status(200).json(gpsResponse.data);

    } catch (error) {
        console.error("❌ Error en el endpoint /gps:", error.message);
        if (error.response) {
            console.error("🔍 Respuesta de Busplus:", error.response.data);
            console.error("📡 Código de estado:", error.response.status);
        } else if (error.request) {
            console.error("📭 Sin respuesta de Busplus:", error.request);
        } else {
            console.error("⚙️ Error en la configuración:", error.message);
        }

        res.status(500).json({ error: "Error al consultar la posición GPS del viaje" });
    }
});


// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
