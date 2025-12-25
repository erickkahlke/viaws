# 📋 Instrucciones para Configurar GitHub y Clonar el Proyecto

## Paso 1: Crear el Repositorio en GitHub

1. Ve a [GitHub](https://github.com) e inicia sesión
2. Haz clic en el botón **"New"** o **"+"** → **"New repository"**
3. Configura el repositorio:
   - **Nombre**: `wise` (o el que prefieras)
   - **Descripción**: "API de tracking Wise Plus"
   - **Visibilidad**: Privado (recomendado) o Público
   - **NO** inicialices con README, .gitignore o licencia (ya los tenemos)
4. Haz clic en **"Create repository"**

## Paso 2: Conectar el Repositorio Local con GitHub

En el servidor, ejecuta estos comandos (reemplaza `TU_USUARIO` y `TU_REPOSITORIO`):

```bash
cd /var/www/html/via/wise
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git branch -M main
git push -u origin main
```

Si GitHub te pide autenticación, puedes usar:
- **Personal Access Token** (recomendado): Ve a GitHub → Settings → Developer settings → Personal access tokens → Generate new token
- O configura SSH keys para una autenticación más segura

## Paso 3: Clonar el Proyecto en tu Computadora Local

En tu computadora local, ejecuta:

```bash
git clone https://github.com/TU_USUARIO/TU_REPOSITORIO.git wise
cd wise
npm install
cp .env.example .env
```

Luego edita el archivo `.env` con tus credenciales.

## Paso 4: Configurar GitHub Actions para Deployment Automático

Para que los cambios se publiquen automáticamente en el servidor:

1. Ve a tu repositorio en GitHub
2. Ve a **Settings** → **Secrets and variables** → **Actions**
3. Haz clic en **"New repository secret"** y agrega estos secrets:

   - **SERVER_HOST**: La IP o dominio de tu servidor (ej: `192.168.1.100` o `servidor.com`)
   - **SERVER_USER**: El usuario SSH del servidor (ej: `root` o `usuario`)
   - **SERVER_SSH_KEY**: Tu clave privada SSH (la que usas para conectarte al servidor)
   - **SERVER_PATH**: La ruta donde está el proyecto (ej: `/var/www/html/via/wise`)

### Obtener tu clave SSH privada

En tu computadora local, ejecuta:
```bash
cat ~/.ssh/id_rsa
```

Si no tienes una clave SSH, créala con:
```bash
ssh-keygen -t rsa -b 4096 -C "tu_email@example.com"
```

Luego copia la clave pública al servidor:
```bash
ssh-copy-id usuario@servidor
```

## Paso 5: Flujo de Trabajo

### Trabajar Localmente

1. **Hacer cambios** en tu computadora local
2. **Probar localmente**:
   ```bash
   npm start
   ```
3. **Commit y push**:
   ```bash
   git add .
   git commit -m "Descripción de los cambios"
   git push origin main
   ```

### Deployment Automático

Cuando hagas `git push` a la rama `main`, GitHub Actions automáticamente:
1. Hará pull del código en el servidor
2. Instalará las dependencias
3. Reiniciará la aplicación (si usas PM2) o la iniciará

### Verificar el Deployment

Puedes ver el estado del deployment en GitHub:
- Ve a tu repositorio → **Actions**
- Verás el historial de deployments y su estado

## Paso 6: Configurar PM2 (Opcional pero Recomendado)

Para gestionar el proceso del servidor de forma más robusta:

```bash
# En el servidor
npm install -g pm2
pm2 start server.js --name wise
pm2 save
pm2 startup
```

Esto asegurará que la aplicación se reinicie automáticamente si el servidor se reinicia.

## 🔧 Solución de Problemas

### Error: "Permission denied (publickey)"
- Asegúrate de que la clave SSH esté correctamente configurada
- Verifica que el secret `SERVER_SSH_KEY` contenga la clave privada completa

### Error: "git pull failed"
- Verifica que el usuario SSH tenga permisos de escritura en `SERVER_PATH`
- Asegúrate de que el repositorio esté correctamente clonado en el servidor

### La aplicación no se reinicia
- Verifica que PM2 esté instalado y configurado
- O modifica el workflow para usar otro método de reinicio

## 📝 Notas Importantes

- **Nunca subas el archivo `.env`** al repositorio (está en .gitignore)
- Mantén tus **secrets de GitHub** seguros y actualizados
- El archivo `.env.example` muestra qué variables necesitas configurar
- Siempre prueba localmente antes de hacer push

