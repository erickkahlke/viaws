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
                    "Service_Key": process.env.SERVICE_KEY,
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

        const listaEventos =
            trackingResponse.data &&
            trackingResponse.data.ok &&
            trackingResponse.data.ok[0] &&
            trackingResponse.data.ok[0].objeto &&
            trackingResponse.data.ok[0].objeto.listaEventos;

        if (!listaEventos || listaEventos.length === 0) {
            return res.status(404).json({ error: "No se encontraron eventos para esta guía." });
        }

        // Ordenar eventos por fechaEvento
        //listaEventos.sort((a, b) => new Date(a.fechaEvento) - new Date(b.fechaEvento));

        // Generar el mensaje consolidado
        const mensaje = listaEventos
            .map((evento) => {
                return `Descripción: ${evento.descripcion}\n` +
                        `Fecha: ${evento.fechaEvento}\n` +
                       `Lugar: ${evento.deleNombre}\n`;
            })
            .join("\n-------------------------\n");
        const origen = trackingResponse.data.ok[0].objeto.poblacionRemitente
        const destino = trackingResponse.data.ok[0].objeto.poblacionDestinatario
        res.status(200).json({ mensaje, origen, destino });
    } catch (error) {
        console.error("Error en el proceso:", error.message);
        res.status(500).json({ error: "Error interno del servidor" });
    }
});

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});