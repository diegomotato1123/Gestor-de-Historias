# Instrucciones de Uso - Gestor de Historias Académicas SENA

## 🚀 Inicio Rápido

### 1. Instalación
```bash
npm install
```

### 2. Iniciar el Servidor
```bash
npm start
```

El servidor se iniciará en: `http://localhost:3000`

## 📋 Funcionalidades

### Subir Historias Académicas
1. **Arrastrar y Soltar**: Arrastra un archivo ZIP directamente al área de carga
2. **Seleccionar Archivo**: Haz clic en "Seleccionar Archivo" y elige tu ZIP
3. El sistema extraerá automáticamente todos los PDFs del ZIP
4. Los documentos se organizarán y se indexarán para búsqueda rápida

### Buscar Documentos
- Usa la barra de búsqueda para encontrar documentos por:
  - Nombre del archivo
  - Fecha de subida
  - Carpeta de origen (nombre del ZIP)
- La búsqueda es en tiempo real y muy rápida

### Ver Documentos
- Haz clic en "Ver" para abrir el PDF en un visor integrado
- Puedes ver el documento sin descargarlo

### Descargar Documentos
- Desde la vista previa, haz clic en "Descargar"
- O descarga directamente desde la lista

### Eliminar Documentos
- Haz clic en "Eliminar" en cualquier documento
- Confirma la acción
- El documento se eliminará de la base de datos y del sistema de archivos

### Cambiar Vista
- **Vista de Cuadrícula** (⊞): Ideal para ver muchos documentos
- **Vista de Lista** (☰): Ideal para ver más detalles

## 📁 Estructura de Archivos

- `uploads/` - Archivos ZIP temporales (se eliminan después de extraer)
- `documents/` - PDFs extraídos y organizados
- `historias.db` - Base de datos SQLite con índice de documentos

## ⚙️ Requisitos

- Node.js 14 o superior
- Espacio en disco suficiente para almacenar los PDFs

## 🔒 Seguridad

- Los archivos ZIP se eliminan automáticamente después de extraer
- Solo se procesan archivos PDF dentro de los ZIPs
- Tamaño máximo de archivo: 500MB

## 💡 Consejos

1. **Organización**: Nombra tus archivos ZIP de manera descriptiva, ya que el nombre se guarda como "carpeta de origen"
2. **Búsqueda**: Usa palabras clave del nombre del documento para encontrar rápidamente
3. **Vista**: Cambia entre vista de cuadrícula y lista según tus necesidades
4. **Estadísticas**: Revisa el total de documentos y el espacio usado en el encabezado

## 🐛 Solución de Problemas

### El servidor no inicia
- Verifica que el puerto 3000 no esté en uso
- Asegúrate de haber ejecutado `npm install`

### No se extraen PDFs
- Verifica que el ZIP contenga archivos PDF
- Asegúrate de que los PDFs no estén en subcarpetas muy anidadas

### Error al buscar
- Verifica la conexión a la base de datos
- Reinicia el servidor si es necesario

