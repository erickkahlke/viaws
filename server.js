const express = require("express");
const axios = require("axios");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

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

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
