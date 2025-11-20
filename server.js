const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const yauzl = require('yauzl');
const cors = require('cors');
const { 
  insertarDocumento, 
  buscarDocumentos, 
  obtenerTodosDocumentos,
  obtenerDocumentoPorId,
  eliminarDocumento,
  obtenerEstadisticas
} = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));
app.use(cors());

// Directorios
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DOCUMENTS_DIR = path.join(__dirname, 'documents');

// Crear directorios si no existen
fs.ensureDirSync(UPLOADS_DIR);
fs.ensureDirSync(DOCUMENTS_DIR);

// Configuración de Multer para subir archivos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 500 * 1024 * 1024 } // 500MB máximo
});

// Función para extraer ZIP
function extraerZIP(zipPath, carpetaDestino) {
  return new Promise((resolve, reject) => {
    yauzl.open(zipPath, { lazyEntries: true }, (err, zipfile) => {
      if (err) {
        reject(err);
        return;
      }

      const documentos = [];
      let entriesProcessed = 0;
      let totalEntries = 0;

      zipfile.readEntry();
      
      zipfile.on('entry', (entry) => {
        totalEntries++;
        
        // Solo procesar archivos PDF
        if (entry.fileName.toLowerCase().endsWith('.pdf')) {
          zipfile.openReadStream(entry, (err, readStream) => {
            if (err) {
              zipfile.readEntry();
              return;
            }

            const nombreArchivo = path.basename(entry.fileName);
            const rutaDestino = path.join(carpetaDestino, nombreArchivo);
            
            // Si el archivo ya existe, agregar sufijo único
            let rutaFinal = rutaDestino;
            let contador = 1;
            while (fs.existsSync(rutaFinal)) {
              const ext = path.extname(nombreArchivo);
              const nombre = path.basename(nombreArchivo, ext);
              rutaFinal = path.join(carpetaDestino, `${nombre}_${contador}${ext}`);
              contador++;
            }

            const writeStream = fs.createWriteStream(rutaFinal);
            readStream.pipe(writeStream);

            writeStream.on('close', () => {
              const stats = fs.statSync(rutaFinal);
              documentos.push({
                nombreOriginal: nombreArchivo,
                nombreArchivo: path.basename(rutaFinal),
                rutaArchivo: rutaFinal,
                tamano: stats.size,
                carpetaOrigen: path.basename(zipPath)
              });
              
              entriesProcessed++;
              if (entriesProcessed === totalEntries) {
                zipfile.close();
                resolve(documentos);
              }
            });

            writeStream.on('error', (err) => {
              entriesProcessed++;
              if (entriesProcessed === totalEntries) {
                zipfile.close();
                resolve(documentos);
              }
            });
          });
        } else {
          entriesProcessed++;
          if (entriesProcessed === totalEntries) {
            zipfile.close();
            resolve(documentos);
          }
        }

        zipfile.readEntry();
      });

      zipfile.on('end', () => {
        if (totalEntries === 0) {
          resolve([]);
        }
      });

      zipfile.on('error', reject);
    });
  });
}

// Rutas API

// Subir archivo ZIP
app.post('/api/upload', upload.single('archivo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se subió ningún archivo' });
    }

    const zipPath = req.file.path;
    const carpetaDestino = DOCUMENTS_DIR;

    // Extraer PDFs del ZIP
    const documentos = await extraerZIP(zipPath, carpetaDestino);

    if (documentos.length === 0) {
      // Eliminar ZIP si no contiene PDFs
      fs.unlinkSync(zipPath);
      return res.status(400).json({ error: 'El archivo ZIP no contiene PDFs' });
    }

    // Insertar documentos en la base de datos
    const documentosGuardados = [];
    for (const doc of documentos) {
      const guardado = await insertarDocumento(doc);
      documentosGuardados.push(guardado);
    }

    // Eliminar ZIP después de extraer
    fs.unlinkSync(zipPath);

    res.json({
      mensaje: `Se extrajeron ${documentosGuardados.length} documento(s)`,
      documentos: documentosGuardados
    });
  } catch (error) {
    console.error('Error al procesar ZIP:', error);
    res.status(500).json({ error: 'Error al procesar el archivo ZIP' });
  }
});

// Buscar documentos
app.get('/api/buscar', async (req, res) => {
  try {
    const termino = req.query.q || '';
    
    let documentos;
    if (termino.trim() === '') {
      documentos = await obtenerTodosDocumentos();
    } else {
      documentos = await buscarDocumentos(termino);
    }

    res.json(documentos);
  } catch (error) {
    console.error('Error al buscar:', error);
    res.status(500).json({ error: 'Error al buscar documentos' });
  }
});

// Obtener todos los documentos
app.get('/api/documentos', async (req, res) => {
  try {
    const documentos = await obtenerTodosDocumentos();
    res.json(documentos);
  } catch (error) {
    console.error('Error al obtener documentos:', error);
    res.status(500).json({ error: 'Error al obtener documentos' });
  }
});

// Obtener un documento por ID
app.get('/api/documentos/:id', async (req, res) => {
  try {
    const documento = await obtenerDocumentoPorId(req.params.id);
    
    if (!documento) {
      return res.status(404).json({ error: 'Documento no encontrado' });
    }

    if (!fs.existsSync(documento.ruta_archivo)) {
      return res.status(404).json({ error: 'Archivo físico no encontrado' });
    }

    res.json(documento);
  } catch (error) {
    console.error('Error al obtener documento:', error);
    res.status(500).json({ error: 'Error al obtener documento' });
  }
});

// Descargar documento
app.get('/api/documentos/:id/descargar', async (req, res) => {
  try {
    const documento = await obtenerDocumentoPorId(req.params.id);
    
    if (!documento) {
      return res.status(404).json({ error: 'Documento no encontrado' });
    }

    if (!fs.existsSync(documento.ruta_archivo)) {
      return res.status(404).json({ error: 'Archivo físico no encontrado' });
    }

    res.download(documento.ruta_archivo, documento.nombre_original);
  } catch (error) {
    console.error('Error al descargar:', error);
    res.status(500).json({ error: 'Error al descargar documento' });
  }
});

// Eliminar documento
app.delete('/api/documentos/:id', async (req, res) => {
  try {
    await eliminarDocumento(req.params.id);
    res.json({ mensaje: 'Documento eliminado correctamente' });
  } catch (error) {
    console.error('Error al eliminar:', error);
    res.status(500).json({ error: 'Error al eliminar documento' });
  }
});

// Obtener estadísticas
app.get('/api/estadisticas', async (req, res) => {
  try {
    const stats = await obtenerEstadisticas();
    res.json(stats);
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

