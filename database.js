const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs-extra');

const DB_PATH = path.join(__dirname, 'historias.db');

// Asegurar que el directorio existe
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error al conectar con la base de datos:', err.message);
  } else {
    console.log('Conectado a la base de datos SQLite');
    initDatabase();
  }
});

function initDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS documentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre_original TEXT NOT NULL,
      nombre_archivo TEXT NOT NULL,
      ruta_archivo TEXT NOT NULL,
      fecha_subida DATETIME DEFAULT CURRENT_TIMESTAMP,
      tamano INTEGER,
      carpeta_origen TEXT,
      UNIQUE(ruta_archivo)
    )
  `, (err) => {
    if (err) {
      console.error('Error al crear tabla:', err.message);
    }
  });

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_nombre ON documentos(nombre_original);
  `);

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_fecha ON documentos(fecha_subida);
  `);
}

function insertarDocumento(documento) {
  return new Promise((resolve, reject) => {
    const { nombreOriginal, nombreArchivo, rutaArchivo, tamano, carpetaOrigen } = documento;
    
    db.run(
      `INSERT OR REPLACE INTO documentos 
       (nombre_original, nombre_archivo, ruta_archivo, tamano, carpeta_origen) 
       VALUES (?, ?, ?, ?, ?)`,
      [nombreOriginal, nombreArchivo, rutaArchivo, tamano, carpetaOrigen],
      function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, ...documento });
        }
      }
    );
  });
}

function buscarDocumentos(termino) {
  return new Promise((resolve, reject) => {
    const searchTerm = `%${termino}%`;
    
    db.all(
      `SELECT * FROM documentos 
       WHERE nombre_original LIKE ? OR carpeta_origen LIKE ?
       ORDER BY fecha_subida DESC`,
      [searchTerm, searchTerm],
      (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      }
    );
  });
}

function obtenerTodosDocumentos() {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM documentos ORDER BY fecha_subida DESC`,
      [],
      (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      }
    );
  });
}

function obtenerDocumentoPorId(id) {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT * FROM documentos WHERE id = ?`,
      [id],
      (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      }
    );
  });
}

function eliminarDocumento(id) {
  return new Promise((resolve, reject) => {
    obtenerDocumentoPorId(id).then(doc => {
      if (!doc) {
        reject(new Error('Documento no encontrado'));
        return;
      }

      db.run(`DELETE FROM documentos WHERE id = ?`, [id], (err) => {
        if (err) {
          reject(err);
        } else {
          // Eliminar archivo físico
          if (fs.existsSync(doc.ruta_archivo)) {
            fs.unlinkSync(doc.ruta_archivo);
          }
          resolve();
        }
      });
    }).catch(reject);
  });
}

function obtenerEstadisticas() {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT 
        COUNT(*) as total,
        SUM(tamano) as tamano_total
       FROM documentos`,
      [],
      (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      }
    );
  });
}

module.exports = {
  db,
  insertarDocumento,
  buscarDocumentos,
  obtenerTodosDocumentos,
  obtenerDocumentoPorId,
  eliminarDocumento,
  obtenerEstadisticas
};

