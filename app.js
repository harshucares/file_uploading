// In-memory storage for files and sessions
const storage = {
    sessions: {}, // sessionId: { files: [], createdAt: timestamp }
    currentSessionId: null
};

// DOM Elements
const uploadArea = document.getElementById('uploadArea');
const folderInput = document.getElementById('folderInput');
const progressSection = document.getElementById('progressSection');
const progressList = document.getElementById('progressList');
const filesSection = document.getElementById('filesSection');
const filesGrid = document.getElementById('filesGrid');
const fileCount = document.getElementById('fileCount');
const totalSize = document.getElementById('totalSize');
const sessionSection = document.getElementById('sessionSection');
const sessionCode = document.getElementById('sessionCode');
const copyCodeBtn = document.getElementById('copyCodeBtn');
const accessCodeInput = document.getElementById('accessCodeInput');
const accessBtn = document.getElementById('accessBtn');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const toast = document.getElementById('toast');

// Constants
const MAX_TOTAL_SIZE = 104857600; // 100MB

// Generate random session code
function generateSessionCode() {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
}

// Format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

// Show toast notification
function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Get file icon based on type
function getFileIcon(fileType) {
    if (fileType.startsWith('image/')) return 'fa-file-image';
    if (fileType.startsWith('video/')) return 'fa-file-video';
    if (fileType.startsWith('audio/')) return 'fa-file-audio';
    if (fileType.includes('pdf')) return 'fa-file-pdf';
    if (fileType.includes('word') || fileType.includes('document')) return 'fa-file-word';
    if (fileType.includes('sheet') || fileType.includes('excel')) return 'fa-file-excel';
    if (fileType.includes('zip') || fileType.includes('rar') || fileType.includes('compressed')) return 'fa-file-archive';
    if (fileType.includes('text')) return 'fa-file-alt';
    if (fileType.includes('json') || fileType.includes('javascript') || fileType.includes('html') || fileType.includes('css')) return 'fa-file-code';
    return 'fa-file';
}

// Create new session
function createSession(files) {
    const sessionId = generateSessionCode();
    storage.sessions[sessionId] = {
        files: files,
        createdAt: Date.now()
    };
    storage.currentSessionId = sessionId;
    return sessionId;
}

// Display session code
function displaySessionCode(code) {
    sessionCode.textContent = code;
    sessionSection.style.display = 'block';
}

// Handle file upload
async function handleFiles(fileList) {
    const files = Array.from(fileList);
    
    if (files.length === 0) {
        showToast('No files selected', 'error');
        return;
    }

    // Check total size
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > MAX_TOTAL_SIZE) {
        showToast(`Total file size exceeds 100MB limit (${formatFileSize(totalBytes)})`, 'error');
        return;
    }

    // Show progress section
    progressSection.style.display = 'block';
    progressList.innerHTML = '';

    const processedFiles = [];

    // Process each file
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Create progress item
        const progressItem = document.createElement('div');
        progressItem.className = 'progress-item';
        progressItem.innerHTML = `
            <div class="progress-header">
                <span class="progress-name">${file.name}</span>
                <span class="progress-status">
                    <i class="fas fa-spinner fa-spin"></i> Uploading...
                </span>
            </div>
            <div class="progress-bar-container">
                <div class="progress-bar" style="width: 0%"></div>
            </div>
        `;
        progressList.appendChild(progressItem);

        // Read file
        try {
            const fileData = await readFileAsDataURL(file);
            const progressBar = progressItem.querySelector('.progress-bar');
            const progressStatus = progressItem.querySelector('.progress-status');
            
            // Simulate progress
            progressBar.style.width = '100%';
            progressStatus.innerHTML = '<i class="fas fa-check"></i> Complete';

            processedFiles.push({
                name: file.name,
                size: file.size,
                type: file.type,
                data: fileData,
                path: file.webkitRelativePath || file.name
            });
        } catch (error) {
            console.error('Error reading file:', error);
            const progressStatus = progressItem.querySelector('.progress-status');
            progressStatus.innerHTML = '<i class="fas fa-times"></i> Failed';
            progressStatus.style.color = '#ff4444';
        }
    }

    // Hide progress after a moment
    setTimeout(() => {
        progressSection.style.display = 'none';
    }, 1000);

    // Create session and display files
    const code = createSession(processedFiles);
    displaySessionCode(code);
    displayFiles(processedFiles);
    showToast(`Successfully uploaded ${processedFiles.length} files!`, 'success');
}

// Read file as data URL
function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Display files
function displayFiles(files) {
    filesGrid.innerHTML = '';
    fileCount.textContent = files.length;
    
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    totalSize.textContent = formatFileSize(totalBytes);

    files.forEach((file, index) => {
        const fileCard = document.createElement('div');
        fileCard.className = 'file-card';

        let previewContent = `<i class="fas ${getFileIcon(file.type)}"></i>`;
        
        // Show image preview if it's an image
        if (file.type.startsWith('image/')) {
            previewContent = `<img src="${file.data}" alt="${file.name}">`;
        }

        fileCard.innerHTML = `
            <div class="file-preview">${previewContent}</div>
            <div class="file-info">
                <div class="file-name" title="${file.name}">${file.name}</div>
                <div class="file-meta">
                    <span>${formatFileSize(file.size)}</span>
                </div>
            </div>
            <button class="btn-download" data-index="${index}">
                <i class="fas fa-download"></i> Download
            </button>
        `;

        filesGrid.appendChild(fileCard);
    });

    filesSection.style.display = 'block';
}

// Download single file
function downloadFile(file) {
    const link = document.createElement('a');
    link.href = file.data;
    link.download = file.name;
    link.click();
    showToast(`Downloading ${file.name}`, 'success');
}

// Download all files as ZIP
async function downloadAllAsZip() {
    if (!storage.currentSessionId) return;
    
    const files = storage.sessions[storage.currentSessionId].files;
    if (files.length === 0) return;

    showToast('Creating ZIP file...', 'success');

    const zip = new JSZip();

    // Add each file to zip
    files.forEach(file => {
        // Convert data URL to blob
        const base64Data = file.data.split(',')[1];
        zip.file(file.path, base64Data, { base64: true });
    });

    // Generate ZIP
    try {
        const content = await zip.generateAsync({ type: 'blob' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(content);
        link.download = `files_${storage.currentSessionId}.zip`;
        link.click();
        showToast('ZIP file downloaded successfully!', 'success');
    } catch (error) {
        console.error('Error creating ZIP:', error);
        showToast('Failed to create ZIP file', 'error');
    }
}

// Access files by session code
function accessSession(code) {
    const upperCode = code.toUpperCase().trim();
    
    if (!upperCode) {
        showToast('Please enter a session code', 'error');
        return;
    }

    if (!storage.sessions[upperCode]) {
        showToast('Invalid session code or session expired', 'error');
        return;
    }

    const session = storage.sessions[upperCode];
    storage.currentSessionId = upperCode;
    displaySessionCode(upperCode);
    displayFiles(session.files);
    showToast('Session loaded successfully!', 'success');
    accessCodeInput.value = '';

    // Scroll to files section
    filesSection.scrollIntoView({ behavior: 'smooth' });
}

// Event Listeners

// Drag and drop
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    
    const items = e.dataTransfer.items;
    const files = [];

    // Process dropped items
    const promises = [];
    for (let i = 0; i < items.length; i++) {
        const item = items[i].webkitGetAsEntry();
        if (item) {
            promises.push(traverseFileTree(item, files));
        }
    }

    Promise.all(promises).then(() => {
        handleFiles(files);
    });
});

// Traverse file tree for folders
function traverseFileTree(item, files, path = '') {
    return new Promise((resolve) => {
        if (item.isFile) {
            item.file((file) => {
                // Add relative path to file
                Object.defineProperty(file, 'webkitRelativePath', {
                    value: path + file.name,
                    writable: false
                });
                files.push(file);
                resolve();
            });
        } else if (item.isDirectory) {
            const dirReader = item.createReader();
            dirReader.readEntries((entries) => {
                const promises = [];
                for (let i = 0; i < entries.length; i++) {
                    promises.push(traverseFileTree(entries[i], files, path + item.name + '/'));
                }
                Promise.all(promises).then(resolve);
            });
        }
    });
}

// File input change
folderInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
});

// Click on upload area
uploadArea.addEventListener('click', () => {
    folderInput.click();
});

// Copy session code
copyCodeBtn.addEventListener('click', () => {
    const code = sessionCode.textContent;
    navigator.clipboard.writeText(code).then(() => {
        showToast('Session code copied to clipboard!', 'success');
    }).catch(() => {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = code;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showToast('Session code copied to clipboard!', 'success');
    });
});

// Access session button
accessBtn.addEventListener('click', () => {
    accessSession(accessCodeInput.value);
});

// Access code input enter key
accessCodeInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        accessSession(accessCodeInput.value);
    }
});

// Download all button
downloadAllBtn.addEventListener('click', downloadAllAsZip);

// Download individual file
filesGrid.addEventListener('click', (e) => {
    if (e.target.classList.contains('btn-download') || e.target.closest('.btn-download')) {
        const btn = e.target.classList.contains('btn-download') ? e.target : e.target.closest('.btn-download');
        const index = parseInt(btn.dataset.index);
        const files = storage.sessions[storage.currentSessionId].files;
        downloadFile(files[index]);
    }
});

// Initialize
console.log('FileShare App Initialized');
console.log('Storage mechanism: In-memory (session-based)');