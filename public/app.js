// Estado de la aplicación
let documentos = [];
let currentView = 'grid';
let currentDocumentId = null;

// Elementos del DOM
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const uploadProgress = document.getElementById('uploadProgress');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const searchInput = document.getElementById('searchInput');
const clearSearch = document.getElementById('clearSearch');
const documentsContainer = document.getElementById('documentsContainer');
const loading = document.getElementById('loading');
const emptyState = document.getElementById('emptyState');
const totalDocs = document.getElementById('totalDocs');
const totalSize = document.getElementById('totalSize');
const gridView = document.getElementById('gridView');
const listView = document.getElementById('listView');
const previewModal = document.getElementById('previewModal');
const pdfViewer = document.getElementById('pdfViewer');
const modalTitle = document.getElementById('modalTitle');
const downloadBtn = document.getElementById('downloadBtn');

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    cargarDocumentos();
    cargarEstadisticas();
    configurarEventos();
});

// Configurar eventos
function configurarEventos() {
    // Upload
    uploadArea.addEventListener('click', () => fileInput.click());
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    fileInput.addEventListener('change', handleFileSelect);

    // Búsqueda
    searchInput.addEventListener('input', debounce(handleSearch, 300));
    clearSearch.addEventListener('click', () => {
        searchInput.value = '';
        clearSearch.style.display = 'none';
        cargarDocumentos();
    });

    // Vista
    gridView.addEventListener('click', () => cambiarVista('grid'));
    listView.addEventListener('click', () => cambiarVista('list'));

    // Cerrar modal con ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && previewModal.style.display !== 'none') {
            closeModal();
        }
    });

    // Cerrar modal al hacer clic fuera
    previewModal.addEventListener('click', (e) => {
        if (e.target === previewModal) {
            closeModal();
        }
    });
}

// Manejo de drag and drop
function handleDragOver(e) {
    e.preventDefault();
    uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].name.endsWith('.zip')) {
        subirArchivo(files[0]);
    } else {
        mostrarNotificacion('Por favor, sube un archivo ZIP', 'error');
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file && file.name.endsWith('.zip')) {
        subirArchivo(file);
    } else {
        mostrarNotificacion('Por favor, selecciona un archivo ZIP', 'error');
    }
}

// Subir archivo
async function subirArchivo(file) {
    const formData = new FormData();
    formData.append('archivo', file);

    uploadProgress.style.display = 'block';
    progressFill.style.width = '0%';
    progressText.textContent = 'Subiendo archivo...';

    try {
        const xhr = new XMLHttpRequest();

        xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
                const percentComplete = (e.loaded / e.total) * 100;
                progressFill.style.width = percentComplete + '%';
                progressText.textContent = `Subiendo... ${Math.round(percentComplete)}%`;
            }
        });

        xhr.addEventListener('load', async () => {
            if (xhr.status === 200) {
                const response = JSON.parse(xhr.responseText);
                progressFill.style.width = '100%';
                progressText.textContent = 'Procesando...';
                
                await new Promise(resolve => setTimeout(resolve, 500));
                
                uploadProgress.style.display = 'none';
                mostrarNotificacion(response.mensaje, 'success');
                cargarDocumentos();
                cargarEstadisticas();
                fileInput.value = '';
            } else {
                const error = JSON.parse(xhr.responseText);
                uploadProgress.style.display = 'none';
                mostrarNotificacion(error.error || 'Error al subir el archivo', 'error');
            }
        });

        xhr.addEventListener('error', () => {
            uploadProgress.style.display = 'none';
            mostrarNotificacion('Error de conexión', 'error');
        });

        xhr.open('POST', '/api/upload');
        xhr.send(formData);
    } catch (error) {
        uploadProgress.style.display = 'none';
        mostrarNotificacion('Error al subir el archivo', 'error');
        console.error(error);
    }
}

// Cargar documentos
async function cargarDocumentos() {
    loading.style.display = 'block';
    emptyState.style.display = 'none';
    documentsContainer.innerHTML = '';

    try {
        const response = await fetch('/api/documentos');
        documentos = await response.json();
        
        loading.style.display = 'none';
        
        if (documentos.length === 0) {
            emptyState.style.display = 'block';
        } else {
            mostrarDocumentos(documentos);
        }
    } catch (error) {
        loading.style.display = 'none';
        mostrarNotificacion('Error al cargar documentos', 'error');
        console.error(error);
    }
}

// Buscar documentos
async function handleSearch() {
    const termino = searchInput.value.trim();
    
    if (termino === '') {
        clearSearch.style.display = 'none';
        cargarDocumentos();
        return;
    }

    clearSearch.style.display = 'block';
    loading.style.display = 'block';
    emptyState.style.display = 'none';
    documentsContainer.innerHTML = '';

    try {
        const response = await fetch(`/api/buscar?q=${encodeURIComponent(termino)}`);
        const resultados = await response.json();
        
        loading.style.display = 'none';
        documentos = resultados;
        
        if (resultados.length === 0) {
            emptyState.style.display = 'block';
            emptyState.querySelector('h3').textContent = 'No se encontraron resultados';
            emptyState.querySelector('p').textContent = 'Intenta con otros términos de búsqueda';
        } else {
            mostrarDocumentos(resultados);
        }
    } catch (error) {
        loading.style.display = 'none';
        mostrarNotificacion('Error al buscar', 'error');
        console.error(error);
    }
}

// Mostrar documentos
function mostrarDocumentos(docs) {
    const container = document.createElement('div');
    container.className = currentView === 'grid' ? 'documents-grid' : 'documents-list';
    
    docs.forEach(doc => {
        const card = crearTarjetaDocumento(doc);
        container.appendChild(card);
    });
    
    documentsContainer.innerHTML = '';
    documentsContainer.appendChild(container);
}

// Crear tarjeta de documento
function crearTarjetaDocumento(doc) {
    const card = document.createElement('div');
    card.className = `document-card document-card-${currentView}`;
    
    const fecha = new Date(doc.fecha_subida);
    const fechaFormateada = fecha.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    
    const tamanoFormateado = formatearTamano(doc.tamano);

    if (currentView === 'grid') {
        card.innerHTML = `
            <div class="document-icon">📄</div>
            <div class="document-name" title="${doc.nombre_original}">${truncarTexto(doc.nombre_original, 30)}</div>
            <div class="document-info">📅 ${fechaFormateada}</div>
            <div class="document-info">💾 ${tamanoFormateado}</div>
            ${doc.carpeta_origen ? `<div class="document-info">📁 ${truncarTexto(doc.carpeta_origen, 25)}</div>` : ''}
            <div class="document-actions">
                <button class="btn-primary" onclick="verDocumento(${doc.id})">Ver</button>
                <button class="btn-danger" onclick="eliminarDocumento(${doc.id})">Eliminar</button>
            </div>
        `;
    } else {
        card.innerHTML = `
            <div style="display: flex; align-items: center; flex: 1;">
                <div class="document-icon">📄</div>
                <div style="flex: 1; margin-left: 20px;">
                    <div class="document-name" title="${doc.nombre_original}">${doc.nombre_original}</div>
                    <div style="display: flex; gap: 20px; margin-top: 5px;">
                        <div class="document-info">📅 ${fechaFormateada}</div>
                        <div class="document-info">💾 ${tamanoFormateado}</div>
                        ${doc.carpeta_origen ? `<div class="document-info">📁 ${doc.carpeta_origen}</div>` : ''}
                    </div>
                </div>
            </div>
            <div class="document-actions">
                <button class="btn-primary" onclick="verDocumento(${doc.id})">Ver</button>
                <button class="btn-danger" onclick="eliminarDocumento(${doc.id})">Eliminar</button>
            </div>
        `;
    }
    
    return card;
}

// Ver documento
async function verDocumento(id) {
    try {
        const response = await fetch(`/api/documentos/${id}`);
        const doc = await response.json();
        
        currentDocumentId = id;
        modalTitle.textContent = doc.nombre_original;
        pdfViewer.src = `/api/documentos/${id}/descargar`;
        downloadBtn.onclick = () => descargarDocumento(id, doc.nombre_original);
        previewModal.style.display = 'flex';
    } catch (error) {
        mostrarNotificacion('Error al cargar el documento', 'error');
        console.error(error);
    }
}

// Descargar documento
function descargarDocumento(id, nombre) {
    window.location.href = `/api/documentos/${id}/descargar`;
}

// Eliminar documento
async function eliminarDocumento(id) {
    if (!confirm('¿Estás seguro de que deseas eliminar este documento?')) {
        return;
    }

    try {
        const response = await fetch(`/api/documentos/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            mostrarNotificacion('Documento eliminado correctamente', 'success');
            cargarDocumentos();
            cargarEstadisticas();
            closeModal();
        } else {
            mostrarNotificacion('Error al eliminar el documento', 'error');
        }
    } catch (error) {
        mostrarNotificacion('Error al eliminar el documento', 'error');
        console.error(error);
    }
}

// Cerrar modal
function closeModal() {
    previewModal.style.display = 'none';
    pdfViewer.src = '';
    currentDocumentId = null;
}

// Cambiar vista
function cambiarVista(vista) {
    currentView = vista;
    
    if (vista === 'grid') {
        gridView.classList.add('active');
        listView.classList.remove('active');
    } else {
        listView.classList.add('active');
        gridView.classList.remove('active');
    }
    
    if (documentos.length > 0) {
        mostrarDocumentos(documentos);
    }
}

// Cargar estadísticas
async function cargarEstadisticas() {
    try {
        const response = await fetch('/api/estadisticas');
        const stats = await response.json();
        
        totalDocs.textContent = stats.total || 0;
        totalSize.textContent = formatearTamano(stats.tamano_total || 0);
    } catch (error) {
        console.error('Error al cargar estadísticas:', error);
    }
}

// Utilidades
function formatearTamano(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function truncarTexto(texto, maxLength) {
    if (texto.length <= maxLength) return texto;
    return texto.substring(0, maxLength) + '...';
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function mostrarNotificacion(mensaje, tipo = 'info') {
    // Crear notificación simple
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${tipo === 'success' ? '#00a86b' : tipo === 'error' ? '#dc3545' : '#0066cc'};
        color: white;
        padding: 15px 25px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 2000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = mensaje;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Agregar estilos de animación para notificaciones
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

