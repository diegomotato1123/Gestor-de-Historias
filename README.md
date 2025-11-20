# Gestor de Historias Académicas - SENA

Sistema web para gestionar y buscar historias académicas almacenadas en carpetas comprimidas (ZIP) con archivos PDF.

## Características

- 📁 Subida de carpetas comprimidas (ZIP)
- 📄 Extracción automática de archivos PDF
- 🔍 Búsqueda rápida y eficiente
- 📊 Vista previa de documentos
- 💾 Almacenamiento optimizado
- 🎨 Interfaz moderna y fluida

## Instalación

1. Instalar dependencias:
```bash
npm install
```

2. Iniciar el servidor:
```bash
npm start
```

3. Abrir en el navegador:
```
http://localhost:3000
```

## Uso

1. **Subir historias**: Arrastra y suelta o selecciona un archivo ZIP que contenga PDFs
2. **Buscar**: Usa la barra de búsqueda para encontrar documentos por nombre, fecha o contenido
3. **Ver/Descargar**: Haz clic en cualquier documento para verlo o descargarlo

## Estructura

- `server.js` - Servidor Express
- `database.js` - Gestión de base de datos SQLite
- `public/` - Archivos estáticos (HTML, CSS, JS)
- `uploads/` - Archivos ZIP subidos
- `documents/` - PDFs extraídos y organizados

