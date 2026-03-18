// Fixed AR Campus Navigator with Geodetic Measurement Tools and User Authentication

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const BUILDING_FETCH_RADIUS = 350; // meters
const VISIBILITY_ANGLE = 20; // degrees: tolerance for AR label visibility
const BUILDING_DOT_SIZE = 12; // pixels
const ARRIVAL_DISTANCE = 15; // meters - distance threshold for arrival notification

// UI Elements
const startBtn = document.getElementById('startBtn');
const splash = document.getElementById('splash');
const appDiv = document.getElementById('app');
const mapBtn = document.getElementById('mapBtn');
const arBtn = document.getElementById('arBtn');
const modelBtn = document.getElementById('modelBtn');
const measureBtn = document.getElementById('measureBtn');
const osmBtn = document.getElementById('osmBtn');
const buildingSelect = document.getElementById('buildingSelect');
const refreshBldsBtn = document.getElementById('refreshBlds');
const useFixedBtn = document.getElementById('useFixed');
const useOSMBtn = document.getElementById('useOSM');
const camVideo = document.getElementById('cam');
const cameraView = document.getElementById('cameraView');
const osmBuildingsView = document.getElementById('osmBuildingsView');
const arCanvas = document.getElementById('arCanvas');
const ctx = arCanvas.getContext('2d');
const infoBox = document.getElementById('infoBox');
const miniMapDiv = document.getElementById('miniMap');
const directionIndicator = document.getElementById('directionIndicator');
const navText = document.getElementById('navText');
const distanceProgress = document.querySelector('.distance-progress');
const measureControls = document.getElementById('measureControls');
const osmControls = document.getElementById('osmControls');
const modelViewer = document.getElementById('modelViewer');
const closeModelViewer = document.getElementById('closeModelViewer');
const routeStatus = document.getElementById('routeStatus');
const routeCacheIndicator = document.getElementById('routeCacheIndicator');
const enhancedCompass = document.getElementById('enhancedCompass');
const enhancedCompassNeedle = document.getElementById('enhancedCompassNeedle');
const enhancedCompassDegree = document.getElementById('enhancedCompassDegree');
const oldCompass = document.getElementById('oldCompass');

// NEW: Location request button
const locationRequestBtn = document.getElementById('locationRequestBtn');

// NEW: Permission request elements
const permissionRequest = document.getElementById('permissionRequest');
const grantPermissionsBtn = document.getElementById('grantPermissions');
const skipPermissionsBtn = document.getElementById('skipPermissions');

// NEW: Camera permission request elements
const cameraPermissionRequest = document.getElementById('cameraPermissionRequest');
const grantCameraPermissionBtn = document.getElementById('grantCameraPermission');
const skipCameraPermissionBtn = document.getElementById('skipCameraPermission');

// NEW: Route type selection elements
const routeTypeButtons = document.querySelectorAll('.route-type-btn');

// OSM Search elements
const osmSearchInput = document.getElementById('osmSearchInput');
const osmSearchButton = document.getElementById('osmSearchButton');
const osmSearchResults = document.getElementById('osmSearchResults');

// Map type controls
const mapTypeControls = document.getElementById('mapTypeControls');
const mapTypeButtons = document.querySelectorAll('.map-type-btn');
document.getElementById("mapTypeToggle").addEventListener("click", function(){
    document.getElementById("mapTypeWrapper").classList.toggle("open");
});

// OSM Buildings Controls
const osmTiltValue = document.getElementById('osmTiltValue');
const osmTiltSlider = document.getElementById('osmTiltSlider');
const osmTiltDown = document.getElementById('osmTiltDown');
const osmTiltUp = document.getElementById('osmTiltUp');
const osmRotationValue = document.getElementById('osmRotationValue');
const osmRotationSlider = document.getElementById('osmRotationSlider');
const osmRotateLeft = document.getElementById('osmRotateLeft');
const osmRotateRight = document.getElementById('osmRotateRight');
const osmToggleRotation = document.getElementById('osmToggleRotation');
const osmZoomValue = document.getElementById('osmZoomValue');
const osmZoomSlider = document.getElementById('osmZoomSlider');
const osmZoomOut = document.getElementById('osmZoomOut');
const osmZoomIn = document.getElementById('osmZoomIn');
const osmCurrentLocationBtn = document.getElementById('osmCurrentLocationBtn');
const osmResetView = document.getElementById('osmResetView');

// Direction guide elements
const directionGuide = document.getElementById('directionGuide');
const guideBuildingName = document.getElementById('guideBuildingName');
const guideBearingInfo = document.getElementById('guideBearingInfo');
const compassNeedle = document.getElementById('compassNeedle');
const compassDegree = document.getElementById('compassDegree');

// 3D Model Viewer elements
const modelSelectorButtons = document.querySelectorAll('.model-selector-btn');
const seoulModel = document.getElementById('seoul-model');
const free3dModel = document.getElementById('free3d-model');
const wrcModel = document.getElementById('wrc-model'); // Added WRC model
const modelInfoText = document.getElementById('model-info-text');
const modelDetails = document.getElementById('model-details');
const resetViewBtn = document.getElementById('reset-view');
const fullscreenBtn = document.getElementById('fullscreen-btn');

// NEW: Geodetic Measurement elements
const measureToolButtons = document.querySelectorAll('.measure-tool-btn');
const colorOptions = document.querySelectorAll('.color-option');
const symbolOptions = document.querySelectorAll('.symbol-option');
const measureStrokeSlider = document.getElementById('measureStrokeSlider');
const measureStrokeValue = document.getElementById('measureStrokeValue');
const measureOpacitySlider = document.getElementById('measureOpacitySlider');
const measureOpacityValue = document.getElementById('measureOpacityValue');
const currentTool = document.getElementById('currentTool');
const pointsCount = document.getElementById('pointsCount');
const measureResult = document.getElementById('measureResult');
const undoBtn = document.getElementById('undoBtn');
const redoBtn = document.getElementById('redoBtn');
const clearBtn = document.getElementById('clearBtn');
const exportBtn = document.getElementById('exportBtn');

// Login/Register Elements
const loginModal = document.getElementById('loginModal');
const registerModal = document.getElementById('registerModal');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const showRegister = document.getElementById('showRegister');
const showLogin = document.getElementById('showLogin');

// User Menu Elements
const userMenu = document.getElementById('userMenu');
const userMenuBtn = document.getElementById('userMenuBtn');
const userDropdown = document.getElementById('userDropdown');
const userName = document.getElementById('userName');
const logoutBtn = document.getElementById('logoutBtn');

let map, userMarker, userPos = null, deviceHeading = 0;
let buildingLayers = []; // {id,name,coords,layer,color,modelUrl}
let selectedBuildingId = null;
let watchId = null;
let camStream = null;
let routingControl = null;
let usingFixed = true; // default source
let domLabel = null;
let buildingDots = []; // Store DOM elements for building dots
let miniMap = null; // Mini map instance
let miniUserMarker = null; // User marker on mini map
let miniRouteLine = null; // Route line on mini map
let miniDestinationMarker = null; // Destination marker on mini map
let routeToBuilding = null; // Current route to building
let totalDistance = 0; // Total distance to destination
let arrivalShown = false; // Track if arrival notification has been shown
let currentDestination = null; // Current destination building

// NEW: Permission tracking
let locationPermissionGranted = false;
let cameraPermissionGranted = false;
let orientationPermissionGranted = false;
let cameraPermissionRequested = false; // Track if camera permission has been requested

// NEW: Route type tracking
let currentRouteType = 'foot'; // Default to footpath

// NEW: Geodetic Measurement variables
let currentToolType = 'distance'; // 'distance', 'area', 'point'
let currentColor = '#FF5252';
let currentSymbol = 'circle';
let currentStrokeWidth = 3;
let currentOpacity = 0.5;
let measurementPoints = [];
let measurementHistory = [];
let historyPointer = -1;
let isDrawing = false;
let tempLayer = null;
let measurementLayers = [];

// User authentication state
let currentUser = null;
let users = JSON.parse(localStorage.getItem('arCampusUsers')) || [];

// Map layers
let currentMapLayer = null;
let mapLayers = {
    osm: null,
    satellite: null,
    satellite2: null, // Added alternative satellite
    satellite3: null, // Added Bing satellite
    terrain: null,
    cycle: null,
    transport: null
};

// OSM Buildings variables
let osmMap = null;
let currentTilt = 0;
let currentRotation = 0;
let currentZoom = 16;
let isRotating = false;
let rotationAnimationId = null;
let lastRenderTime = 0;
const targetFPS = 60;
const frameInterval = 1000 / targetFPS;

// NEW: Route caching for offline use
let routeCache = {};
let isUsingCachedRoute = false;

// NEW: Multiple routing service URLs for fallback
const ROUTING_SERVICES = [
    'https://router.project-osrm.org/route/v1',
    'https://routing.openstreetmap.de/routed-foot/route/v1',
    'https://api.openrouteservice.org/v2/directions/foot-walking'
];

// Color palette for building dots
const BUILDING_COLORS = [
    '#FF5252', '#FF4081', '#E040FB', '#7C4DFF', '#536DFE',
    '#448AFF', '#40C4FF', '#18FFFF', '#64FFDA', '#69F0AE',
    '#B2FF59', '#EEFF41', '#FFFF00', '#FFD740', '#FFAB40',
    '#FF6E40', '#4DB6AC', '#7986CB', '#9575CD', '#F06292'
];

// Fixed campus building list with 3D model information
const FIXED_BUILDINGS = [
    {
        id:'ric',
        name:'RIC Building',
        lat:28.255072,
        lon:83.976381,
        modelUrl: 'models/ric_building.glb',
        description: 'Research and Innovation Center - Main research facility'
    },
    {
        id:'admin',
        name:'Administrative Building',
        lat:28.255481,
        lon:83.976911,
        modelUrl: 'models/admin_building.glb',
        description: 'Main administrative building housing offices'
    },
    {
        id:'library',
        name:'Library',
        lat:28.254474527560493,
        lon:83.97617224573867,
        modelUrl: 'models/library.glb',
        description: 'Central library with study areas and resources'
    },
    {
        id:'geom',
        name:'Geomatics Department',
        lat:28.25416362191273,
        lon:83.97671891296828,
        modelUrl: 'models/geomatics.glb',
        description: 'Department of Geomatics Engineering'
    },
    {
        id:'caf',
        name:'Cafeteria',
        lat:28.253752945230495,
        lon:83.97758682897026,
        modelUrl: 'models/cafeteria.glb',
        description: 'Student cafeteria and food court'
    },
    {
        id:'park',
        name:'Park & Fountain',
        lat:28.255850,
        lon:83.976894,
        modelUrl: 'models/park.glb',
        description: 'Central park area with fountain'
    }
];

// NEW: Route type configurations with multiple service options
const ROUTE_TYPES = {
    foot: {
        name: 'Footpath',
        color: '#4CAF50',
        profile: 'foot',
        serviceUrls: ROUTING_SERVICES
    },
    car: {
        name: 'Transportation',
        color: '#FF5722',
        profile: 'car',
        serviceUrls: ROUTING_SERVICES
    }
};

// Initialize the app with login - FIXED VERSION
function initApp() {
    // Check if user is already logged in
    const savedUser = localStorage.getItem('arCampusCurrentUser');
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            
            // Verify the user still exists in the users database
            const users = JSON.parse(localStorage.getItem('arCampusUsers')) || [];
            const userExists = users.find(u => u.id === currentUser.id && u.email === currentUser.email);
            
            if (userExists) {
                // User is valid, check if permissions were already granted
                const savedPermissions = localStorage.getItem('arCampusPermissions');
                if (savedPermissions) {
                    const permissions = JSON.parse(savedPermissions);
                    locationPermissionGranted = permissions.location || false;
                    cameraPermissionGranted = permissions.camera || false;
                    orientationPermissionGranted = permissions.orientation || false;
                    
                    // If permissions were already granted, skip permission request
                    if (locationPermissionGranted || cameraPermissionGranted || orientationPermissionGranted) {
                        showApp();
                    } else {
                        showPermissionRequest();
                    }
                } else {
                    showPermissionRequest();
                }
                
                // Update UI to show user is logged in
                userMenu.style.display = 'block';
                userName.textContent = currentUser.name.split(' ')[0];
                return; // Exit function, don't show login modal
            } else {
                // User data is corrupted or deleted, show login
                localStorage.removeItem('arCampusCurrentUser');
                currentUser = null;
            }
        } catch (error) {
            // If there's an error parsing, show login
            console.error('Error parsing user data:', error);
            localStorage.removeItem('arCampusCurrentUser');
            currentUser = null;
        }
    }
    
    // If no valid user found, show login modal
    showLoginModal();
}

// Show the main app - FIXED: Only called after permissions
function showApp() {
    loginModal.style.display = 'none';
    registerModal.style.display = 'none';
    splash.style.display = 'flex';
    
    // Update user menu if logged in
    if (currentUser) {
        userMenu.style.display = 'block';
        userName.textContent = currentUser.name.split(' ')[0]; // Show first name only
    }
}

// Show permission request
function showPermissionRequest() {
    permissionRequest.style.display = 'flex';
}

// Handle permission granting
grantPermissionsBtn.addEventListener('click', async function() {
    try {
        // Request location permission
        if (navigator.geolocation) {
            locationPermissionGranted = true;
        }
        
        // Request camera permission
        try {
            camStream = await navigator.mediaDevices.getUserMedia({ video: true });
            cameraPermissionGranted = true;
            stopCamera(); // Stop immediately after testing
        } catch (err) {
            console.warn('Camera permission denied:', err);
            cameraPermissionGranted = false;
        }
        
        // Request orientation permission
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
            try {
                const permission = await DeviceOrientationEvent.requestPermission();
                orientationPermissionGranted = permission === 'granted';
            } catch (err) {
                console.warn('Orientation permission denied:', err);
                orientationPermissionGranted = false;
            }
        } else {
            orientationPermissionGranted = true; // Assume granted for browsers without explicit permission
        }
        
        // Save permissions to localStorage
        const permissions = {
            location: locationPermissionGranted,
            camera: cameraPermissionGranted,
            orientation: orientationPermissionGranted
        };
        localStorage.setItem('arCampusPermissions', JSON.stringify(permissions));
        
        permissionRequest.style.display = 'none';
        showApp();
    } catch (error) {
        console.error('Error granting permissions:', error);
        alert('Some permissions could not be granted. You can still use the app with limited functionality.');
        permissionRequest.style.display = 'none';
        showApp();
    }
});

// Handle skipping permissions
skipPermissionsBtn.addEventListener('click', function() {
    // Save that permissions were skipped
    const permissions = {
        location: false,
        camera: false,
        orientation: false
    };
    localStorage.setItem('arCampusPermissions', JSON.stringify(permissions));
    
    permissionRequest.style.display = 'none';
    showApp();
});

// NEW: Show camera permission request
function showCameraPermissionRequest() {
    cameraPermissionRequest.style.display = 'flex';
}

// NEW: Handle camera permission granting - FIXED FOR HTTPS
grantCameraPermissionBtn.addEventListener('click', async function() {
    try {
        // Check if we're in a secure context (HTTPS)
        if (window.isSecureContext) {
            console.log("Secure context detected, requesting camera access...");
            
            // Try to get camera stream with proper constraints
            const constraints = {
                video: {
                    facingMode: 'environment', // Prefer rear camera
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            };
            
            // Try multiple camera access methods
            let stream = null;
            
            try {
                // First try with ideal constraints
                stream = await navigator.mediaDevices.getUserMedia(constraints);
            } catch (err) {
                console.warn("First camera attempt failed, trying with basic constraints:", err);
                
                // Fallback to basic constraints
                try {
                    stream = await navigator.mediaDevices.getUserMedia({ 
                        video: true, 
                        audio: false 
                    });
                } catch (fallbackErr) {
                    console.warn("Fallback camera attempt failed:", fallbackErr);
                    throw fallbackErr;
                }
            }
            
            camStream = stream;
            cameraPermissionGranted = true;
            cameraPermissionRequested = true;
            
            // Save updated permissions
            const permissions = JSON.parse(localStorage.getItem('arCampusPermissions') || '{}');
            permissions.camera = true;
            localStorage.setItem('arCampusPermissions', JSON.stringify(permissions));
            
            cameraPermissionRequest.style.display = 'none';
            
            // Continue with AR mode
            continueWithARMode();
        } else {
            // Not in secure context, show warning
            alert('Camera access requires HTTPS. Please access this app over HTTPS for full camera functionality.');
            cameraPermissionGranted = false;
            cameraPermissionRequested = true;
            
            // Save updated permissions
            const permissions = JSON.parse(localStorage.getItem('arCampusPermissions') || '{}');
            permissions.camera = false;
            localStorage.setItem('arCampusPermissions', JSON.stringify(permissions));
            
            cameraPermissionRequest.style.display = 'none';
            
            // Continue with AR mode using fallback
            continueWithARMode();
        }
    } catch (err) {
        console.warn('Camera permission denied:', err);
        cameraPermissionGranted = false;
        cameraPermissionRequested = true;
        
        // Save updated permissions
        const permissions = JSON.parse(localStorage.getItem('arCampusPermissions') || '{}');
        permissions.camera = false;
        localStorage.setItem('arCampusPermissions', JSON.stringify(permissions));
        
        cameraPermissionRequest.style.display = 'none';
        
        // Continue with AR mode using fallback
        continueWithARMode();
    }
});

// NEW: Handle skipping camera permission
skipCameraPermissionBtn.addEventListener('click', function() {
    cameraPermissionGranted = false;
    cameraPermissionRequested = true;
    
    // Save updated permissions
    const permissions = JSON.parse(localStorage.getItem('arCampusPermissions') || '{}');
    permissions.camera = false;
    localStorage.setItem('arCampusPermissions', JSON.stringify(permissions));
    
    cameraPermissionRequest.style.display = 'none';
    // Continue with AR mode using fallback
    continueWithARMode();
});

// Show login modal
function showLoginModal() {
    loginModal.style.display = 'flex';
    registerModal.style.display = 'none';
}

// Show register modal
function showRegisterModal() {
    loginModal.style.display = 'none';
    registerModal.style.display = 'flex';
}

// Handle login - FIXED VERSION
loginForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    // Load fresh users data from localStorage
    const users = JSON.parse(localStorage.getItem('arCampusUsers')) || [];
    
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
        currentUser = user;
        localStorage.setItem('arCampusCurrentUser', JSON.stringify(currentUser));
        loginModal.style.display = 'none';
        showPermissionRequest();
        
        // Update UI to show user is logged in
        userMenu.style.display = 'block';
        userName.textContent = currentUser.name.split(' ')[0];
    } else {
        alert('Invalid email or password. Please try again.');
    }
});

// Handle registration - ENHANCED VERSION
registerForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Validation
    if (!fullName || !email || !password || !confirmPassword) {
        alert('Please fill in all fields.');
        return;
    }

    if (password !== confirmPassword) {
        alert('Passwords do not match. Please try again.');
        return;
    }

    // Load fresh users data
    const users = JSON.parse(localStorage.getItem('arCampusUsers')) || [];
    
    if (users.find(u => u.email === email)) {
        alert('An account with this email already exists. Please log in.');
        return;
    }

    const newUser = {
        id: Date.now().toString(),
        name: fullName,
        email: email,
        password: password
    };

    users.push(newUser);
    localStorage.setItem('arCampusUsers', JSON.stringify(users));
    currentUser = newUser;
    localStorage.setItem('arCampusCurrentUser', JSON.stringify(currentUser));

    // Show success message and automatically log in
    alert('Account created successfully! You are now logged in.');
    registerModal.style.display = 'none';
    showPermissionRequest();
    
    // Update UI to show user is logged in
    userMenu.style.display = 'block';
    userName.textContent = currentUser.name.split(' ')[0];
});

// Handle logout
logoutBtn.addEventListener('click', function() {
    currentUser = null;
    localStorage.removeItem('arCampusCurrentUser');
    showLoginModal();
    userMenu.style.display = 'none';
});

// Toggle user dropdown
userMenuBtn.addEventListener('click', function() {
    userDropdown.classList.toggle('active');
});

// Close dropdown when clicking outside
document.addEventListener('click', function(e) {
    if (!userMenu.contains(e.target)) {
        userDropdown.classList.remove('active');
    }
});

// Toggle between login and register forms - ENHANCED VERSION
showRegister.addEventListener('click', function() {
    clearFormFields();
    showRegisterModal();
});

showLogin.addEventListener('click', function() {
    clearFormFields();
    showLoginModal();
});

// Utilities
function toRad(d){return d*Math.PI/180;}
function toDeg(r){return r*180/Math.PI;}
function haversine(lat1,lon1,lat2,lon2){
    const R=6371000; const dLat=toRad(lat2-lat1); const dLon=toRad(lon2-lon1);
    const a=Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)**2;
    return 2*R*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}

function bearing(lat1,lon1,lat2,lon2){
    const y = Math.sin(toRad(lon2-lon1)) * Math.cos(toRad(lat2));
    const x = Math.cos(toRad(lat1))*Math.sin(toRad(lat2)) - Math.sin(toRad(lat1))*Math.cos(toRad(lat2))*Math.cos(toRad(lon2-lon1));
    let br = toDeg(Math.atan2(y,x)); br=(br+360)%360; return br;
}

function latLonToENU(lat0,lon0,lat,lon){
    const x = (lon - lon0) * Math.PI/180 * 6378137 * Math.cos(toRad(lat0));
    const z = (lat - lat0) * Math.PI/180 * 6378137;
    return { x, z };
}

// FIXED: Area calculation using spherical polygon area formula
function calculateArea(coords) {
    if (coords.length < 3) return 0;
        
    const R = 6371000; // Earth radius in meters
    let area = 0;
        
    // Convert to radians
    const radCoords = coords.map(coord => ({
        lat: toRad(coord.lat),
        lon: toRad(coord.lng)
    }));
        
    // Apply spherical polygon area formula
    for (let i = 0; i < radCoords.length; i++) {
        const j = (i + 1) % radCoords.length;
        area += (radCoords[j].lon - radCoords[i].lon) * 
                (2 + Math.sin(radCoords[i].lat) + Math.sin(radCoords[j].lat));
    }
        
    area = Math.abs(area * R * R / 2);
    return area;
}

// NEW: Format distance/area for display
function formatMeasurement(value, type) {
    if (type === 'distance') {
        if (value < 1000) {
            return value.toFixed(2) + ' m';
        } else {
            return (value / 1000).toFixed(3) + ' km';
        }
    } else if (type === 'area') {
        if (value < 10000) {
            return value.toFixed(2) + ' m²';
        } else if (value < 1000000) {
            return (value / 10000).toFixed(3) + ' ha';
        } else {
            return (value / 1000000).toFixed(3) + ' km²';
        }
    }
    return value.toFixed(2);
}

// Initialize Leaflet map with multiple layers
function initMap(){
    map = L.map('map', { zoomControl:false }).setView([28.2550,83.9765], 18);

    // Define multiple map layers with high-resolution satellite options
    mapLayers.osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap contributors'
    });

    // High-resolution satellite tile providers
    mapLayers.satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 23, // Increased to maximum
        attribution: '© Esri, Maxar, Earthstar Geographics'
    });

    // High-resolution Google Satellite
    mapLayers.satellite2 = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        maxZoom: 22,
        attribution: '© Google'
    });

    // Bing Maps High Resolution
    mapLayers.satellite3 = L.tileLayer('https://ecn.t3.tiles.virtualearth.net/tiles/a{q}.jpeg?g=1', {
        maxZoom: 21,
        attribution: '© Microsoft Bing Maps',
        subdomains: ['t0', 't1', 't2', 't3']
    });

    mapLayers.terrain = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxZoom: 17,
        attribution: '© OpenTopoMap contributors'
    });

    mapLayers.cycle  = L.tileLayer('http://{s}.google.com/vt?lyrs=m&x={x}&y={y}&z={z}',{
        maxZoom: 20,
        subdomains:['mt0','mt1','mt2','mt3']
    });

    mapLayers.transport = L.tileLayer('https://tile.memomaps.de/tilegen/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '© OpenStreetMap contributors'
    });

    // Add default layer
    currentMapLayer = mapLayers.osm;
    currentMapLayer.addTo(map);

    // L.control.zoom({ position: '' }).addTo(map);

    // NEW: Initialize measurement tools
    initMeasurementTools();
}

// NEW: Initialize measurement tools
function initMeasurementTools() {
    // Add click event listener to map for measurement
    map.on('click', function(e) {
        if (measureControls.style.display !== 'block') return;
        
        if (currentToolType === 'point') {
            addMeasurementPoint(e.latlng);
        } else if (currentToolType === 'distance' || currentToolType === 'area') {
            if (!isDrawing) {
                startMeasurement(e.latlng);
            } else {
                addMeasurementPoint(e.latlng);
            }
        }
    });

    // Add keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'z') {
            e.preventDefault();
            undoMeasurement();
        } else if (e.ctrlKey && e.key === 'y') {
            e.preventDefault();
            redoMeasurement();
        }
    });

    // Update measurement controls
    updateMeasurementControls();
}

// NEW: Start measurement
function startMeasurement(latlng) {
    isDrawing = true;
    measurementPoints = [latlng];
    saveToHistory();
    addMeasurementPoint(latlng);
}

// NEW: Add measurement point
function addMeasurementPoint(latlng) {
    if (!isDrawing && currentToolType !== 'point') return;

    measurementPoints.push(latlng);
    saveToHistory();

    // Create marker with selected symbol and color
    const marker = L.marker(latlng, {
        icon: L.divIcon({
            className: 'measurement-marker',
            html: getSymbolHTML(currentSymbol, currentColor),
            iconSize: [20, 20],
            iconAnchor: [10, 10]
        })
    }).addTo(map);

    // Add popup with coordinates
    marker.bindPopup(`
        <strong>Point ${measurementPoints.length}</strong><br>
        Lat: ${latlng.lat.toFixed(6)}<br>
        Lon: ${latlng.lng.toFixed(6)}
    `).openPopup();

    measurementLayers.push(marker);

    // Update measurement display
    updateMeasurementDisplay();

    // Draw lines for distance and area tools
    if (currentToolType === 'distance' && measurementPoints.length > 1) {
        const line = L.polyline(measurementPoints, {
            color: currentColor,
            weight: currentStrokeWidth,
            opacity: 0.8
        }).addTo(map);
        measurementLayers.push(line);
        
        // Calculate and display distance
        const distance = calculateDistance(measurementPoints);
        measureResult.textContent = formatMeasurement(distance, 'distance');
    } else if (currentToolType === 'area' && measurementPoints.length > 2) {
        const polygon = L.polygon(measurementPoints, {
            color: currentColor,
            weight: currentStrokeWidth,
            opacity: 0.8,
            fillColor: currentColor,
            fillOpacity: currentOpacity
        }).addTo(map);
        measurementLayers.push(polygon);
        
        // Calculate and display area
        const area = calculateArea(measurementPoints);
        measureResult.textContent = formatMeasurement(area, 'area');
    }
}

// NEW: Calculate distance between points
function calculateDistance(points) {
    let totalDistance = 0;
    for (let i = 1; i < points.length; i++) {
        totalDistance += haversine(
            points[i-1].lat, points[i-1].lng,
            points[i].lat, points[i].lng
        );
    }
    return totalDistance;
}

// NEW: Get symbol HTML
function getSymbolHTML(symbol, color) {
    switch(symbol) {
        case 'circle':
            return `<div style="background:${color};width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 0 5px rgba(0,0,0,0.5)"></div>`;
        case 'square':
            return `<div style="background:${color};width:12px;height:12px;border:2px solid white;box-shadow:0 0 5px rgba(0,0,0,0.5)"></div>`;
        case 'triangle':
            return `<div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-bottom:12px solid ${color};border-top:none"></div>`;
        case 'star':
            return `<div style="color:${color};font-size:16px;text-shadow:0 0 3px white;">★</div>`;
        case 'pin':
            return `<div style="color:${color};font-size:16px;text-shadow:0 0 3px white;"></div>`;
        default:
            return `<div style="background:${color};width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 0 5px rgba(0,0,0,0.5)"></div>`;
    }
}

// NEW: Update measurement display
function updateMeasurementDisplay() {
    pointsCount.textContent = measurementPoints.length;
}

// NEW: Save to history
function saveToHistory() {
    // Remove any future history if we're not at the end
    if (historyPointer < measurementHistory.length - 1) {
        measurementHistory = measurementHistory.slice(0, historyPointer + 1);
    }

    measurementHistory.push({
        points: [...measurementPoints],
        layers: [...measurementLayers]
    });

    historyPointer = measurementHistory.length - 1;
    updateUndoRedoButtons();
}

// NEW: Undo measurement
function undoMeasurement() {
    if (historyPointer > 0) {
        historyPointer--;
        restoreFromHistory();
    }
}

// NEW: Redo measurement
function redoMeasurement() {
    if (historyPointer < measurementHistory.length - 1) {
        historyPointer++;
        restoreFromHistory();
    }
}

// NEW: Restore from history
function restoreFromHistory() {
    // Clear current layers
    clearMeasurementLayers();

    // Restore from history
    const state = measurementHistory[historyPointer];
    measurementPoints = [...state.points];
    measurementLayers = [];

    // Redraw layers
    if (measurementPoints.length > 0) {
        if (currentToolType === 'point') {
            // Redraw all points
            measurementPoints.forEach((point, index) => {
                const marker = L.marker(point, {
                    icon: L.divIcon({
                        className: 'measurement-marker',
                        html: getSymbolHTML(currentSymbol, currentColor),
                        iconSize: [20, 20],
                        iconAnchor: [10, 10]
                    })
                }).addTo(map);
                
                marker.bindPopup(`
                    <strong>Point ${index + 1}</strong><br>
                    Lat: ${point.lat.toFixed(6)}<br>
                    Lon: ${point.lng.toFixed(6)}
                `);
                
                measurementLayers.push(marker);
            });
        } else if (currentToolType === 'distance' && measurementPoints.length > 1) {
            // Redraw points and line
            measurementPoints.forEach((point, index) => {
                const marker = L.marker(point, {
                    icon: L.divIcon({
                        className: 'measurement-marker',
                        html: getSymbolHTML(currentSymbol, currentColor),
                        iconSize: [20, 20],
                        iconAnchor: [10, 10]
                    })
                }).addTo(map);
                
                marker.bindPopup(`
                    <strong>Point ${index + 1}</strong><br>
                    Lat: ${point.lat.toFixed(6)}<br>
                    Lon: ${point.lng.toFixed(6)}
                `);
                
                measurementLayers.push(marker);
            });
            
            const line = L.polyline(measurementPoints, {
                color: currentColor,
                weight: currentStrokeWidth,
                opacity: 0.8
            }).addTo(map);
            measurementLayers.push(line);
            
            const distance = calculateDistance(measurementPoints);
            measureResult.textContent = formatMeasurement(distance, 'distance');
        } else if (currentToolType === 'area' && measurementPoints.length > 2) {
            // Redraw points and polygon
            measurementPoints.forEach((point, index) => {
                const marker = L.marker(point, {
                    icon: L.divIcon({
                        className: 'measurement-marker',
                        html: getSymbolHTML(currentSymbol, currentColor),
                        iconSize: [20, 20],
                        iconAnchor: [10, 10]
                    })
                }).addTo(map);
                
                marker.bindPopup(`
                    <strong>Point ${index + 1}</strong><br>
                    Lat: ${point.lat.toFixed(6)}<br>
                    Lon: ${point.lng.toFixed(6)}
                `);
                
                measurementLayers.push(marker);
            });
            
            const polygon = L.polygon(measurementPoints, {
                color: currentColor,
                weight: currentStrokeWidth,
                opacity: 0.8,
                fillColor: currentColor,
                fillOpacity: currentOpacity
            }).addTo(map);
            measurementLayers.push(polygon);
            
            const area = calculateArea(measurementPoints);
            measureResult.textContent = formatMeasurement(area, 'area');
        }
    }

    updateMeasurementDisplay();
    updateUndoRedoButtons();
}

// NEW: Clear measurement layers
function clearMeasurementLayers() {
    measurementLayers.forEach(layer => {
        if (layer && map.hasLayer(layer)) {
            map.removeLayer(layer);
        }
    });
    measurementLayers = [];
}

// NEW: Update undo/redo buttons
function updateUndoRedoButtons() {
    undoBtn.disabled = historyPointer <= 0;
    redoBtn.disabled = historyPointer >= measurementHistory.length - 1;
}

// NEW: Clear all measurements
function clearMeasurements() {
    clearMeasurementLayers();
    measurementPoints = [];
    measurementHistory = [];
    historyPointer = -1;
    measureResult.textContent = '-';
    updateMeasurementDisplay();
    updateUndoRedoButtons();
    saveToHistory();
}

// NEW: Export measurement data
function exportMeasurements() {
    if (measurementPoints.length === 0) {
        alert('No measurement data to export');
        return;
    }

    let data = '';
    if (currentToolType === 'point') {
        data = 'Point Measurements\n';
        data += 'Index,Latitude,Longitude\n';
        measurementPoints.forEach((point, index) => {
            data += `${index + 1},${point.lat.toFixed(6)},${point.lng.toFixed(6)}\n`;
        });
    } else if (currentToolType === 'distance') {
        data = 'Distance Measurement\n';
        data += 'Total Distance: ' + measureResult.textContent + '\n\n';
        data += 'Points:\n';
        data += 'Index,Latitude,Longitude\n';
        measurementPoints.forEach((point, index) => {
            data += `${index + 1},${point.lat.toFixed(6)},${point.lng.toFixed(6)}\n`;
        });
    } else if (currentToolType === 'area') {
        data = 'Area Measurement\n';
        data += 'Total Area: ' + measureResult.textContent + '\n\n';
        data += 'Points:\n';
        data += 'Index,Latitude,Longitude\n';
        measurementPoints.forEach((point, index) => {
            data += `${index + 1},${point.lat.toFixed(6)},${point.lng.toFixed(6)}\n`;
        });
    }

    // Create and download file
    const blob = new Blob([data], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `measurement_${currentToolType}_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// NEW: Update measurement controls
function updateMeasurementControls() {
    measureStrokeValue.textContent = currentStrokeWidth + 'px';
    measureOpacityValue.textContent = (currentOpacity).toFixed(1);
}

// NEW: Change measurement tool
function changeMeasurementTool(tool) {
    currentToolType = tool;
    isDrawing = false;
    clearMeasurements();

    // Update tool buttons
    measureToolButtons.forEach(btn => {
        if (btn.getAttribute('data-tool') === tool) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Update tool description
    switch(tool) {
        case 'distance':
            currentTool.textContent = 'Distance Measurement';
            break;
        case 'area':
            currentTool.textContent = 'Area Measurement';
            break;
        case 'point':
            currentTool.textContent = 'Point Measurement';
            break;
    }

    infoBox.textContent = `Measurement tool changed to ${currentTool.textContent}`;
}

// NEW: Change measurement color
function changeMeasurementColor(color) {
    currentColor = color;
    colorOptions.forEach(option => {
        if (option.getAttribute('data-color') === color) {
            option.classList.add('active');
        } else {
            option.classList.remove('active');
        }
    });

    // Redraw with new color
    if (measurementPoints.length > 0) {
        const currentState = {
            points: [...measurementPoints],
            layers: [...measurementLayers]
        };
        clearMeasurementLayers();
        measurementPoints = currentState.points;
        restoreFromHistory();
    }
}

// NEW: Change measurement symbol
function changeMeasurementSymbol(symbol) {
    currentSymbol = symbol;
    symbolOptions.forEach(option => {
        if (option.getAttribute('data-symbol') === symbol) {
            option.classList.add('active');
        } else {
            option.classList.remove('active');
        }
    });

    // Redraw with new symbol
    if (measurementPoints.length > 0) {
        const currentState = {
            points: [...measurementPoints],
            layers: [...measurementLayers]
        };
        clearMeasurementLayers();
        measurementPoints = currentState.points;
        restoreFromHistory();
    }
}

// NEW: Route type selection
function changeRouteType(type) {
    currentRouteType = type;
    routeTypeButtons.forEach(btn => {
        if (btn.getAttribute('data-type') === type) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // If a building is already selected, update the route
    if (selectedBuildingId) {
        const b = buildingLayers.find(x => String(x.id) === String(selectedBuildingId));
        if (b) {
            const c = computeCentroid(b.coords);
            showRouteTo(c.lat, c.lon);
        }
    }

    infoBox.textContent = `Route type changed to ${ROUTE_TYPES[type].name}`;
}

// Change map type
function changeMapType(type) {
    if (currentMapLayer) {
        map.removeLayer(currentMapLayer);
    }

    // Special handling for satellite to ensure high-resolution imagery
    if (type === 'satellite') {
        // Try multiple high-resolution satellite providers in order of quality
        const satelliteProviders = [
            mapLayers.satellite2, // Google (usually highest resolution)
            mapLayers.satellite,  // Esri
            mapLayers.satellite3, // Bing
        ];

        let providerAdded = false;
        for (let provider of satelliteProviders) {
            try {
                currentMapLayer = provider;
                currentMapLayer.addTo(map);
                providerAdded = true;
                console.log(`Using satellite provider: ${provider._url}`);
                break;
            } catch (e) {
                console.log(`Satellite provider failed: ${e.message}`);
                continue;
            }
        }

        if (!providerAdded) {
            // Ultimate fallback
            currentMapLayer = mapLayers.osm;
            currentMapLayer.addTo(map);
            infoBox.textContent = 'Satellite not available, using standard map';
        }

        // Force higher zoom for better detail
        if (map.getZoom() < 18) {
            map.setZoom(18);
        }
    } else {
        currentMapLayer = mapLayers[type];
        if (currentMapLayer) {
            currentMapLayer.addTo(map);
        }
    }

    // Update active button
    mapTypeButtons.forEach(btn => {
        if (btn.getAttribute('data-type') === type) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// Add close button
const closeBtn = document.createElement('button');
closeBtn.className = 'osm-close-btn';
closeBtn.innerHTML = '×';
closeBtn.title = 'Close controls';
closeBtn.onclick = () => {
    document.getElementById('osmControls').classList.remove('full-viz-mode');
};

// Toggle function
function toggleFullVizMode() {
    const controls = document.getElementById('osmControls');
    controls.classList.toggle('full-viz-mode');
    
    if (controls.classList.contains('full-viz-mode')) {
        controls.appendChild(closeBtn);
    } else if (closeBtn.parentNode === controls) {
        controls.removeChild(closeBtn);
    }
}

// Trigger mode based on screen size or user preference
function checkScreenSize() {
    const controls = document.getElementById('osmControls');
    if (window.innerWidth <= 768 || window.innerHeight <= 600) {
        // Auto-enable on small screens
        if (!controls.classList.contains('full-viz-mode')) {
            toggleFullVizMode();
        }
    } else {
        // Disable on larger screens
        if (controls.classList.contains('full-viz-mode')) {
            toggleFullVizMode();
        }
    }
}

// Initialize
window.addEventListener('resize', checkScreenSize);
checkScreenSize();

// Search for locations worldwide
async function searchLocation(query) {
    if (!query || query.length < 3) {
        osmSearchResults.style.display = 'none';
        return;
    }

    try {
        const response = await fetch(`${NOMINATIM_URL}?q=${encodeURIComponent(query)}&format=json&limit=5`);
        const results = await response.json();

        displaySearchResults(results);
    } catch (error) {
        console.error('Search error:', error);
        infoBox.textContent = 'Search failed. Please try again.';
    }
}

// Display search results
function displaySearchResults(results) {
    osmSearchResults.innerHTML = '';

    if (results.length === 0) {
        osmSearchResults.innerHTML = '<div class="search-result-item">No results found</div>';
        osmSearchResults.style.display = 'block';
        return;
    }

    results.forEach(result => {
        const item = document.createElement('div');
        item.className = 'search-result-item';
        item.innerHTML = `
            <div class="search-result-name">${result.display_name}</div>
            <div class="search-result-type">${result.type} • ${result.class}</div>
        `;

        item.addEventListener('click', () => {
            const lat = parseFloat(result.lat);
            const lon = parseFloat(result.lon);
            // Navigate OSM Buildings to the searched location
            if (osmMap) {
                osmMap.setPosition({ latitude: lat, longitude: lon });
                osmMap.setZoom(16);
            }
            osmSearchInput.value = result.display_name;
            osmSearchResults.style.display = 'none';
            infoBox.textContent = `Location: ${result.display_name}`;
        });

        osmSearchResults.appendChild(item);
    });

    osmSearchResults.style.display = 'block';
}

// Initialize slide-over mode for measurement controls
function initMeasureSlideOver() {
    const controls = document.getElementById('measureControls');
    
    // Create drag handle
    const dragHandle = document.createElement('div');
    dragHandle.className = 'measure-drag-handle';
    dragHandle.title = 'Drag to expand/collapse measurement controls';
    
    // Create close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'measure-close-btn';
    closeBtn.innerHTML = '×';
    closeBtn.title = 'Close expanded view';
    
    // Create content wrapper
    const contentArea = document.createElement('div');
    contentArea.className = 'measure-content-area';
    
    // Move existing content into wrapper
    while (controls.firstChild) {
        contentArea.appendChild(controls.firstChild);
    }
    
    // Add new elements
    controls.appendChild(dragHandle);
    controls.appendChild(closeBtn);
    controls.appendChild(contentArea);
    
    // Toggle expand/collapse
    function toggleExpand() {
        controls.classList.toggle('expanded');
        controls.style.height = controls.classList.contains('expanded') 
            ? '100vh' 
            : '35vh';
    }
    
    // Event listeners
    closeBtn.onclick = toggleExpand;
    dragHandle.ondblclick = toggleExpand;
    
    // Make header clickable to expand
    const header = controls.querySelector('h3');
    if (header) {
        header.style.cursor = 'pointer';
        header.onclick = () => {
            if (!controls.classList.contains('expanded')) {
                toggleExpand();
            }
        };
    }
    
    // Enable drag functionality
    let isDragging = false;
    let startY = 0;
    let startHeight = 0;
    
    dragHandle.addEventListener('touchstart', startDrag);
    dragHandle.addEventListener('mousedown', startDrag);
    
    function startDrag(e) {
        isDragging = true;
        startY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;
        startHeight = controls.offsetHeight;
        
        document.addEventListener('touchmove', onDrag);
        document.addEventListener('mousemove', onDrag);
        document.addEventListener('touchend', stopDrag);
        document.addEventListener('mouseup', stopDrag);
        
        controls.style.transition = 'none';
        e.preventDefault();
    }
    
    function onDrag(e) {
        if (!isDragging) return;
        
        const currentY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;
        const deltaY = startY - currentY;
        const newHeight = startHeight + deltaY;
        const windowHeight = window.innerHeight;
        
        if (newHeight > windowHeight * 0.8) {
            controls.classList.add('expanded');
            controls.style.height = '100vh';
        } else if (newHeight < windowHeight * 0.3) {
            controls.classList.remove('expanded');
            controls.style.height = '35vh';
        } else {
            controls.style.height = `${newHeight}px`;
        }
    }
    
    function stopDrag() {
        isDragging = false;
        controls.style.transition = '';
    }
    
    // Auto-activate slide-over mode on mobile
    if (window.innerWidth <= 768) {
        controls.classList.add('slide-over-mode');
    }
}

// Run when measurement controls are shown
function showMeasureControls() {
    const controls = document.getElementById('measureControls');
    controls.style.display = 'block';
    
    // Initialize slide-over mode if needed
    if (window.innerWidth <= 768 && !controls.classList.contains('slide-over-mode')) {
        initMeasureSlideOver();
    }
}

// Hide measurement controls
function hideMeasureControls() {
    document.getElementById('measureControls').style.display = 'none';
}

// Add resize listener to adjust mode
window.addEventListener('resize', function() {
    const controls = document.getElementById('measureControls');
    if (controls.style.display === 'block') {
        if (window.innerWidth <= 768 && !controls.classList.contains('slide-over-mode')) {
            controls.classList.add('slide-over-mode');
        } else if (window.innerWidth > 768 && controls.classList.contains('slide-over-mode')) {
            controls.classList.remove('slide-over-mode', 'expanded');
            controls.style.cssText = '';
        }
    }
});

// FIXED: Update direction indicator with proper positioning and rotation
function updateDirectionIndicator() {
    if (!selectedBuildingId || !userPos) {
        directionIndicator.style.display = 'none';
        directionGuide.style.display = 'none';
        return;
    }

    const b = buildingLayers.find(x => String(x.id) === String(selectedBuildingId));
    if (!b) {
        directionIndicator.style.display = 'none';
        directionGuide.style.display = 'none';
        return;
    }

    const centroid = computeCentroid(b.coords);
    const dist = haversine(userPos.lat, userPos.lon, centroid.lat, centroid.lon);
    const br = bearing(userPos.lat, userPos.lon, centroid.lat, centroid.lon);

    // Calculate relative bearing (how much to turn from current heading)
    const rel = ((br - deviceHeading + 540) % 360) - 180;

    // Update direction guide with FLOAT values
    guideBuildingName.textContent = b.name;
    const bearingElement = guideBearingInfo.querySelector('.bearing-value');
    const distanceElement = guideBearingInfo.querySelector('.distance-value');
    bearingElement.textContent = `${br.toFixed(2)}°`;
    distanceElement.textContent = `${dist.toFixed(2)}m`;
    directionGuide.style.display = 'block';

    // Position the triangle indicator at the edge pointing towards the building
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    const maxDistance = Math.min(centerX, centerY) * 0.8; // Increased distance for better visibility

    // Calculate position based on relative bearing - FIXED: Proper positioning
    const angleRad = toRad(rel);
    const x = centerX + Math.sin(angleRad) * maxDistance;
    const y = centerY - Math.cos(angleRad) * maxDistance;

    // Position and rotate the triangle - FIXED: Proper rotation and positioning
    directionIndicator.style.left = `${x}px`;
    directionIndicator.style.top = `${y}px`;

    // Set CSS custom property for rotation and apply animation
    directionIndicator.style.setProperty('--arrow-rotation', `${rel}deg`);
    directionIndicator.style.animation = `floatArrow 2s infinite ease-in-out`;
    directionIndicator.style.display = 'block';

    // Update compass needle to show absolute bearing with smooth transition
    compassNeedle.style.transform = `translate(-50%, -100%) rotate(${br}deg)`;
    compassDegree.textContent = `${br.toFixed(1)}°`;

    // Update enhanced compass
    enhancedCompassNeedle.style.transform = `translate(-50%, -100%) rotate(${br}deg)`;
    enhancedCompassDegree.textContent = `${br.toFixed(1)}°`;

    // Update navigation info with turn direction and FLOAT values
    let turnDirection = "";
    let turnAngle = Math.abs(rel);

    if (turnAngle < 5) {
        turnDirection = "Straight ahead";
    } else if (rel > 0) {
        turnDirection = `Turn right ${turnAngle.toFixed(1)}°`;
    } else {
        turnDirection = `Turn left ${turnAngle.toFixed(1)}°`;
    }

    navText.innerHTML = `<strong>${b.name}</strong><br>${turnDirection}<br>Distance: ${dist.toFixed(2)}m`;

    // Update info box with detailed information and FLOAT values
    infoBox.innerHTML = `${b.name} — ${dist.toFixed(2)} m · Bearing: ${br.toFixed(2)}° · Turn: ${rel.toFixed(2)}°`;
}

// Start app
startBtn.onclick = () => {
    splash.style.animation = 'fadeOut 1s ease forwards';

    setTimeout(() => {
        splash.style.display = 'none';
        appDiv.style.display = 'block';
        initMap();
        
        // Show location request button only if location permission wasn't granted
        if (!locationPermissionGranted) {
            locationRequestBtn.style.display = 'flex';
        }
        
        // Only start location tracking if permission was granted
        if (locationPermissionGranted) {
            startLocationWatch();
        } else {
            infoBox.textContent = 'Location tracking disabled. Enable in settings to use navigation features.';
        }
        
        // Only request orientation if permission was granted
        if (orientationPermissionGranted) {
            requestOrientationPermission();
        }
        
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        loadFixedBuildings();
        showMapMode();
        init3DModelViewer(); // Initialize 3D model viewer
        
        // NEW: Initialize route type selection
        initRouteTypeSelection();
        
        // NEW: Initialize measurement event listeners
        initMeasurementEventListeners();
        
    }, 1000);
};

// NEW: Initialize measurement event listeners
function initMeasurementEventListeners() {
    // Tool selection
    measureToolButtons.forEach(button => {
        button.addEventListener('click', function() {
            const tool = this.getAttribute('data-tool');
            changeMeasurementTool(tool);
        });
    });

    // Color selection
    colorOptions.forEach(option => {
        option.addEventListener('click', function() {
            const color = this.getAttribute('data-color');
            changeMeasurementColor(color);
        });
    });

    // Symbol selection
    symbolOptions.forEach(option => {
        option.addEventListener('click', function() {
            const symbol = this.getAttribute('data-symbol');
            changeMeasurementSymbol(symbol);
        });
    });

    // Stroke width slider
    measureStrokeSlider.addEventListener('input', function() {
        currentStrokeWidth = parseInt(this.value);
        updateMeasurementControls();
        
        // Redraw with new stroke width
        if (measurementPoints.length > 0) {
            const currentState = {
                points: [...measurementPoints],
                layers: [...measurementLayers]
            };
            clearMeasurementLayers();
            measurementPoints = currentState.points;
            restoreFromHistory();
        }
    });

    // Opacity slider
    measureOpacitySlider.addEventListener('input', function() {
        currentOpacity = parseInt(this.value) / 100;
        updateMeasurementControls();
        
        // Redraw with new opacity
        if (measurementPoints.length > 0 && currentToolType === 'area') {
            const currentState = {
                points: [...measurementPoints],
                layers: [...measurementLayers]
            };
            clearMeasurementLayers();
            measurementPoints = currentState.points;
            restoreFromHistory();
        }
    });

    // Undo/Redo/Clear buttons
    undoBtn.addEventListener('click', undoMeasurement);
    redoBtn.addEventListener('click', redoMeasurement);
    clearBtn.addEventListener('click', clearMeasurements);
    exportBtn.addEventListener('click', exportMeasurements);
}

// NEW: Initialize route type selection
function initRouteTypeSelection() {
    routeTypeButtons.forEach(button => {
        button.addEventListener('click', function() {
            const type = this.getAttribute('data-type');
            changeRouteType(type);
        });
    });
}

// Initialize 3D Model Viewer - FIXED: Proper initialization with WRC model
function init3DModelViewer() {
    // Model switching functionality
    modelSelectorButtons.forEach(button => {
        button.addEventListener('click', function() {
            const modelType = this.getAttribute('data-model');
            
            // Update active button
            modelSelectorButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            // Show/hide models
            if (modelType === 'seoul') {
                seoulModel.style.display = 'block';
                free3dModel.style.display = 'none';
                if (wrcModel) wrcModel.style.display = 'none';
                
                // Update model info
                modelInfoText.innerHTML = `
                    <a href="https://sketchfab.com/3d-models/seoul-city-gameready-render-blender-pbr-437c621c016c4f15a68b106ba2c4db87?utm_medium=embed&utm_campaign=share-popup&utm_content=437c621c016c4f15a68b106ba2c4db87" target="_blank" rel="nofollow">
                        Seoul City | Gameready | Render | Blender | PBR
                    </a> by 
                    <a href="https://sketchfab.com/abhayexe?utm_medium=embed&utm_campaign=share-popup&utm_content=437c621c016c4f15a68b106ba2c4db87" target="_blank" rel="nofollow">
                        abhayexe
                    </a> on 
                    <a href="https://sketchfab.com?utm_medium=embed&utm_campaign=share-popup&utm_content=437c621c016c4f15a68b106ba2c4db87" target="_blank" rel="nofollow">
                        Sketchfab
                    </a>
                `;
                
                // Update model details
                modelDetails.innerHTML = `
                    <li>
                        <span class="value">Title: Seoul City</span>
                    </li>
                    <li>
                        <span class="value">Type: Game-ready 3D Model</span>
                    </li>
                    <li>
                        <span class="value">Software: Blender</span>
                    </li>
                    <li>
                        <span class="value">Rendering: PBR Materials</span>
                    </li>
                    <li>
                        <span class="value">Creator: abhayexe</span>
                    </li>
                    <li>
                        <span class="value">Platform: Sketchfab</span>
                    </li>
                `;
            } else if (modelType === 'free3d') {
                seoulModel.style.display = 'none';
                free3dModel.style.display = 'block';
                if (wrcModel) wrcModel.style.display = 'none';
                
                // Update model info
                modelInfoText.innerHTML = `
                    <a href="https://sketchfab.com/3d-models/free3dmodel-c9fbac0b50ee420e9b536b9d0c94f909?utm_medium=embed&utm_campaign=share-popup&utm_content=c9fbac0b50ee420e9b536b9d0c94f909" target="_blank" rel="nofollow">
                        Free3DModel
                    </a> by 
                    <a href="https://sketchfab.com/thakurnikee47?utm_medium=embed&utm_campaign=share-popup&utm_content=c9fbac0b50ee420e9b536b9d0c94f909" target="_blank" rel="nofollow">
                        thakurnikee47
                    </a> on 
                    <a href="https://sketchfab.com?utm_medium=embed&utm_campaign=share-popup&utm_content=c9fbac0b50ee420e9b536b9d0c94f909" target="_blank" rel="nofollow">
                        Sketchfab
                    </a>
                `;
                
                // Update model details
                modelDetails.innerHTML = `
                    <li>
                        <span class="value">Title: Free3DModel</span>
                    </li>
                    <li>
                        <span class="value">Type: 3D Model</span>
                    </li>
                    <li>
                        <span class="value">Creator: thakurnikee47</span>
                    </li>
                    <li>
                        <span class="value">Platform: Sketchfab</span>
                    </li>
                `;
            } else if (modelType === 'wrc' && wrcModel) {
                seoulModel.style.display = 'none';
                free3dModel.style.display = 'none';
                wrcModel.style.display = 'block';
                
                // Update model info for WRC
                modelInfoText.innerHTML = `
                    <a href="https://lcc-viewer.xgrids.com/pub/dbdxnc-ric_wrc" target="_blank" rel="nofollow">
                        Western Regional Campus 3D Model
                    </a> on 
                    <a href="https://xgrids.com" target="_blank" rel="nofollow">
                        XGrids Viewer</a>
                `;
                
                // Update model details for WRC
                modelDetails.innerHTML = `
                    <li>
                        <span class="value">Title: Western Regional Campus</span>
                    </li>
                    <li>
                        <span class="value">Total Number of Floors:- 15</span>
                    </li>
                    <li>
                        <span class="value">Viewer: XGrids LCC Viewer</span>
                    </li>
                    <li>
                        <span class="value">Opening Time:- 6:00 AM - 4:00 PM</span>
                    </li>
                    <li>
                        <span class="value">Format: WebGL Interactive</span>
                    </li>
                    <li>
                        <span class="value">Platform: XGrids</span>
                    </li>
                `;
            }
        });
    });

    

    // Reset view button functionality
    resetViewBtn.addEventListener('click', function() {
        // Reload the current model
        const activeModel = document.querySelector('.model-selector-btn.active').getAttribute('data-model');
        if (activeModel === 'seoul') {
            seoulModel.src = seoulModel.src;
        } else if (activeModel === 'free3d') {
            free3dModel.src = free3dModel.src;
        } else if (activeModel === 'wrc' && wrcModel) {
            wrcModel.src = wrcModel.src;
        }
    });

    // Fullscreen button functionality
    fullscreenBtn.addEventListener('click', function() {
        const modelWrapper = document.querySelector('.model-viewer-wrapper');
        if (modelWrapper.requestFullscreen) {
            modelWrapper.requestFullscreen();
        } else if (modelWrapper.mozRequestFullScreen) {
            modelWrapper.mozRequestFullScreen();
        } else if (modelWrapper.webkitRequestFullscreen) {
            modelWrapper.webkitRequestFullscreen();
        } else if (modelWrapper.msRequestFullscreen) {
            modelWrapper.msRequestFullscreen();
        }
    });

    // Close model viewer
    closeModelViewer.addEventListener('click', function() {
        modelViewer.style.display = 'none';
    });
}

// Show 3D Model Viewer
function showModelViewer() {
    modelViewer.style.display = 'flex';
}

// Initialize OSM Buildings map - FIXED VERSION
function initOSMBuildings() {
    if (osmMap) return;

    try {
        osmMap = new OSMBuildings({
            container: 'osmBuildingsView',
            position: { latitude: 28.2550, longitude: 83.9765 },
            zoom: currentZoom,
            minZoom: 15,
            maxZoom: 20,
            tilt: currentTilt,
            rotation: currentRotation,
            attribution: '© Data <a href="https://openstreetmap.org/copyright/">OpenStreetMap</a> © Map <a href="https://osmbuildings.org/copyright/">OSM Buildings</a>'
        });

        // Add map tiles and building data
        osmMap.addMapTiles('https://tile-a.openstreetmap.fr/hot/{z}/{x}/{y}.png');
        osmMap.addGeoJSONTiles('https://{s}.data.osmbuildings.org/0.2/59fcc2e8/tile/{z}/{x}/{y}.json');

        // Setup OSM Buildings event listeners
        setupOSMBuildingsEventListeners();
        updateOSMControls();

        console.log("OSM Buildings initialized successfully");
    } catch (error) {
        console.error('Error initializing OSM Buildings:', error);
        infoBox.textContent = 'Error loading OSM Buildings 3D view';
    }
}

// Setup OSM Buildings event listeners - FIXED VERSION
function setupOSMBuildingsEventListeners() {
    // Event listeners for sliders
    osmTiltSlider.addEventListener('input', function() {
        currentTilt = parseInt(this.value);
        if (osmMap) {
            osmMap.setTilt(currentTilt);
        }
        updateOSMControls();
    });

    osmRotationSlider.addEventListener('input', function() {
        currentRotation = parseInt(this.value);
        if (osmMap) {
            osmMap.setRotation(currentRotation);
        }
        updateOSMControls();
    });

    osmZoomSlider.addEventListener('input', function() {
        currentZoom = parseInt(this.value);
        if (osmMap) {
            osmMap.setZoom(currentZoom);
        }
        updateOSMControls();
    });

    // Tilt buttons
    osmTiltUp.addEventListener('click', function() {
        currentTilt = Math.min(80, currentTilt + 5);
        if (osmMap) {
            osmMap.setTilt(currentTilt);
        }
        updateOSMControls();
    });

    osmTiltDown.addEventListener('click', function() {
        currentTilt = Math.max(0, currentTilt - 5);
        if (osmMap) {
            osmMap.setTilt(currentTilt);
        }
        updateOSMControls();
    });

    // Rotation buttons
    osmRotateLeft.addEventListener('click', function() {
        currentRotation = (currentRotation - 15) % 360;
        if (osmMap) {
            osmMap.setRotation(currentRotation);
        }
        updateOSMControls();
    });

    osmRotateRight.addEventListener('click', function() {
        currentRotation = (currentRotation + 15) % 360;
        if (osmMap) {
            osmMap.setRotation(currentRotation);
        }
        updateOSMControls();
    });

    // Toggle rotation
    osmToggleRotation.addEventListener('click', function() {
        isRotating = !isRotating;
        this.classList.toggle('active', isRotating);
        this.textContent = isRotating ? 'Stop Rotation' : 'Auto Rotate';

        if (isRotating) {
            lastRenderTime = 0;
            rotationAnimationId = requestAnimationFrame(rotateOSMMap);
        } else {
            cancelAnimationFrame(rotationAnimationId);
        }
    });

    // Zoom buttons
    osmZoomIn.addEventListener('click', function() {
        currentZoom = Math.min(20, currentZoom + 1);
        if (osmMap) {
            osmMap.setZoom(currentZoom);
        }
        updateOSMControls();
    });

    osmZoomOut.addEventListener('click', function() {
        currentZoom = Math.max(15, currentZoom - 1);
        if (osmMap) {
            osmMap.setZoom(currentZoom);
        }
        updateOSMControls();
    });

    // Current location button
    osmCurrentLocationBtn.addEventListener('click', goToOSMCurrentLocation);

    // Reset button
    osmResetView.addEventListener('click', goToOSMCurrentLocation);

    // Location buttons
    document.querySelectorAll('.osm-location-btn:not(#osmCurrentLocationBtn)').forEach(button => {
        button.addEventListener('click', function() {
            const lat = parseFloat(this.getAttribute('data-lat'));
            const lon = parseFloat(this.getAttribute('data-lon'));
            changeOSMLocation(lat, lon);
        });
    });

    // Search functionality
    osmSearchButton.addEventListener('click', () => {
        const query = osmSearchInput.value.trim();
        if (query) {
            searchLocation(query);
        }
    });

    osmSearchInput.addEventListener('input', () => {
        const query = osmSearchInput.value.trim();
        if (query.length >= 3) {
            searchLocation(query);
        } else {
            osmSearchResults.style.display = 'none';
        }
    });

    osmSearchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const query = osmSearchInput.value.trim();
            if (query) {
                searchLocation(query);
            }
        }
    });

    // Close search results when clicking outside
    document.addEventListener('click', (e) => {
        if (!osmControls.contains(e.target)) {
            osmSearchResults.style.display = 'none';
        }
    });
}

// Update OSM Buildings controls
function updateOSMControls() {
    osmTiltValue.textContent = currentTilt + '°';
    osmRotationValue.textContent = currentRotation + '°';
    osmZoomValue.textContent = currentZoom;

    osmTiltSlider.value = currentTilt;
    osmRotationSlider.value = currentRotation;
    osmZoomSlider.value = currentZoom;
}

// Go to user's current location in OSM Buildings
function goToOSMCurrentLocation() {
    if (userPos && osmMap) {
        osmMap.setPosition({ latitude: userPos.lat, longitude: userPos.lon });

        // Reset view settings
        currentTilt = 0;
        currentRotation = 0;
        currentZoom = 16;
        if (osmMap) {
            osmMap.setTilt(currentTilt);
            osmMap.setRotation(currentRotation);
            osmMap.setZoom(currentZoom);
        }
        updateOSMControls();

        // Stop rotation if active
        if (isRotating) {
            isRotating = false;
            osmToggleRotation.classList.remove('active');
            osmToggleRotation.textContent = 'Auto Rotate';
            cancelAnimationFrame(rotationAnimationId);
        }
    }
}

// Change OSM Buildings location
function changeOSMLocation(lat, lon) {
    if (osmMap) {
        osmMap.setPosition({ latitude: lat, longitude: lon });
    }
}

// Optimized rotation animation for OSM Buildings
function rotateOSMMap(timestamp) {
    if (!isRotating || !osmMap) return;

    // Frame rate control
    if (timestamp - lastRenderTime < frameInterval) {
        rotationAnimationId = requestAnimationFrame(rotateOSMMap);
        return;
    }

    lastRenderTime = timestamp;

    // Adjust rotation speed
    let rotationSpeed = 0.5; // Smooth rotation

    currentRotation = (currentRotation + rotationSpeed) % 360;
    osmMap.setRotation(currentRotation);
    updateOSMControls();

    rotationAnimationId = requestAnimationFrame(rotateOSMMap);
}

// Show arrival notification
function showArrivalNotification(buildingName) {
    const existingNotification = document.querySelector('.arrival-notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = 'arrival-notification';
    notification.innerHTML = `
        <h3>🎉 Congratulations!</h3>
        <p>You have arrived at <strong>${buildingName}</strong></p>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Update mini map with route and position
function updateMiniMap() {
    if (!miniMap || !userPos) return;

    if (currentDestination && routeToBuilding) {
        const bounds = L.latLngBounds([userPos.lat, userPos.lon], [routeToBuilding.lat, routeToBuilding.lon]);
        miniMap.fitBounds(bounds, { padding: [10, 10] });
    } else {
        miniMap.setView([userPos.lat, userPos.lon], 17);
    }

    if (miniUserMarker) {
        miniUserMarker.setLatLng([userPos.lat, userPos.lon]);
    }

    if (currentDestination && routeToBuilding) {
        updateMiniMapRoute();
    }

    if (selectedBuildingId && routeToBuilding) {
        const b = buildingLayers.find(x => String(x.id) === String(selectedBuildingId));
        if (b) {
            const centroid = computeCentroid(b.coords);
            const dist = haversine(userPos.lat, userPos.lon, centroid.lat, centroid.lon);
            const br = bearing(userPos.lat, userPos.lon, centroid.lat, centroid.lon);
            const rel = ((br - deviceHeading + 540) % 360) - 180;

            if (dist <= ARRIVAL_DISTANCE && !arrivalShown) {
                showArrivalNotification(b.name);
                arrivalShown = true;
                navText.innerHTML = `<strong>${b.name}</strong><br>🎉 You have arrived!`;
                directionIndicator.style.display = 'none';
                directionGuide.style.display = 'none';
            } else if (dist > ARRIVAL_DISTANCE) {
                arrivalShown = false;
            }

            if (totalDistance > 0) {
                const remaining = Math.max(0, totalDistance - dist);
                const progress = Math.max(0, 100 - (remaining / totalDistance * 100));
                distanceProgress.style.width = `${progress}%`;
            }
        }
    }
}

// Update route line on mini map
function updateMiniMapRoute() {
    if (!miniMap || !userPos || !routeToBuilding) return;

    if (miniRouteLine) {
        miniMap.removeLayer(miniRouteLine);
    }

    miniRouteLine = L.polyline([
        [userPos.lat, userPos.lon],
        [routeToBuilding.lat, routeToBuilding.lon]
    ], {
        color: ROUTE_TYPES[currentRouteType].color,
        weight: 4,
        opacity: 0.8,
        lineCap: 'round',
        lineJoin: 'round'
    }).addTo(miniMap);

    if (!miniDestinationMarker) {
        miniDestinationMarker = L.marker([routeToBuilding.lat, routeToBuilding.lon], {
            icon: L.divIcon({
                className: 'destination-marker',
                html: '<div style="background:#ff6b6b;width:10px;height:10px;border-radius:50%;border:2px solid white;box-shadow:0 0 5px rgba(0,0,0,0.5)"></div>',
                iconSize: [14, 14],
                iconAnchor: [7, 7]
            })
        }).addTo(miniMap);
    } else {
        miniDestinationMarker.setLatLng([routeToBuilding.lat, routeToBuilding.lon]);
    }
}

// Initialize mini map for AR view
function initMiniMap() {
    if (miniMap) return;

    miniMap = L.map('miniMap', {
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        touchZoom: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false
    }).setView([28.2550,83.9765], 17);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
    }).addTo(miniMap);

    if (userPos) {
        miniUserMarker = L.marker([userPos.lat, userPos.lon], {
            icon: L.divIcon({
                className: 'mini-user-marker',
                html: '<div style="background:#1e90ff;width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 0 5px rgba(0,0,0,0.5)"></div>',
                iconSize: [16, 16],
                iconAnchor: [8, 8]
            })
        }).addTo(miniMap);
    }
}

// Load fixed campus dataset
function loadFixedBuildings(){
    usingFixed = true;
    clearBuildings();
    FIXED_BUILDINGS.forEach((p, index) => {
        const color = BUILDING_COLORS[index % BUILDING_COLORS.length];

        const marker = L.marker([p.lat,p.lon]).addTo(map).bindPopup(`
            <strong>${p.name}</strong><br>
            ${p.description || ''}<br>
            <button onclick="viewBuildingModel('${p.id}')" style="margin-top:5px;padding:5px;background:#3182ce;color:white;border:none;border-radius:4px;cursor:pointer">
                View 3D Model
            </button>
        `);
        const size = 0.00005;
        const coords = [
            [p.lat - size, p.lon - size],
            [p.lat - size, p.lon + size],
            [p.lat + size, p.lon + size],
            [p.lat + size, p.lon - size]
        ];
        const poly = L.polygon(coords, { color, weight:1, fillOpacity:0.25 }).addTo(map);
        buildingLayers.push({
            id: p.id,
            name: p.name,
            coords: coords,
            layer: poly,
            marker,
            color,
            modelUrl: p.modelUrl,
            description: p.description
        });
    });
    populateBuildingSelect();
    infoBox.textContent = 'Loaded fixed campus buildings.';
}

// View building 3D model
function viewBuildingModel(buildingId) {
    const building = buildingLayers.find(b => b.id === buildingId);
    if (building) {
        // For now, we'll just show the Seoul City model
        showModelViewer();
    } else {
        alert('Building not found');
    }
}

// Fetch buildings from OSM via Overpass
async function loadOSMBuildings(){
    if(!userPos){ alert('Waiting for GPS first'); return; }
    usingFixed = false;
    await fetchAndRenderBuildings(userPos.lat, userPos.lon);
}

// Clear building layers
function clearBuildings(){
    buildingLayers.forEach(b => {
        try{
            map.removeLayer(b.layer);
            if(b.marker) map.removeLayer(b.marker);
        }catch(e){}
    });
    buildingLayers = [];
    if(routingControl){ map.removeControl(routingControl); routingControl = null; }
    clearBuildingDots();
    directionIndicator.style.display = 'none';
    directionGuide.style.display = 'none';
}

// Clear building dots from AR view
function clearBuildingDots() {
    buildingDots.forEach(dot => {
        if (dot && dot.parentNode) {
            dot.parentNode.removeChild(dot);
        }
    });
    buildingDots = [];
}

// Populate select list
function populateBuildingSelect(){
    buildingSelect.innerHTML = '<option value="">— Choose building —</option>';
    buildingLayers.forEach(b => {
        const opt = document.createElement('option'); opt.value = b.id; opt.text = b.name;
        buildingSelect.appendChild(opt);
    });
}

// Overpass fetch function
async function fetchAndRenderBuildings(lat, lon){
    try{
        infoBox.textContent = 'Loading nearby OSM buildings...';
        const q = `[out:json][timeout:25];(way["building"](around:${BUILDING_FETCH_RADIUS},${lat},${lon});relation["building"](around:${BUILDING_FETCH_RADIUS},${lat},${lon}););out body;>;out skel qt;`;
        const res = await fetch(OVERPASS_URL, { method:'POST', body: q });
        if(!res.ok) throw new Error('Overpass error ' + res.status);
        const json = await res.json();
        const nodes = {};
        json.elements.filter(e => e.type === 'node').forEach(n => nodes[n.id] = {lat:n.lat, lon:n.lon});
        const ways = json.elements.filter(e => e.type === 'way' && e.tags && e.tags.building && e.nodes && e.nodes.length>2);
        clearBuildings();
        if(ways.length === 0){
            infoBox.textContent = 'No OSM building footprints found nearby; keep fixed list or refresh.';
            return;
        }
        ways.forEach((w, index) => {
            const coords = w.nodes.map(id => nodes[id]).filter(Boolean).map(n => [n.lat, n.lon]);
            if(coords.length < 3) return;
            const name = (w.tags && (w.tags.name || w.tags.building)) || 'Building';
            const color = BUILDING_COLORS[index % BUILDING_COLORS.length];
            const poly = L.polygon(coords, { color, weight:1, fillOpacity:0.25 }).addTo(map).bindPopup(name);
            buildingLayers.push({ id: w.id, name, coords, layer: poly, color });
        });
        populateBuildingSelect();
        infoBox.textContent = `Loaded ${buildingLayers.length} OSM buildings.`;
    }catch(err){
        console.error(err);
        infoBox.textContent = 'Failed to load OSM buildings — fallback to fixed list.';
        loadFixedBuildings();
    }
}

// NEW: Enhanced routing with caching and fallback
function showRouteTo(lat, lon){
    if(!userPos){ 
        showRouteStatus('User position unknown. Please enable location services.', 'error');
        return; 
    }

    // Check if we have a cached route
    const cacheKey = `${userPos.lat.toFixed(6)},${userPos.lon.toFixed(6)}_${lat.toFixed(6)},${lon.toFixed(6)}_${currentRouteType}`;
    if (routeCache[cacheKey]) {
        useCachedRoute(routeCache[cacheKey], lat, lon);
        return;
    }

    // Clear any existing route
    if(routingControl){ 
        map.removeControl(routingControl); 
        routingControl = null; 
    }

    totalDistance = haversine(userPos.lat, userPos.lon, lat, lon);

    const routeConfig = ROUTE_TYPES[currentRouteType];

    // Show route calculation status
    showRouteStatus(`Calculating ${routeConfig.name} route to destination...`, 'info');

    // Try multiple routing services with fallback
    let currentServiceIndex = 0;
    let routeSuccess = false;

    function tryNextService() {
        if (currentServiceIndex >= routeConfig.serviceUrls.length) {
            // All services failed, try to use a straight line as fallback
            createFallbackRoute(lat, lon);
            return;
        }

        const serviceUrl = routeConfig.serviceUrls[currentServiceIndex];
        console.log(`Trying routing service: ${serviceUrl}`);

        // Clear any existing route
        if(routingControl){ 
            map.removeControl(routingControl); 
            routingControl = null; 
        }

        routingControl = L.Routing.control({
            waypoints: [ L.latLng(userPos.lat, userPos.lon), L.latLng(lat, lon) ],
            router: L.Routing.osrmv1({ 
                serviceUrl: serviceUrl,
                profile: routeConfig.profile
            }),
            show: true,
            addWaypoints: false,
            routeWhileDragging: false,
            fitSelectedRoutes: true,
            lineOptions: { 
                styles: [{ 
                    color: routeConfig.color, 
                    weight: 4,
                    opacity: 0.7
                }] 
            },
            collapsible: true,
            containerClassName: 'custom-routing-container'
        }).addTo(map);

        // Handle route calculation events
        routingControl.on('routesfound', function(e) {
            const routes = e.routes;
            if (routes && routes.length > 0) {
                const route = routes[0];
                const distance = (route.summary.totalDistance / 1000).toFixed(2);
                const time = (route.summary.totalTime / 60).toFixed(1);
                
                showRouteStatus(`${routeConfig.name} route calculated: ${distance} km, ${time} min`, 'success');
                infoBox.textContent = `${routeConfig.name} route calculated: ${distance} km, ${time} min`;
                
                // Cache the successful route
                routeCache[cacheKey] = {
                    coordinates: route.coordinates,
                    instructions: route.instructions,
                    summary: route.summary
                };
                localStorage.setItem('routeCache', JSON.stringify(routeCache));
                
                // Store route information for AR navigation
                routeToBuilding = { lat, lon };
                arrivalShown = false;
                routeSuccess = true;
                
                // Update mini map if in AR mode
                if (cameraView.style.display !== 'none') {
                    updateMiniMap();
                }
            } else {
                // No routes found, try next service
                currentServiceIndex++;
                setTimeout(tryNextService, 500);
            }
        });

        routingControl.on('routingerror', function(e) {
            console.error('Routing error:', e.error);
            // Try next service
            currentServiceIndex++;
            setTimeout(tryNextService, 500);
        });

        // Set timeout for this specific service attempt
        setTimeout(() => {
            if (!routeSuccess && routingControl) {
                console.log(`Service ${serviceUrl} timed out, trying next...`);
                map.removeControl(routingControl);
                routingControl = null;
                currentServiceIndex++;
                tryNextService();
            }
        }, 8000);
    }

    // Start trying services
    tryNextService();
}

// NEW: Use cached route
function useCachedRoute(cachedRoute, lat, lon) {
    // Clear any existing route
    if(routingControl){ 
        map.removeControl(routingControl); 
        routingControl = null; 
    }

    // Show cache indicator
    routeCacheIndicator.style.display = 'block';
    setTimeout(() => {
        routeCacheIndicator.style.display = 'none';
    }, 3000);

    // Create route from cache
    routingControl = L.Routing.control({
        waypoints: [ L.latLng(userPos.lat, userPos.lon), L.latLng(lat, lon) ],
        routeWhileDragging: false,
        fitSelectedRoutes: true,
        lineOptions: { 
            styles: [{ 
                color: ROUTE_TYPES[currentRouteType].color, 
                weight: 4,
                opacity: 0.7
            }] 
        },
        createMarker: function() { return null; }
    }).addTo(map);

    // Manually set the route
    routingControl.setWaypoints([ L.latLng(userPos.lat, userPos.lon), L.latLng(lat, lon) ]);

    // Store route information for AR navigation
    routeToBuilding = { lat, lon };
    arrivalShown = false;
    isUsingCachedRoute = true;

    const distance = (cachedRoute.summary.totalDistance / 1000).toFixed(2);
    const time = (cachedRoute.summary.totalTime / 60).toFixed(1);
    infoBox.textContent = `${ROUTE_TYPES[currentRouteType].name} route (cached): ${distance} km, ${time} min`;

    // Update mini map if in AR mode
    if (cameraView.style.display !== 'none') {
        updateMiniMap();
    }
}

// NEW: Create fallback route when all services fail
function createFallbackRoute(lat, lon) {
    // Clear any existing route
    if(routingControl){ 
        map.removeControl(routingControl); 
        routingControl = null; 
    }

    // Create a straight line as fallback
    const fallbackRoute = L.polyline([
        [userPos.lat, userPos.lon],
        [lat, lon]
    ], {
        color: ROUTE_TYPES[currentRouteType].color,
        weight: 4,
        opacity: 0.7,
        dashArray: '10, 10'
    }).addTo(map);

    // Store route information for AR navigation
    routeToBuilding = { lat, lon };
    arrivalShown = false;

    const distance = (haversine(userPos.lat, userPos.lon, lat, lon) / 1000).toFixed(2);
    infoBox.textContent = `Direct route (no path available): ${distance} km`;

    showRouteStatus('Using direct route (routing services unavailable)', 'error');

    // Update mini map if in AR mode
    if (cameraView.style.display !== 'none') {
        updateMiniMap();
    }
}

// NEW: Show route calculation status
function showRouteStatus(message, type) {
    routeStatus.textContent = message;
    routeStatus.className = 'route-status';
    if (type === 'error') {
        routeStatus.classList.add('error');
    } else if (type === 'success') {
        routeStatus.classList.add('success');
    }
    routeStatus.style.display = 'block';

    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
        setTimeout(() => {
            routeStatus.style.display = 'none';
        }, 5000);
    }
}

// Start location tracking WITHOUT Kalman filter
function startLocationWatch(){
    if(!navigator.geolocation){ alert('Geolocation not supported'); return; }

    // Load cached routes
    const cachedRoutes = localStorage.getItem('routeCache');
    if (cachedRoutes) {
        routeCache = JSON.parse(cachedRoutes);
    }

    watchId = navigator.geolocation.watchPosition(pos => {
        userPos = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        infoBox.textContent = `Location: ${userPos.lat.toFixed(6)}, ${userPos.lon.toFixed(6)} · Heading: ${deviceHeading.toFixed(2)}°`;
        
        if(!userMarker) {
            userMarker = L.circleMarker([userPos.lat, userPos.lon], { 
                radius:6, 
                fillColor:'#1e90ff', 
                color:'#fff', 
                weight:1, 
                fillOpacity:1 
            }).addTo(map).bindPopup('You are here');
        } else {
            userMarker.setLatLng([userPos.lat, userPos.lon]);
        }
        
        if(map && (document.getElementById('map').style.display !== 'none')) {
            map.setView([userPos.lat, userPos.lon]);
        }
        
        if(selectedBuildingId){
            const b = buildingLayers.find(x => String(x.id) === String(selectedBuildingId));
            if(b){
                const c = computeCentroid(b.coords);
                showRouteTo(c.lat, c.lon);
            }
        }

        if (cameraView.style.display !== 'none') {
            updateMiniMap();
        }
    }, err => {
        console.warn('Geo error', err);
        infoBox.textContent = 'Location error — allow location.';
    }, { 
        enableHighAccuracy: true, 
        maximumAge: 1500, 
        timeout: 10000 
    });
}

// FIXED: Orientation permission & listener with proper updates
function requestOrientationPermission(){
    let lastUpdate = 0;
    const UPDATE_INTERVAL = 100;

    function handleOrientation(e){
        const now = Date.now();
        if (now - lastUpdate < UPDATE_INTERVAL) return;
        lastUpdate = now;

        if(e.webkitCompassHeading !== undefined) {
            deviceHeading = e.webkitCompassHeading;
        } else if(e.alpha !== null) {
            deviceHeading = 360 - e.alpha;
        }

        // Update info box with float value
        infoBox.textContent = `Location: ${userPos ? `${userPos.lat.toFixed(6)}, ${userPos.lon.toFixed(6)}` : 'Unknown'} · Heading: ${deviceHeading.toFixed(2)}°`;

        // Update direction indicator in real-time
        if (cameraView.style.display !== 'none') {
            updateMiniMap();
            updateDirectionIndicator();
        }
    }

    if(typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function'){
        DeviceOrientationEvent.requestPermission().then(res => {
            if(res === 'granted') {
                window.addEventListener('deviceorientation', handleOrientation, true);
                infoBox.textContent = 'Orientation permission granted';
            } else {
                infoBox.textContent = 'Orientation permission denied';
            }
        }).catch(err => {
            console.warn(err);
            infoBox.textContent = 'Orientation unavailable';
        });
    } else {
        window.addEventListener('deviceorientation', handleOrientation, true);
    }
}

// NEW: Continue with AR mode after camera permission handling - FIXED FOR HTTPS
async function continueWithARMode() {
    document.getElementById('map').style.display = 'none';
    cameraView.style.display = 'block';
    measureControls.style.display = 'none';
    osmControls.style.display = 'none';
    osmBuildingsView.style.display = 'none';
    document.getElementById('panel').style.display = 'block';
    mapTypeControls.style.display = 'none';
    modelViewer.style.display = 'none';
    enhancedCompass.style.display = 'flex';
    oldCompass.style.display = 'none';
    
    try {
        if (cameraPermissionGranted && window.isSecureContext) {
            console.log("Attempting to access camera in secure context...");
            
            if (camStream) {
                console.log("Reusing existing camera stream");
                camVideo.srcObject = camStream;
                await camVideo.play();
                infoBox.textContent = 'AR Mode: Using live camera feed';
            } else {
                try {
                    const constraints = {
                        video: {
                            facingMode: 'environment',
                            width: { ideal: 1280 },
                            height: { ideal: 720 }
                        },
                        audio: false
                    };
                    
                    camStream = await navigator.mediaDevices.getUserMedia(constraints);
                    camVideo.srcObject = camStream;
                    await camVideo.play();
                    infoBox.textContent = 'AR Mode: Using live camera feed';
                } catch (streamError) {
                    console.warn("Failed to get camera stream:", streamError);
                    createSimulatedCameraView();
                    infoBox.textContent = 'AR Mode: Using simulated view (camera error)';
                }
            }
        } else {
            createSimulatedCameraView();
            if (!window.isSecureContext) {
                infoBox.textContent = 'AR Mode: Using simulated view (HTTPS required for camera)';
            } else {
                infoBox.textContent = 'AR Mode: Using simulated view (camera not available)';
            }
        }

        initMiniMap();
        updateMiniMap();
        updateDirectionIndicator();

        requestAnimationFrame(updateAR);
    } catch(err) {
        console.error('Error in AR mode:', err);
        createSimulatedCameraView();
        infoBox.textContent = 'AR Mode: Using simulated view (camera error)';
        
        initMiniMap();
        updateMiniMap();
        updateDirectionIndicator();
        requestAnimationFrame(updateAR);
    }
}

// NEW: Create simulated camera view when camera is not available - FIXED TO REMOVE THE MESSAGE
function createSimulatedCameraView() {
    const canvas = document.createElement('canvas');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.zIndex = '2';
    canvas.style.background = 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)';
    
    const ctx = canvas.getContext('2d');
    
    function drawSimulatedView() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(1, '#16213e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        
        for (let x = 0; x < canvas.width; x += 50) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
        }
        
        for (let y = 0; y < canvas.height; y += 50) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(canvas.width / 2 - 20, canvas.height / 2);
        ctx.lineTo(canvas.width / 2 + 20, canvas.height / 2);
        ctx.moveTo(canvas.width / 2, canvas.height / 2 - 20);
        ctx.lineTo(canvas.width / 2, canvas.height / 2 + 20);
        ctx.stroke();
    }
    
    cameraView.appendChild(canvas);
    setInterval(drawSimulatedView, 1000/30);
    drawSimulatedView();
}

// Mode switching - FIXED: Properly handles 3D model viewer
function showMapMode(){
    document.getElementById('map').style.display = 'block';
    cameraView.style.display = 'none';
    measureControls.style.display = 'none';
    osmControls.style.display = 'none';
    osmBuildingsView.style.display = 'none';
    document.getElementById('panel').style.display = 'block';
    mapTypeControls.style.display = 'flex';
    modelViewer.style.display = 'none';
    enhancedCompass.style.display = 'none';
    oldCompass.style.display = 'none';
    stopCamera();
    clearBuildingDots();
    directionIndicator.style.display = 'none';
    directionGuide.style.display = 'none';

    // Stop OSM Buildings rotation
    if (isRotating) {
        isRotating = false;
        osmToggleRotation.classList.remove('active');
        osmToggleRotation.textContent = 'Auto Rotate';
        cancelAnimationFrame(rotationAnimationId);
    }
}

async function showARMode(){
    // Check if camera permission has already been requested
    if (!cameraPermissionRequested) {
        // Show camera permission request
        showCameraPermissionRequest();
        return;
    }
    
    // If camera permission was already requested, continue directly
    continueWithARMode();
}

function showMeasureMode(){
    document.getElementById('map').style.display = 'block';
    cameraView.style.display = 'none';
    measureControls.style.display = 'block';
    osmControls.style.display = 'none';
    osmBuildingsView.style.display = 'none';
    document.getElementById('panel').style.display = 'none';
    mapTypeControls.style.display = 'none';
    modelViewer.style.display = 'none';
    enhancedCompass.style.display = 'none';
    oldCompass.style.display = 'none';
    stopCamera();
    clearBuildingDots();
    directionIndicator.style.display = 'none';
    directionGuide.style.display = 'none';

    // Reset measurement state
    isDrawing = false;
}

function showOSMMode(){
    document.getElementById('map').style.display = 'none';
    cameraView.style.display = 'none';
    measureControls.style.display = 'none';
    osmControls.style.display = 'block';
    osmBuildingsView.style.display = 'block';
    document.getElementById('panel').style.display = 'none';
    mapTypeControls.style.display = 'none';
    modelViewer.style.display = 'none';
    enhancedCompass.style.display = 'none';
    oldCompass.style.display = 'none';
    stopCamera();
    clearBuildingDots();
    directionIndicator.style.display = 'none';
    directionGuide.style.display = 'none';

    // Clear search when entering OSM mode
    osmSearchInput.value = '';
    osmSearchResults.style.display = 'none';

    // Initialize OSM Buildings if not already done
    if (!osmMap) {
        initOSMBuildings();
    }

    // Go to current location if available
    if (userPos) {
        goToOSMCurrentLocation();
    }
}

function stopCamera(){ if(camStream){ camStream.getTracks().forEach(t => t.stop()); camStream = null; camVideo.srcObject = null; } }

// populate select when buildings loaded
function populateBuildingSelect(){
    buildingSelect.innerHTML = '<option value="">— Choose building —</option>';
    buildingLayers.forEach(b => {
        const opt = document.createElement('option'); opt.value = b.id; opt.text = b.name;
        buildingSelect.appendChild(opt);
    });
}

// selection - FIXED: Properly updates when selecting different buildings
buildingSelect.addEventListener('change', () => {
    selectedBuildingId = buildingSelect.value || null;
    buildingLayers.forEach(b => {
        if(String(b.id) === String(selectedBuildingId)){
            if(b.layer.setStyle) b.layer.setStyle({ color:ROUTE_TYPES[currentRouteType].color, fillOpacity:0.45, weight:2 });
            if(b.layer.getBounds) map.fitBounds(b.layer.getBounds(), { maxZoom: 19 });
            const c = computeCentroid(b.coords);
            showRouteTo(c.lat, c.lon);
            currentDestination = b;

            navText.innerHTML = `<strong>${b.name}</strong><br>Navigation started`;

            // FIXED: Update direction indicator immediately when building is selected
            if (cameraView.style.display !== 'none') {
                updateDirectionIndicator();
            }
        } else {
            if(b.layer.setStyle) b.layer.setStyle({ color:b.color, fillOpacity:0.25, weight:1 });
        }
    });

    if (!selectedBuildingId) {
        navText.innerHTML = 'Select a destination to begin navigation';
        distanceProgress.style.width = '0%';
        routeToBuilding = null;
        currentDestination = null;

        if (miniRouteLine) {
            miniMap.removeLayer(miniRouteLine);
            miniRouteLine = null;
        }
        if (miniDestinationMarker) {
            miniMap.removeLayer(miniDestinationMarker);
            miniDestinationMarker = null;
        }

        directionIndicator.style.display = 'none';
        directionGuide.style.display = 'none';
    }
});

// Resize canvas
function resizeCanvas(){
    const dpr = window.devicePixelRatio || 1;
    arCanvas.width = Math.round(window.innerWidth * dpr);
    arCanvas.height = Math.round(window.innerHeight * dpr);
    arCanvas.style.width = window.innerWidth + 'px';
    arCanvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
}

window.addEventListener('resize', function() {
    resizeCanvas();
});

// DOM label
function ensureDomLabel(){
    if(domLabel) return domLabel;
    const el = document.createElement('div'); el.className='label';
    el.innerHTML = `<div class="box"><div id="lblTitle" style="font-weight:700"></div><div class="meta" id="lblMeta"></div></div>`;
    document.body.appendChild(el);
    domLabel = el;
    return domLabel;
}
function removeDomLabel(){ if(domLabel){ domLabel.remove(); domLabel = null; } }

// Create or update building dots in AR view
function updateBuildingDots() {
    clearBuildingDots();

    if (!userPos || buildingLayers.length === 0) return;

    buildingLayers.forEach(b => {
        const centroid = computeCentroid(b.coords);
        const dist = haversine(userPos.lat, userPos.lon, centroid.lat, centroid.lon);
        const br = bearing(userPos.lat, userPos.lon, centroid.lat, centroid.lon);
        const rel = ((br - deviceHeading + 540) % 360) - 180;

        if (Math.abs(rel) <= 60) {
            const x = relBearingToX(rel);
            const y = distToY(dist);

            const dot = document.createElement('div');
            dot.className = 'building-dot';
            dot.style.backgroundColor = b.color;
            dot.style.left = x + 'px';
            dot.style.top = y + 'px';
            dot.title = `${b.name} (${dist.toFixed(2)}m)`;

            cameraView.appendChild(dot);
            buildingDots.push(dot);
        }
    });
}

// Helper functions for screen mapping
function relBearingToX(rel){
    if(rel>180) rel-=360; if(rel<-180) rel+=360;
    const maxAngle = 60; const r = Math.max(-maxAngle, Math.min(maxAngle, rel));
    const frac = (r + maxAngle)/(2*maxAngle); const pad = 40;
    return pad + frac * (window.innerWidth - pad*2);
}
function distToY(dist){
    const dmin=2, dmax=2000; const d = Math.max(dmin,Math.min(dmax,dist));
    const t = (Math.log(d) - Math.log(dmin)) / (Math.log(dmax) - Math.log(dmin));
    return (0.25 + 0.6 * t) * window.innerHeight;
}

// Helper function to clear form fields
function clearFormFields() {
    document.getElementById('email').value = '';
    document.getElementById('password').value = '';
    document.getElementById('fullName').value = '';
    document.getElementById('regEmail').value = '';
    document.getElementById('regPassword').value = '';
    document.getElementById('confirmPassword').value = '';
}

// AR update loop
function updateAR(){
    ctx.clearRect(0,0,arCanvas.width,arCanvas.height);
    if(!userPos){
        infoBox.textContent = 'Waiting for GPS...';
        requestAnimationFrame(updateAR);
        return;
    }

    updateBuildingDots();
    updateMiniMap();
    updateDirectionIndicator();

    if(selectedBuildingId){
        const b = buildingLayers.find(x => String(x.id) === String(selectedBuildingId));
        if(b){
            const centroid = computeCentroid(b.coords);
            const dist = haversine(userPos.lat, userPos.lon, centroid.lat, centroid.lon);
            const br = bearing(userPos.lat, userPos.lon, centroid.lat, centroid.lon);
            const rel = ((br - deviceHeading + 540) % 360) - 180;

            const visible = Math.abs(rel) <= VISIBILITY_ANGLE;

            const pts = [];
            for(const v of b.coords){
                const enu = latLonToENU(userPos.lat, userPos.lon, v[0], v[1]);
                const vDist = Math.sqrt(enu.x*enu.x + enu.z*enu.z);
                const vBr = (toDeg(Math.atan2(enu.x, enu.z)) + 360) % 360;
                const vRel = ((vBr - deviceHeading + 540) % 360) - 180;
                if(Math.abs(vRel) > 120){ pts.length = 0; break; }
                const x = relBearingToX(vRel);
                const y = distToY(vDist);
                pts.push({ x, y });
            }
            if(pts.length >= 3 && visible){
                ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
                for(let i=1;i<pts.length;i++) ctx.lineTo(pts[i].x, pts[i].y);
                ctx.closePath();
                ctx.fillStyle = 'rgba(30,144,255,0.35)'; ctx.fill();
                ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(30,144,255,0.95)'; ctx.stroke();

                const cx = pts.reduce((s,p)=>s+p.x,0)/pts.length;
                const cy = pts.reduce((s,p)=>s+p.y,0)/pts.length - 20;
                const el = ensureDomLabel();
                el.style.left = cx + 'px'; el.style.top = cy + 'px';
                document.getElementById('lblTitle').textContent = b.name;
                document.getElementById('lblMeta').textContent = `${dist.toFixed(2)} m · ${br.toFixed(2)}°`;
                el.style.display = 'block';
            } else {
                removeDomLabel();
            }
        }
    } else {
        removeDomLabel();
    }

    requestAnimationFrame(updateAR);
}

function computeCentroid(coords){
    let lat=0, lon=0, n=0;
    coords.forEach(c=>{ lat+=c[0]; lon+=c[1]; n++; });
    return { lat: lat/n, lon: lon/n };
}

// NEW: Location request button handler
locationRequestBtn.addEventListener('click', function() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                locationPermissionGranted = true;
                
                // Save updated permissions
                const permissions = JSON.parse(localStorage.getItem('arCampusPermissions') || '{}');
                permissions.location = true;
                localStorage.setItem('arCampusPermissions', JSON.stringify(permissions));
                
                startLocationWatch();
                locationRequestBtn.style.display = 'none';
                infoBox.textContent = 'Location permission granted. Tracking your position.';
            },
            function(error) {
                alert('Location permission denied. Some features may not work properly.');
                infoBox.textContent = 'Location permission denied. Enable in browser settings.';
            }
        );
    } else {
        alert('Geolocation is not supported by this browser.');
    }
});

// UI actions
mapBtn.onclick = () => { showMapMode(); };
arBtn.onclick = () => { showARMode(); };
modelBtn.onclick = () => { showModelViewer(); };
measureBtn.onclick = () => { showMeasureMode(); };
osmBtn.onclick = () => { showOSMMode(); };
refreshBldsBtn.onclick = () => {
    if(usingFixed){ loadFixedBuildings(); infoBox.textContent = 'Refreshed fixed campus list.'; }
    else { if(userPos) fetchAndRenderBuildings(userPos.lat, userPos.lon); else alert('Wait for GPS.'); }
};
useFixedBtn.onclick = () => { loadFixedBuildings(); usingFixed = true; };
useOSMBtn.onclick = () => { if(!userPos) alert('Wait for location then press Load OSM.'); else loadOSMBuildings(); usingFixed = false; };

// Map type controls
mapTypeButtons.forEach(button => {
    button.addEventListener('click', () => {
        const type = button.getAttribute('data-type');
        changeMapType(type);
    });
});

// wire fixed/osm buttons
useFixedBtn.onclick = () => { loadFixedBuildings(); usingFixed = true; };
useOSMBtn.onclick = async () => { if(!userPos){ alert('Allow location first'); return; } usingFixed = false; await fetchAndRenderBuildings(userPos.lat, userPos.lon); };

// hook refresh button
refreshBldsBtn.onclick = () => { if(usingFixed) loadFixedBuildings(); else if(userPos) fetchAndRenderBuildings(userPos.lat,userPos.lon); };

// cleanup
window.addEventListener('beforeunload', ()=>{
    if(watchId) navigator.geolocation.clearWatch(watchId);
    stopCamera();
    if (rotationAnimationId) cancelAnimationFrame(rotationAnimationId);
});

function stopCamera(){ if(camStream){ camStream.getTracks().forEach(t=>t.stop()); camStream=null; camVideo.srcObject=null; } }

// Make viewBuildingModel function globally available
window.viewBuildingModel = viewBuildingModel;

// Initialize the app with authentication
initApp();