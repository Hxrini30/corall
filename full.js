// Coral Research Platform - Main JavaScript File

// Global Variables
let currentPage = 'home';
let currentImage = null;
let currentAnnotations = [];
let currentAlgorithm = 'median';
let currentTool = 'select';
let currentCoralType = 'staghorn';
let cameraStream = null;
let annotationContext = null;
let isDrawing = false;
let lastX = 0;
let lastY = 0;
let annotations = [];
let selectedAnnotations = [];
let processingModel = null;
let detectionModel = null;
let classificationChart = null;
let populationChart = null;
let healthChart = null;

// Coral Data
const coralFamilies = {
    'Acroporidae': { color: '#FF6B8B', common: 'Staghorn corals', count: 0 },
    'Faviidae': { color: '#FF9A3C', common: 'Brain corals', count: 0 },
    'Pocilloporidae': { color: '#3DDC97', common: 'Cauliflower corals', count: 0 },
    'Poritidae': { color: '#4DABF7', common: 'Finger corals', count: 0 },
    'Fungiidae': { color: '#9C89B8', common: 'Mushroom corals', count: 0 },
    'Agariciidae': { color: '#FF4757', common: 'Lettuce corals', count: 0 },
    'Oculinidae': { color: '#7BED9F', common: 'Star corals', count: 0 },
    'Merulinidae': { color: '#70A1FF', common: 'Merulinid corals', count: 0 }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initEventListeners();
    initTensorFlowModels();
    showPage('home');
    loadSampleImages();
});

// Initialize all event listeners
function initEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.getAttribute('data-page');
            showPage(page);
        });
    });
    
    // Get Started button
    document.querySelector('.start-btn').addEventListener('click', function() {
        showPage('upload');
    });
    
    // Upload options
    document.getElementById('upload-desktop').addEventListener('click', function() {
        document.getElementById('file-input').click();
    });
    
    document.getElementById('upload-camera').addEventListener('click', function() {
        startCamera();
    });
    
    document.getElementById('upload-api').addEventListener('click', function() {
        document.getElementById('api-upload').style.display = 'block';
    });
    
    document.getElementById('fetch-data').addEventListener('click', fetchAPIData);
    
    // File input
    document.getElementById('file-input').addEventListener('change', handleFileUpload);
    
    // Processing algorithms
    document.querySelectorAll('.algorithm-item').forEach(item => {
        item.addEventListener('click', function() {
            document.querySelectorAll('.algorithm-item').forEach(i => i.classList.remove('active'));
            this.classList.add('active');
            currentAlgorithm = this.getAttribute('data-algorithm');
            updateProcessingParameters();
        });
    });
    
    // Apply processing
    document.getElementById('apply-processing').addEventListener('click', applyProcessing);
    document.getElementById('reset-processing').addEventListener('click', resetProcessing);
    
    // Parameter sliders
    document.querySelectorAll('.param-slider').forEach(slider => {
        slider.addEventListener('input', function() {
            const valueId = this.id.replace('level', 'value').replace('strength', 'value').replace('preservation', 'value');
            document.getElementById(valueId).textContent = this.value;
        });
    });
    
    // Annotation tools
    document.querySelectorAll('.tool-button').forEach(button => {
        button.addEventListener('click', function() {
            document.querySelectorAll('.tool-button').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentTool = this.getAttribute('data-tool');
            updateToolOptions();
        });
    });
    
    // Coral types
    document.querySelectorAll('.coral-type').forEach(type => {
        type.addEventListener('click', function() {
            document.querySelectorAll('.coral-type').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            currentCoralType = this.getAttribute('data-type');
        });
    });
    
    // Auto-annotate
    document.getElementById('auto-annotate').addEventListener('click', runAutoAnnotation);
    document.getElementById('clear-annotations').addEventListener('click', clearAnnotations);
    document.getElementById('save-annotation').addEventListener('click', saveAnnotation);
    
    // Analysis
    document.querySelectorAll('.analysis-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.analysis-option').forEach(o => o.classList.remove('active'));
            this.classList.add('active');
            document.querySelectorAll('.result-section').forEach(s => s.classList.remove('active'));
            const analysisType = this.getAttribute('data-analysis');
            document.getElementById(`${analysisType}-results`).classList.add('active');
        });
    });
    
    document.getElementById('run-analysis').addEventListener('click', runAnalysis);
    
    // Export buttons
    document.querySelectorAll('.export-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const format = this.getAttribute('data-format');
            exportResults(format);
        });
    });
    
    // Modals
    document.getElementById('login-btn').addEventListener('click', function() {
        document.getElementById('login-modal').classList.add('active');
    });
    
    document.getElementById('register-btn').addEventListener('click', function() {
        alert('Registration feature coming soon!');
    });
    
    document.querySelectorAll('.close-modal').forEach(close => {
        close.addEventListener('click', function() {
            this.closest('.modal').classList.remove('active');
        });
    });
    
    // Canvas events
    const canvas = document.getElementById('annotation-canvas');
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseout', stopDrawing);
    
    // Touch events for mobile
    canvas.addEventListener('touchstart', handleTouchStart);
    canvas.addEventListener('touchmove', handleTouchMove);
    canvas.addEventListener('touchend', stopDrawing);
}

// Show specific page
function showPage(pageName) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // Update navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    // Show selected page
    document.getElementById(pageName).classList.add('active');
    document.querySelector(`.nav-link[data-page="${pageName}"]`).classList.add('active');
    
    currentPage = pageName;
    
    // Initialize page-specific features
    switch(pageName) {
        case 'processing':
            initProcessingPage();
            break;
        case 'annotation':
            initAnnotationPage();
            break;
        case 'analysis':
            initAnalysisPage();
            break;
    }
}

// Initialize TensorFlow models
async function initTensorFlowModels() {
    try {
        showStatus('processing-status', 'Loading AI models...', 'info');
        
        // Load COCO-SSD model for object detection
        detectionModel = await cocoSsd.load();
        
        // Load custom models (simulated)
        processingModel = {
            denoise: async (image) => await applyDenoising(image),
            enhance: async (image) => await applyEnhancement(image)
        };
        
        showStatus('processing-status', 'AI models loaded successfully!', 'success');
        setTimeout(() => {
            document.getElementById('processing-status').classList.remove('success');
        }, 3000);
    } catch (error) {
        console.error('Error loading models:', error);
        showStatus('processing-status', 'Error loading AI models. Using fallback methods.', 'error');
    }
}

// Load sample images for demo
function loadSampleImages() {
    const sampleImages = [
        'https://images.unsplash.com/photo-1544551763-46a013bb70d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
        'https://images.unsplash.com/photo-1519904981063-b0cf448d479e?ixlib=rb-4.0.3&auto=format&fit=crop&w-600&q=80',
        'https://images.unsplash.com/photo-1536152471326-642d7d7e4b4a?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80'
    ];
    
    // Add sample images to gallery
    sampleImages.forEach((url, index) => {
        setTimeout(() => {
            addImageToGallery(url, `Sample Coral ${index + 1}`);
        }, index * 500);
    });
}

// Handle file upload
async function handleFileUpload(event) {
    const files = event.target.files;
    if (!files.length) return;
    
    showLoading('upload-loading');
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.match('image.*')) continue;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            const imageUrl = e.target.result;
            addImageToGallery(imageUrl, file.name);
            
            // Set as current image for processing
            if (i === 0) {
                currentImage = imageUrl;
                document.getElementById('original-image').src = imageUrl;
                document.getElementById('annotation-canvas').getContext('2d').clearRect(0, 0, 800, 600);
            }
        };
        reader.readAsDataURL(file);
    }
    
    hideLoading('upload-loading');
    showStatus('upload-status', `Successfully uploaded ${files.length} image(s)!`, 'success');
    setTimeout(() => {
        document.getElementById('upload-status').classList.remove('success');
    }, 3000);
}

// Start camera
async function startCamera() {
    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: 'environment'
            } 
        });
        
        const video = document.getElementById('modal-camera-feed');
        video.srcObject = cameraStream;
        
        document.getElementById('camera-modal').classList.add('active');
        
        // Capture button
        document.getElementById('modal-capture-btn').onclick = function() {
            captureFromCamera();
        };
        
        // Stop button
        document.getElementById('modal-stop-btn').onclick = function() {
            stopCamera();
            document.getElementById('camera-modal').classList.remove('active');
        };
        
    } catch (error) {
        console.error('Camera error:', error);
        showStatus('upload-status', 'Error accessing camera: ' + error.message, 'error');
    }
}

// Capture from camera
function captureFromCamera() {
    const video = document.getElementById('modal-camera-feed');
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    
    const imageUrl = canvas.toDataURL('image/jpeg', 0.9);
    addImageToGallery(imageUrl, `Camera Capture ${new Date().toLocaleTimeString()}`);
    currentImage = imageUrl;
    
    showStatus('upload-status', 'Image captured successfully!', 'success');
}

// Stop camera
function stopCamera() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }
}

// Fetch API data (simulated)
async function fetchAPIData() {
    const source = document.getElementById('api-source').value;
    if (!source) {
        showStatus('upload-status', 'Please select a data source', 'error');
        return;
    }
    
    showLoading('upload-loading');
    
    // Simulate API fetch
    setTimeout(() => {
        const sampleImages = [
            'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
            'https://images.unsplash.com/photo-1584017911446-7c56d38c7d7e?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
            'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80'
        ];
        
        sampleImages.forEach((url, index) => {
            addImageToGallery(url, `${source.toUpperCase()} Sample ${index + 1}`);
        });
        
        hideLoading('upload-loading');
        showStatus('upload-status', `Fetched 3 images from ${source}`, 'success');
    }, 1500);
}

// Add image to gallery
function addImageToGallery(imageUrl, title) {
    const gallery = document.getElementById('image-gallery');
    
    // Remove no-images message if present
    const noImages = gallery.querySelector('.no-images');
    if (noImages) {
        gallery.removeChild(noImages);
    }
    
    const imageItem = document.createElement('div');
    imageItem.className = 'image-item';
    imageItem.innerHTML = `
        <img src="${imageUrl}" alt="${title}" onclick="selectImage('${imageUrl}', '${title}')">
        <div class="image-overlay">
            <div style="font-weight: 600;">${title}</div>
            <small>Click to select</small>
        </div>
    `;
    
    gallery.prepend(imageItem);
}

// Select image for processing
function selectImage(imageUrl, title) {
    currentImage = imageUrl;
    
    // Update processing page
    document.getElementById('original-image').src = imageUrl;
    document.getElementById('processed-canvas').getContext('2d').clearRect(0, 0, 400, 300);
    
    // Update annotation canvas
    const canvas = document.getElementById('annotation-canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = function() {
        // Calculate dimensions to fit canvas
        const ratio = Math.min(canvas.width / img.width, canvas.height / img.height);
        const width = img.width * ratio;
        const height = img.height * ratio;
        const x = (canvas.width - width) / 2;
        const y = (canvas.height - height) / 2;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, x, y, width, height);
    };
    img.src = imageUrl;
    
    showPage('processing');
    showStatus('processing-status', `Selected: ${title}`, 'info');
}

// Initialize processing page
function initProcessingPage() {
    if (!currentImage) {
        showStatus('processing-status', 'Please upload an image first', 'error');
        return;
    }
    
    updateProcessingParameters();
}

// Update processing parameters based on algorithm
function updateProcessingParameters() {
    const params = {
        'median': { noise: 5, enhance: 3, detail: 7 },
        'bilateral': { noise: 7, enhance: 5, detail: 8 },
        'nlm': { noise: 8, enhance: 4, detail: 9 },
        'wavelet': { noise: 6, enhance: 6, detail: 6 },
        'deepdenoise': { noise: 9, enhance: 7, detail: 8 },
        'clahe': { noise: 3, enhance: 8, detail: 5 },
        'retinex': { noise: 4, enhance: 9, detail: 7 },
        'fusion': { noise: 5, enhance: 8, detail: 9 },
        'gan': { noise: 7, enhance: 10, detail: 8 },
        'uwcnn': { noise: 6, enhance: 9, detail: 9 }
    };
    
    const algoParams = params[currentAlgorithm] || { noise: 5, enhance: 5, detail: 5 };
    
    document.getElementById('noise-level').value = algoParams.noise;
    document.getElementById('enhance-strength').value = algoParams.enhance;
    document.getElementById('detail-preservation').value = algoParams.detail;
    
    document.getElementById('noise-value').textContent = algoParams.noise;
    document.getElementById('enhance-value').textContent = algoParams.enhance;
    document.getElementById('detail-value').textContent = algoParams.detail;
}

// Apply processing algorithms
async function applyProcessing() {
    if (!currentImage) {
        showStatus('processing-status', 'Please select an image first', 'error');
        return;
    }
    
    showLoading('processing-loading');
    
    try {
        const img = new Image();
        img.onload = async function() {
            const canvas = document.getElementById('processed-canvas');
            const ctx = canvas.getContext('2d');
            
            // Set canvas dimensions
            canvas.width = img.width;
            canvas.height = img.height;
            
            // Apply denoising
            let processedData = await applyDenoisingAlgorithm(img, currentAlgorithm);
            
            // Apply enhancement
            processedData = await applyEnhancementAlgorithm(processedData, currentAlgorithm);
            
            // Draw result
            ctx.putImageData(processedData, 0, 0);
            
            hideLoading('processing-loading');
            showStatus('processing-status', `Applied ${currentAlgorithm} algorithm successfully!`, 'success');
        };
        img.src = currentImage;
    } catch (error) {
        hideLoading('processing-loading');
        showStatus('processing-status', 'Error processing image: ' + error.message, 'error');
    }
}

// Apply denoising algorithm
async function applyDenoisingAlgorithm(image, algorithm) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = image.width;
    canvas.height = image.height;
    ctx.drawImage(image, 0, 0);
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // Simulate different denoising algorithms
    switch(algorithm) {
        case 'median':
            return applyMedianFilter(imageData);
        case 'bilateral':
            return applyBilateralFilter(imageData);
        case 'nlm':
            return applyNonLocalMeans(imageData);
        case 'wavelet':
            return applyWaveletDenoising(imageData);
        case 'deepdenoise':
            return await applyDeepDenoising(imageData);
        default:
            return imageData;
    }
}

// Apply enhancement algorithm
async function applyEnhancementAlgorithm(imageData, algorithm) {
    // Simulate different enhancement algorithms
    switch(algorithm) {
        case 'clahe':
            return applyCLAHE(imageData);
        case 'retinex':
            return applyRetinex(imageData);
        case 'fusion':
            return applyMultiScaleFusion(imageData);
        case 'gan':
            return await applyGANEnhancement(imageData);
        case 'uwcnn':
            return await applyUWCNN(imageData);
        default:
            return imageData;
    }
}

// Simulated denoising algorithms
function applyMedianFilter(imageData) {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;
    const result = new Uint8ClampedArray(data.length);
    
    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            for (let c = 0; c < 3; c++) {
                const values = [];
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        const idx = ((y + dy) * width + (x + dx)) * 4 + c;
                        values.push(data[idx]);
                    }
                }
                values.sort((a, b) => a - b);
                const resultIdx = (y * width + x) * 4 + c;
                result[resultIdx] = values[4]; // Median of 9 values
            }
            result[(y * width + x) * 4 + 3] = 255; // Alpha
        }
    }
    
    return new ImageData(result, width, height);
}

function applyBilateralFilter(imageData) {
    // Simplified bilateral filter
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;
    const result = new Uint8ClampedArray(data.length);
    
    const sigma = 3;
    for (let y = 2; y < height - 2; y++) {
        for (let x = 2; x < width - 2; x++) {
            for (let c = 0; c < 3; c++) {
                let sum = 0;
                let weightSum = 0;
                const centerIdx = (y * width + x) * 4 + c;
                const centerValue = data[centerIdx];
                
                for (let dy = -2; dy <= 2; dy++) {
                    for (let dx = -2; dx <= 2; dx++) {
                        const idx = ((y + dy) * width + (x + dx)) * 4 + c;
                        const value = data[idx];
                        const spatialWeight = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
                        const rangeWeight = Math.exp(-Math.pow(value - centerValue, 2) / (2 * sigma * sigma));
                        const weight = spatialWeight * rangeWeight;
                        
                        sum += value * weight;
                        weightSum += weight;
                    }
                }
                
                result[centerIdx] = sum / weightSum;
            }
            result[(y * width + x) * 4 + 3] = 255;
        }
    }
    
    return new ImageData(result, width, height);
}

function applyNonLocalMeans(imageData) {
    // Simplified NLM
    return applyBilateralFilter(imageData);
}

function applyWaveletDenoising(imageData) {
    // Simplified wavelet denoising
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;
    const result = new Uint8ClampedArray(data.length);
    
    const threshold = 30;
    for (let i = 0; i < data.length; i += 4) {
        for (let c = 0; c < 3; c++) {
            const value = data[i + c];
            if (Math.abs(value - 128) < threshold) {
                result[i + c] = value;
            } else {
                result[i + c] = value * 0.8 + 128 * 0.2;
            }
        }
        result[i + 3] = 255;
    }
    
    return new ImageData(result, width, height);
}

async function applyDeepDenoising(imageData) {
    // Simulated deep learning denoising
    return new Promise(resolve => {
        setTimeout(() => {
            const enhanced = applyWaveletDenoising(imageData);
            resolve(enhanced);
        }, 1000);
    });
}

// Simulated enhancement algorithms
function applyCLAHE(imageData) {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;
    const result = new Uint8ClampedArray(data.length);
    
    // Simple contrast enhancement
    for (let i = 0; i < data.length; i += 4) {
        for (let c = 0; c < 3; c++) {
            const value = data[i + c];
            const enhanced = Math.min(255, Math.max(0, (value - 128) * 1.5 + 128));
            result[i + c] = enhanced;
        }
        result[i + 3] = 255;
    }
    
    return new ImageData(result, width, height);
}

function applyRetinex(imageData) {
    // Simplified Retinex
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;
    const result = new Uint8ClampedArray(data.length);
    
    // Boost red channel (common in underwater images)
    for (let i = 0; i < data.length; i += 4) {
        result[i] = Math.min(255, data[i] * 1.3);     // Red
        result[i + 1] = data[i + 1] * 1.1;           // Green
        result[i + 2] = data[i + 2] * 0.9;           // Blue
        result[i + 3] = 255;
    }
    
    return new ImageData(result, width, height);
}

function applyMultiScaleFusion(imageData) {
    // Simplified fusion
    return applyCLAHE(imageData);
}

async function applyGANEnhancement(imageData) {
    // Simulated GAN enhancement
    return new Promise(resolve => {
        setTimeout(() => {
            const enhanced = applyRetinex(imageData);
            resolve(enhanced);
        }, 1500);
    });
}

async function applyUWCNN(imageData) {
    // Simulated UWCNN
    return new Promise(resolve => {
        setTimeout(() => {
            const enhanced = applyMultiScaleFusion(imageData);
            resolve(enhanced);
        }, 1200);
    });
}

// Reset processing
function resetProcessing() {
    if (!currentImage) return;
    
    document.getElementById('original-image').src = currentImage;
    const canvas = document.getElementById('processed-canvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    showStatus('processing-status', 'Processing reset', 'info');
}

// Initialize annotation page
function initAnnotationPage() {
    if (!annotationContext) {
        const canvas = document.getElementById('annotation-canvas');
        annotationContext = canvas.getContext('2d');
        canvas.width = 800;
        canvas.height = 600;
    }
    
    updateToolOptions();
}

// Update tool options
function updateToolOptions() {
    const toolOptions = document.getElementById('tool-options');
    if (currentTool === 'freehand') {
        toolOptions.style.display = 'block';
    } else {
        toolOptions.style.display = 'none';
    }
}

// Drawing functions
function startDrawing(e) {
    if (currentTool === 'select') return;
    
    isDrawing = true;
    const rect = e.target.getBoundingClientRect();
    lastX = e.clientX - rect.left;
    lastY = e.clientY - rect.top;
    
    if (currentTool === 'rectangle') {
        // Start rectangle
        annotations.push({
            type: 'rectangle',
            startX: lastX,
            startY: lastY,
            endX: lastX,
            endY: lastY,
            coralType: currentCoralType
        });
    }
}

function draw(e) {
    if (!isDrawing) return;
    
    const rect = e.target.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const ctx = annotationContext;
    ctx.strokeStyle = getCoralColor(currentCoralType);
    ctx.lineWidth = currentTool === 'freehand' ? document.getElementById('brush-size').value : 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    
    if (currentTool === 'freehand') {
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(x, y);
        ctx.stroke();
        [lastX, lastY] = [x, y];
    }
}

function stopDrawing(e) {
    if (!isDrawing) return;
    
    isDrawing = false;
    
    if (currentTool === 'rectangle' && annotations.length > 0) {
        const rect = e.target.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const annotation = annotations[annotations.length - 1];
        annotation.endX = x;
        annotation.endY = y;
        
        // Draw the rectangle
        const ctx = annotationContext;
        ctx.strokeStyle = getCoralColor(annotation.coralType);
        ctx.lineWidth = 2;
        ctx.strokeRect(
            annotation.startX,
            annotation.startY,
            annotation.endX - annotation.startX,
            annotation.endY - annotation.startY
        );
        
        updateAnnotationList();
    }
}

// Touch events for drawing
function handleTouchStart(e) {
    e.preventDefault();
    if (currentTool === 'select') return;
    
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    e.target.dispatchEvent(mouseEvent);
}

function handleTouchMove(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    e.target.dispatchEvent(mouseEvent);
}

// Get color for coral type
function getCoralColor(type) {
    const colors = {
        'staghorn': '#FF6B8B',
        'brain': '#FF9A3C',
        'elkhorn': '#3DDC97',
        'mushroom': '#9C89B8',
        'leaf': '#4DABF7',
        'other': '#95A5A6'
    };
    return colors[type] || '#FF6B8B';
}

// Run auto annotation
async function runAutoAnnotation() {
    if (!currentImage) {
        showStatus('annotation-status', 'Please select an image first', 'error');
        return;
    }
    
    showLoading('annotation-loading');
    
    try {
        const img = new Image();
        img.onload = async function() {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);
            
            // Use COCO-SSD for object detection
            const predictions = await detectionModel.detect(canvas);
            
            // Filter for potential coral-like objects
            const coralPredictions = predictions.filter(p => 
                p.class === 'bird' || p.class === 'cat' || p.class === 'dog' || 
                p.class === 'horse' || p.class === 'sheep' || p.class === 'cow'
            ).slice(0, 5); // Limit to 5 detections
            
            // Add annotations
            coralPredictions.forEach(pred => {
                const type = getRandomCoralType();
                annotations.push({
                    type: 'rectangle',
                    startX: pred.bbox[0],
                    startY: pred.bbox[1],
                    endX: pred.bbox[0] + pred.bbox[2],
                    endY: pred.bbox[1] + pred.bbox[3],
                    coralType: type,
                    confidence: pred.score
                });
                
                // Draw on canvas
                const annotationCtx = document.getElementById('annotation-canvas').getContext('2d');
                annotationCtx.strokeStyle = getCoralColor(type);
                annotationCtx.lineWidth = 2;
                annotationCtx.strokeRect(pred.bbox[0], pred.bbox[1], pred.bbox[2], pred.bbox[3]);
                
                // Add label
                annotationCtx.fillStyle = getCoralColor(type);
                annotationCtx.font = '14px Arial';
                annotationCtx.fillText(`${type} (${(pred.score * 100).toFixed(1)}%)`, 
                    pred.bbox[0], pred.bbox[1] - 5);
            });
            
            hideLoading('annotation-loading');
            updateAnnotationList();
            showStatus('annotation-status', `Auto-detected ${coralPredictions.length} coral areas`, 'success');
        };
        img.src = currentImage;
    } catch (error) {
        hideLoading('annotation-loading');
        showStatus('annotation-status', 'Error in auto-annotation: ' + error.message, 'error');
    }
}

// Get random coral type
function getRandomCoralType() {
    const types = ['staghorn', 'brain', 'elkhorn', 'mushroom', 'leaf', 'other'];
    return types[Math.floor(Math.random() * types.length)];
}

// Update annotation list
function updateAnnotationList() {
    const list = document.getElementById('annotation-list');
    const emptyList = list.querySelector('.empty-list');
    
    if (annotations.length === 0) {
        if (!emptyList) {
            list.innerHTML = `
                <div class="empty-list">
                    <i class="fas fa-tags" style="font-size: 2rem; color: #ccc; margin-bottom: 1rem;"></i>
                    <p>No annotations yet</p>
                </div>
            `;
        }
    } else {
        list.innerHTML = '';
        annotations.forEach((anno, index) => {
            const item = document.createElement('div');
            item.className = 'annotation-item';
            item.style.borderLeftColor = getCoralColor(anno.coralType);
            item.innerHTML = `
                <div>
                    <strong>${anno.coralType}</strong><br>
                    <small>${anno.type} - ${index + 1}</small>
                </div>
                <i class="fas fa-trash" onclick="deleteAnnotation(${index})" style="cursor: pointer;"></i>
            `;
            list.appendChild(item);
        });
    }
    
    // Update statistics
    document.getElementById('total-annotations').textContent = annotations.length;
    const coverage = Math.min(100, annotations.length * 5);
    document.getElementById('coral-coverage').textContent = `${coverage}%`;
}

// Delete annotation
function deleteAnnotation(index) {
    annotations.splice(index, 1);
    updateAnnotationList();
    
    // Redraw canvas
    const canvas = document.getElementById('annotation-canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = function() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const ratio = Math.min(canvas.width / img.width, canvas.height / img.height);
        const width = img.width * ratio;
        const height = img.height * ratio;
        const x = (canvas.width - width) / 2;
        const y = (canvas.height - height) / 2;
        ctx.drawImage(img, x, y, width, height);
        
        // Redraw remaining annotations
        annotations.forEach(anno => {
            ctx.strokeStyle = getCoralColor(anno.coralType);
            ctx.lineWidth = 2;
            if (anno.type === 'rectangle') {
                ctx.strokeRect(anno.startX, anno.startY, anno.endX - anno.startX, anno.endY - anno.startY);
            }
        });
    };
    img.src = currentImage;
}

// Clear all annotations
function clearAnnotations() {
    annotations = [];
    const canvas = document.getElementById('annotation-canvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const img = new Image();
    img.onload = function() {
        const ratio = Math.min(canvas.width / img.width, canvas.height / img.height);
        const width = img.width * ratio;
        const height = img.height * ratio;
        const x = (canvas.width - width) / 2;
        const y = (canvas.height - height) / 2;
        ctx.drawImage(img, x, y, width, height);
    };
    img.src = currentImage;
    
    updateAnnotationList();
    showStatus('annotation-status', 'All annotations cleared', 'info');
}

// Save annotation
function saveAnnotation() {
    if (annotations.length === 0) {
        showStatus('annotation-status', 'No annotations to save', 'error');
        return;
    }
    
    const data = {
        image: currentImage,
        annotations: annotations,
        timestamp: new Date().toISOString(),
        totalCorals: annotations.length
    };
    
    // Simulate save
    showStatus('annotation-status', `Saved ${annotations.length} annotations`, 'success');
    
    // Could save to localStorage or backend here
    localStorage.setItem('coral_annotations', JSON.stringify(data));
}

// Initialize analysis page
function initAnalysisPage() {
    if (classificationChart) {
        classificationChart.destroy();
    }
    if (populationChart) {
        populationChart.destroy();
    }
    if (healthChart) {
        healthChart.destroy();
    }
}

// Run analysis
async function runAnalysis() {
    if (annotations.length === 0) {
        showStatus('analysis-status', 'Please create annotations first', 'error');
        return;
    }
    
    showLoading('analysis-loading');
    
    // Simulate analysis with random data
    setTimeout(() => {
        generateAnalysisResults();
        hideLoading('analysis-loading');
        showStatus('analysis-status', 'Analysis completed successfully!', 'success');
    }, 2000);
}

// Generate analysis results
function generateAnalysisResults() {
    // Population analysis
    const totalCorals = annotations.length;
    const avgSize = (Math.random() * 50 + 20).toFixed(1);
    const density = (totalCorals * 2.5).toFixed(1);
    const coverage = Math.min(100, totalCorals * 3.2).toFixed(1);
    
    document.getElementById('total-corals').textContent = totalCorals;
    document.getElementById('avg-size').textContent = `${avgSize} cm`;
    document.getElementById('coral-density').textContent = `${density}/m²`;
    document.getElementById('coverage-percent').textContent = `${coverage}%`;
    
    // Update population chart
    updatePopulationChart(totalCorals);
    
    // Classification analysis
    updateClassificationResults();
    
    // Health assessment
    updateHealthAssessment();
    
    // Density map
    updateDensityMap();
}

// Update population chart
function updatePopulationChart(totalCorals) {
    const ctx = document.getElementById('population-chart').getContext('2d');
    
    if (populationChart) {
        populationChart.destroy();
    }
    
    populationChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Staghorn', 'Brain', 'Elkhorn', 'Mushroom', 'Leaf', 'Other'],
            datasets: [{
                label: 'Coral Count',
                data: [
                    Math.floor(totalCorals * 0.3),
                    Math.floor(totalCorals * 0.25),
                    Math.floor(totalCorals * 0.15),
                    Math.floor(totalCorals * 0.1),
                    Math.floor(totalCorals * 0.1),
                    Math.floor(totalCorals * 0.1)
                ],
                backgroundColor: [
                    '#FF6B8B', '#FF9A3C', '#3DDC97', '#9C89B8', '#4DABF7', '#95A5A6'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Count'
                    }
                }
            }
        }
    });
}

// Update classification results
function updateClassificationResults() {
    // Simulate family classification
    Object.keys(coralFamilies).forEach(family => {
        coralFamilies[family].count = Math.floor(Math.random() * 10) + 1;
    });
    
    // Update family list
    const familyList = document.getElementById('family-list');
    familyList.innerHTML = '';
    
    Object.entries(coralFamilies).forEach(([family, data]) => {
        const item = document.createElement('div');
        item.className = 'family-item';
        item.innerHTML = `
            <div>
                <strong>${family}</strong><br>
                <small>${data.common}</small>
            </div>
            <span class="count-badge" style="background: ${data.color}">${data.count}</span>
        `;
        familyList.appendChild(item);
    });
    
    // Update classification chart
    const ctx = document.getElementById('classification-chart').getContext('2d');
    
    if (classificationChart) {
        classificationChart.destroy();
    }
    
    classificationChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(coralFamilies),
            datasets: [{
                data: Object.values(coralFamilies).map(f => f.count),
                backgroundColor: Object.values(coralFamilies).map(f => f.color),
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'right'
                }
            }
        }
    });
}

// Update health assessment
function updateHealthAssessment() {
    const healthy = (Math.random() * 60 + 30).toFixed(1);
    const stressed = (Math.random() * 20 + 10).toFixed(1);
    const bleached = (Math.random() * 15 + 5).toFixed(1);
    const dead = (Math.random() * 10).toFixed(1);
    
    document.getElementById('healthy-percent').textContent = `${healthy}%`;
    document.getElementById('stressed-percent').textContent = `${stressed}%`;
    document.getElementById('bleached-percent').textContent = `${bleached}%`;
    document.getElementById('dead-percent').textContent = `${dead}%`;
    
    // Update health chart
    const ctx = document.getElementById('health-chart').getContext('2d');
    
    if (healthChart) {
        healthChart.destroy();
    }
    
    healthChart = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Healthy', 'Stressed', 'Bleached', 'Dead', 'Recovering', 'Growth'],
            datasets: [{
                label: 'Health Assessment',
                data: [healthy, stressed, bleached, dead, 
                       (Math.random() * 40 + 20).toFixed(1), 
                       (Math.random() * 50 + 30).toFixed(1)],
                backgroundColor: 'rgba(61, 220, 151, 0.2)',
                borderColor: '#3DDC97',
                borderWidth: 2,
                pointBackgroundColor: '#3DDC97'
            }]
        },
        options: {
            responsive: true,
            scales: {
                r: {
                    beginAtZero: true,
                    max: 100
                }
            }
        }
    });
}

// Update density map
function updateDensityMap() {
    const canvas = document.getElementById('density-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 600;
    canvas.height = 400;
    
    // Create gradient density map
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, '#2ecc71');    // Low density
    gradient.addColorStop(0.5, '#f1c40f'); // Medium density
    gradient.addColorStop(1, '#e74c3c');   // High density
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Add coral-like patterns
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (let i = 0; i < 50; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const radius = Math.random() * 15 + 5;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Export results
function exportResults(format) {
    let content = '';
    let filename = '';
    let mimeType = '';
    
    switch(format) {
        case 'csv':
            content = generateCSV();
            filename = 'coral_analysis.csv';
            mimeType = 'text/csv';
            break;
        case 'json':
            content = JSON.stringify({
                annotations: annotations,
                statistics: {
                    totalCorals: document.getElementById('total-corals').textContent,
                    density: document.getElementById('coral-density').textContent,
                    coverage: document.getElementById('coverage-percent').textContent
                },
                timestamp: new Date().toISOString()
            }, null, 2);
            filename = 'coral_analysis.json';
            mimeType = 'application/json';
            break;
        case 'pdf':
            // Simulated PDF export
            alert('PDF export would be implemented with a PDF library');
            return;
        case 'image':
            // Export current view as image
            const canvas = document.getElementById('annotation-canvas');
            const link = document.createElement('a');
            link.download = 'coral_annotation.png';
            link.href = canvas.toDataURL();
            link.click();
            return;
    }
    
    // Create download link
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showStatus('analysis-status', `Exported as ${format.toUpperCase()}`, 'success');
}

// Generate CSV data
function generateCSV() {
    let csv = 'Coral Type,Count,Percentage,Color\n';
    
    Object.entries(coralFamilies).forEach(([family, data]) => {
        const total = Object.values(coralFamilies).reduce((sum, f) => sum + f.count, 0);
        const percentage = total > 0 ? ((data.count / total) * 100).toFixed(1) : '0';
        csv += `${family},${data.count},${percentage}%,${data.color}\n`;
    });
    
    csv += '\nHealth Assessment\n';
    csv += 'Category,Percentage\n';
    csv += `Healthy,${document.getElementById('healthy-percent').textContent}\n`;
    csv += `Stressed,${document.getElementById('stressed-percent').textContent}\n`;
    csv += `Bleached,${document.getElementById('bleached-percent').textContent}\n`;
    csv += `Dead,${document.getElementById('dead-percent').textContent}\n`;
    
    return csv;
}

// Utility functions
function showLoading(loadingId) {
    document.getElementById(loadingId).classList.add('active');
}

function hideLoading(loadingId) {
    document.getElementById(loadingId).classList.remove('active');
}

function showStatus(elementId, message, type) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.className = 'status-message ' + type;
}

// Make functions available globally
window.selectImage = selectImage;
window.deleteAnnotation = deleteAnnotation;