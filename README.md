# Wise Plus - API de Tracking

API de seguimiento de envíos para Busplus.

## 🚀 Instalación Local

### Prerrequisitos
- Node.js 16.x o superior
- npm o yarn

### Pasos

1. **Clonar el repositorio**
   ```bash
   git clone <URL_DEL_REPOSITORIO> wise
   cd wise
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno**
   ```bash
   cp .env.example .env
   ```
   
   Edita el archivo `.env` y completa con tus credenciales:
   - `SERVICE_KEY`: Clave de servicio para autenticación
   - `CLAVE_ACCESO`: Clave de acceso de Busplus
   - `USUARIO`: Usuario de Busplus
   - `USUARIO_CLAVE`: Clave del usuario de Busplus
   - `PORT`: Puerto del servidor (por defecto: 3005)

4. **Ejecutar el servidor**
   ```bash
   npm start
   ```

   El servidor estará disponible en `http://localhost:3005`

## 📡 Endpoints

### POST /tracking
Consulta el estado de un envío por número de guía.

**Request:**
```json
{
  "apiKey": "tu_service_key",
  "numeroGuia": "123456789"
}
```

**Response:**
```json
{
  "mensaje": "Descripción del evento...",
  "origen": "Ciudad Origen",
  "destino": "Ciudad Destino",
  "entrega": "A Domicilio",
  "portes": "P",
  "bultos": 1,
  "estado": "En tránsito",
  "demorado": false,
  "objeto": { ... }
}
```

### GET /agencia
Obtiene información de una agencia por ID.

**Query Parameters:**
- `idAlerce`: ID de la agencia

**Ejemplo:**
```
GET /agencia?idAlerce=123
```

### GET /gps/:numeroViaje
Obtiene la posición GPS de un viaje.

**Ejemplo:**
```
GET /gps/123456
```

## 🔄 Deployment Automático

Este proyecto está configurado con GitHub Actions para deployment automático al servidor cuando se hace push a la rama `main`.

### Configuración del Servidor

1. Asegúrate de tener SSH configurado en tu servidor
2. Agrega los siguientes secrets en GitHub:
   - `SERVER_HOST`: IP o dominio del servidor
   - `SERVER_USER`: Usuario SSH del servidor
   - `SERVER_SSH_KEY`: Clave privada SSH para acceder al servidor
   - `SERVER_PATH`: Ruta donde está el proyecto en el servidor (ej: `/var/www/html/via/wise`)

## 📝 Desarrollo

### Estructura del Proyecto
```
wise/
├── server.js          # Servidor Express principal
├── package.json       # Dependencias y scripts
├── .env.example       # Ejemplo de variables de entorno
├── .gitignore         # Archivos ignorados por Git
└── README.md          # Este archivo
```

## 🔐 Seguridad

- Nunca subas el archivo `.env` al repositorio
- Mantén tus credenciales seguras
- Usa variables de entorno para configuración sensible

## 📄 Licencia

Ver archivo LICENSE para más detalles.

