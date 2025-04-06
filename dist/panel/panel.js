/**
 * User Journey Documenter - Panel Script
 * 
 * Renders sequence diagrams of user journeys, displays detailed XHR request tables,
 * provides filtering and search capabilities, and enables export of journey data.
 */

// DOM Elements
const sessionSelect = document.getElementById('session-select');
const refreshBtn = document.getElementById('refresh-btn');
const exportBtn = document.getElementById('export-btn');
const noSessionMessage = document.getElementById('no-session-message');
const sessionContainer = document.getElementById('session-container');
const sessionNameElement = document.getElementById('session-name');
const sessionDateElement = document.getElementById('session-date');
const sessionDurationElement = document.getElementById('session-duration');
const eventCountElement = document.getElementById('event-count');
const xhrCountElement = document.getElementById('xhr-count');

// Tab Navigation
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const xhrDetailTabButtons = document.querySelectorAll('.xhr-detail-tabs .tab-btn');
const xhrDetailTabContents = document.querySelectorAll('.xhr-details .tab-content');

// Sequence Diagram Tab
const zoomInBtn = document.getElementById('zoom-in-btn');
const zoomOutBtn = document.getElementById('zoom-out-btn');
const resetZoomBtn = document.getElementById('reset-zoom-btn');
const sequenceDiagramContainer = document.getElementById('sequence-diagram');

// XHR Requests Tab
const xhrSearchInput = document.getElementById('xhr-search');
const xhrMethodFilter = document.getElementById('xhr-method-filter');
const xhrStatusFilter = document.getElementById('xhr-status-filter');
const clearFiltersBtn = document.getElementById('clear-filters-btn');
const xhrTable = document.getElementById('xhr-table');
const requestPayloadElement = document.getElementById('request-payload');
const responseDataElement = document.getElementById('response-data');
const requestHeadersElement = document.getElementById('request-headers').querySelector('.code-block');
const responseHeadersElement = document.getElementById('response-headers').querySelector('.code-block');

// User Events Tab
const eventsSearchInput = document.getElementById('events-search');
const eventsTypeFilter = document.getElementById('events-type-filter');
const clearEventFiltersBtn = document.getElementById('clear-event-filters-btn');
const eventsTimeline = document.getElementById('events-timeline');

// Export Modal
const exportModal = document.getElementById('export-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const exportFormatSelect = document.getElementById('export-format');
const includeDiagramCheckbox = document.getElementById('include-diagram');
const includeXhrCheckbox = document.getElementById('include-xhr');
const includeEventsCheckbox = document.getElementById('include-events');
const downloadBtn = document.getElementById('download-btn');

// State
let currentSessionId = null;
let sessionData = null;
let diagramScale = 1;
let filteredXhrRequests = [];
let selectedXhrIndex = -1;

// Initialize panel
document.addEventListener('DOMContentLoaded', initialize);

// Initialize the panel
async function initialize() {
  // Set up event listeners
  setupEventListeners();
  
  // Load sessions
  await loadSessions();
  
  // Check URL parameters for session ID
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('sessionId');
  
  if (sessionId) {
    sessionSelect.value = sessionId;
    loadSession(sessionId);
  }
  
  // Initialize Mermaid.js
  initializeMermaid();
}

// Set up event listeners
function setupEventListeners() {
  // Session selection
  sessionSelect.addEventListener('change', () => {
    const sessionId = sessionSelect.value;
    if (sessionId) {
      loadSession(sessionId);
    } else {
      hideSessionData();
    }
  });
  
  refreshBtn.addEventListener('click', loadSessions);
  
  // Tab navigation
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const tabName = button.getAttribute('data-tab');
      switchTab(tabName);
    });
  });
  
  // XHR detail tab navigation
  xhrDetailTabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const tabName = button.getAttribute('data-tab');
      switchXhrDetailTab(tabName);
    });
  });
  
  // Diagram controls
  zoomInBtn.addEventListener('click', zoomIn);
  zoomOutBtn.addEventListener('click', zoomOut);
  resetZoomBtn.addEventListener('click', resetZoom);
  
  // XHR filters
  xhrSearchInput.addEventListener('input', filterXhrRequests);
  xhrMethodFilter.addEventListener('change', filterXhrRequests);
  xhrStatusFilter.addEventListener('change', filterXhrRequests);
  clearFiltersBtn.addEventListener('click', clearXhrFilters);
  
  // Event filters
  eventsSearchInput.addEventListener('input', filterEvents);
  eventsTypeFilter.addEventListener('change', filterEvents);
  clearEventFiltersBtn.addEventListener('click', clearEventFilters);
  
  // Export
  exportBtn.addEventListener('click', openExportModal);
  closeModalBtn.addEventListener('click', closeExportModal);
  downloadBtn.addEventListener('click', exportSession);
}

// Initialize Mermaid.js
function initializeMermaid() {
  mermaid.initialize({
    startOnLoad: false,
    theme: 'default',
    sequence: {
      diagramMarginX: 50,
      diagramMarginY: 10,
      actorMargin: 50,
      width: 150,
      height: 65,
      boxMargin: 10,
      boxTextMargin: 5,
      noteMargin: 10,
      messageMargin: 35,
      mirrorActors: false,
      bottomMarginAdj: 1,
      useMaxWidth: true
    }
  });
}

// Load sessions from storage
async function loadSessions() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getSessions' }, (response) => {
      const sessions = response.sessions || [];
      
      // Clear existing options
      while (sessionSelect.options.length > 1) {
        sessionSelect.remove(1);
      }
      
      // Add sessions to dropdown
      sessions.forEach(session => {
        const option = document.createElement('option');
        option.value = session.id;
        
        const date = new Date(session.startTime).toLocaleDateString();
        const time = new Date(session.startTime).toLocaleTimeString();
        
        option.textContent = `${session.name} (${date} ${time})`;
        sessionSelect.appendChild(option);
      });
      
      // If we have a current session, keep it selected
      if (currentSessionId) {
        sessionSelect.value = currentSessionId;
      }
      
      resolve();
    });
  });
}

// Load a specific session
async function loadSession(sessionId) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ 
      action: 'getSessionData',
      sessionId: sessionId
    }, (response) => {
      if (response.sessionData) {
        sessionData = response.sessionData;
        currentSessionId = sessionId;
        
        // Show session data
        showSessionData();
        
        // Render the session data
        renderSessionData();
        
        resolve(true);
      } else {
        console.error('Failed to load session:', sessionId);
        resolve(false);
      }
    });
  });
}

// Show session data container
function showSessionData() {
  noSessionMessage.style.display = 'none';
  sessionContainer.style.display = 'block';
}

// Hide session data container
function hideSessionData() {
  noSessionMessage.style.display = 'block';
  sessionContainer.style.display = 'none';
  sessionData = null;
  currentSessionId = null;
}

// Render session data
function renderSessionData() {
  if (!sessionData) return;
  
  // Update session info
  sessionNameElement.textContent = sessionData.name;
  
  const startDate = new Date(sessionData.startTime);
  const endDate = new Date(sessionData.endTime);
  const durationMs = sessionData.endTime - sessionData.startTime;
  const durationSec = Math.round(durationMs / 1000);
  
  sessionDateElement.textContent = `Date: ${startDate.toLocaleString()}`;
  sessionDurationElement.textContent = `Duration: ${durationSec} seconds`;
  eventCountElement.textContent = `Events: ${sessionData.events.length}`;
  xhrCountElement.textContent = `XHR Requests: ${sessionData.xhrRequests.length}`;
  
  // Render sequence diagram
  renderSequenceDiagram();
  
  // Render XHR requests table
  renderXhrTable();
  
  // Render events timeline
  renderEventsTimeline();
}

// Switch between tabs
function switchTab(tabName) {
  // Update tab buttons
  tabButtons.forEach(button => {
    if (button.getAttribute('data-tab') === tabName) {
      button.classList.add('active');
    } else {
      button.classList.remove('active');
    }
  });
  
  // Update tab content
  tabContents.forEach(content => {
    if (content.id === `${tabName}-tab`) {
      content.classList.add('active');
    } else {
      content.classList.remove('active');
    }
  });
}

// Switch between XHR detail tabs
function switchXhrDetailTab(tabName) {
  // Update tab buttons
  xhrDetailTabButtons.forEach(button => {
    if (button.getAttribute('data-tab') === tabName) {
      button.classList.add('active');
    } else {
      button.classList.remove('active');
    }
  });
  
  // Update tab content
  xhrDetailTabContents.forEach(content => {
    if (content.id === `${tabName}-tab`) {
      content.classList.add('active');
    } else {
      content.classList.remove('active');
    }
  });
}

// Render sequence diagram
function renderSequenceDiagram() {
  if (!sessionData) return;
  
  // Generate Mermaid diagram definition
  const diagramDefinition = generateSequenceDiagram();
  
  // Render the diagram
  sequenceDiagramContainer.innerHTML = diagramDefinition;
  mermaid.init(undefined, sequenceDiagramContainer);
  
  // Apply current scale
  applyDiagramScale();
}

// Generate sequence diagram definition
function generateSequenceDiagram() {
  if (!sessionData) return '';
  
  let diagram = 'sequenceDiagram\n';
  diagram += '  participant User\n';
  diagram += '  participant Browser\n';
  
  // Extract unique actors from XHR requests
  const actors = new Set();
  sessionData.xhrRequests.forEach(xhr => {
    if (xhr.actors && xhr.actors.length > 0) {
      xhr.actors.forEach(actor => {
        actors.add(actor.name);
      });
    }
  });
  
  // Add actors to diagram
  actors.forEach(actor => {
    diagram += `  participant ${actor}\n`;
  });
  
  // Add user interactions and XHR requests in chronological order
  const allEvents = [
    ...sessionData.events.map(event => ({
      ...event,
      isUserEvent: true
    })),
    ...sessionData.xhrRequests.map(xhr => ({
      ...xhr,
      isXhrRequest: true
    }))
  ].sort((a, b) => a.timestamp - b.timestamp);
  
  // Generate diagram messages
  allEvents.forEach(event => {
    if (event.isUserEvent) {
      // User event
      switch (event.type) {
        case 'click':
          const elementType = event.element?.type || 'element';
          const elementId = getElementIdentifier(event.element);
          diagram += `  User->>Browser: Click on ${elementType}${elementId ? ` (${elementId})` : ''}\n`;
          break;
          
        case 'change':
          const inputType = event.element?.type || 'input';
          const inputId = getElementIdentifier(event.element);
          const value = event.value ? ` with value "${event.value}"` : '';
          diagram += `  User->>Browser: Change ${inputType}${inputId ? ` (${inputId})` : ''}${value}\n`;
          break;
          
        case 'keydown':
          diagram += `  User->>Browser: Press key "${event.key}"\n`;
          break;
      }
    } else if (event.isXhrRequest) {
      // XHR request
      const xhr = event;
      const method = xhr.method;
      const url = new URL(xhr.url);
      const path = url.pathname;
      const status = xhr.status;
      
      // Determine the actor
      let actor = 'API';
      if (xhr.actors && xhr.actors.length > 0) {
        actor = xhr.actors[0].name;
      }
      
      // Add request and response
      diagram += `  Browser->>+${actor}: ${method} ${path}\n`;
      
      // Add note if there's a payload
      if (xhr.requestPayload && xhr.requestPayload !== 'null') {
        try {
          const payload = JSON.parse(xhr.requestPayload);
          if (Object.keys(payload).length > 0) {
            diagram += `  Note over Browser,${actor}: Payload: ${JSON.stringify(payload).substring(0, 50)}${JSON.stringify(payload).length > 50 ? '...' : ''}\n`;
          }
        } catch (e) {
          // Not JSON or other error, skip note
        }
      }
      
      // Add response
      diagram += `  ${actor}-->>-Browser: Status ${status}\n`;
    }
  });
  
  return diagram;
}

// Get element identifier for diagram
function getElementIdentifier(element) {
  if (!element || !element.attributes) return '';
  
  if (element.attributes['data-test-id']) {
    return element.attributes['data-test-id'];
  } else if (element.attributes.id) {
    return element.attributes.id;
  } else if (element.attributes.name) {
    return element.attributes.name;
  } else if (element.text) {
    return `"${element.text}"`;
  }
  
  return '';
}

// Zoom in the sequence diagram
function zoomIn() {
  diagramScale += 0.1;
  applyDiagramScale();
}

// Zoom out the sequence diagram
function zoomOut() {
  diagramScale = Math.max(0.5, diagramScale - 0.1);
  applyDiagramScale();
}

// Reset zoom level
function resetZoom() {
  diagramScale = 1;
  applyDiagramScale();
}

// Apply diagram scale
function applyDiagramScale() {
  const svgElement = sequenceDiagramContainer.querySelector('svg');
  if (svgElement) {
    svgElement.style.transform = `scale(${diagramScale})`;
    svgElement.style.transformOrigin = 'top left';
  }
}

// Render XHR requests table
function renderXhrTable() {
  if (!sessionData) return;
  
  // Store all XHR requests
  filteredXhrRequests = [...sessionData.xhrRequests];
  
  // Apply filters
  filterXhrRequests();
}

// Filter XHR requests
function filterXhrRequests() {
  if (!sessionData) return;
  
  const searchTerm = xhrSearchInput.value.toLowerCase();
  const methodFilter = xhrMethodFilter.value;
  const statusFilter = xhrStatusFilter.value;
  
  // Apply filters
  filteredXhrRequests = sessionData.xhrRequests.filter(xhr => {
    // Search term filter
    if (searchTerm) {
      const url = xhr.url.toLowerCase();
      const method = xhr.method.toLowerCase();
      const status = xhr.status.toString();
      const requestPayload = xhr.requestPayload ? xhr.requestPayload.toLowerCase() : '';
      const responseData = xhr.responseData ? xhr.responseData.toLowerCase() : '';
      
      if (!url.includes(searchTerm) && 
          !method.includes(searchTerm) && 
          !status.includes(searchTerm) && 
          !requestPayload.includes(searchTerm) && 
          !responseData.includes(searchTerm)) {
        return false;
      }
    }
    
    // Method filter
    if (methodFilter && xhr.method !== methodFilter) {
      return false;
    }
    
    // Status filter
    if (statusFilter) {
      const status = xhr.status;
      
      switch (statusFilter) {
        case '2xx':
          if (status < 200 || status >= 300) return false;
          break;
        case '3xx':
          if (status < 300 || status >= 400) return false;
          break;
        case '4xx':
          if (status < 400 || status >= 500) return false;
          break;
        case '5xx':
          if (status < 500 || status >= 600) return false;
          break;
      }
    }
    
    return true;
  });
  
  // Update table
  updateXhrTable();
}

// Update XHR table with filtered requests
function updateXhrTable() {
  const tbody = xhrTable.querySelector('tbody');
  tbody.innerHTML = '';
  
  filteredXhrRequests.forEach((xhr, index) => {
    const row = document.createElement('tr');
    row.addEventListener('click', () => selectXhrRequest(index));
    
    // Determine row class based on status
    if (xhr.status >= 400) {
      row.classList.add('error');
    } else if (xhr.status >= 300) {
      row.classList.add('redirect');
    } else if (xhr.status >= 200) {
      row.classList.add('success');
    }
    
    // Format URL for display
    const url = new URL(xhr.url);
    const displayUrl = url.pathname + url.search;
    
    // Format actors
    let actorsText = '';
    if (xhr.actors && xhr.actors.length > 0) {
      actorsText = xhr.actors.map(actor => actor.name).join(', ');
    }
    
    // Create cells
    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${xhr.method}</td>
      <td title="${xhr.url}">${displayUrl}</td>
      <td>${xhr.status} ${xhr.statusText}</td>
      <td>${new Date(xhr.timestamp).toLocaleTimeString()}</td>
      <td>${xhr.duration}ms</td>
      <td>${actorsText}</td>
    `;
    
    tbody.appendChild(row);
  });
  
  // Reset selection
  selectedXhrIndex = -1;
  updateXhrDetails();
}

// Clear XHR filters
function clearXhrFilters() {
  xhrSearchInput.value = '';
  xhrMethodFilter.value = '';
  xhrStatusFilter.value = '';
  filterXhrRequests();
}

// Select an XHR request
function selectXhrRequest(index) {
  selectedXhrIndex = index;
  
  // Update selected row
  const rows = xhrTable.querySelectorAll('tbody tr');
  rows.forEach((row, i) => {
    if (i === index) {
      row.classList.add('selected');
    } else {
      row.classList.remove('selected');
    }
  });
  
  // Update details
  updateXhrDetails();
}

// Update XHR request details
function updateXhrDetails() {
  if (selectedXhrIndex === -1 || !filteredXhrRequests[selectedXhrIndex]) {
    requestPayloadElement.textContent = 'Select a request to view details';
    responseDataElement.textContent = 'Select a request to view details';
    requestHeadersElement.textContent = 'Select a request to view details';
    responseHeadersElement.textContent = 'Select a request to view details';
    return;
  }
  
  const xhr = filteredXhrRequests[selectedXhrIndex];
  
  // Format JSON if possible
  let requestPayload = xhr.requestPayload || 'No request payload';
  let responseData = xhr.responseData || 'No response data';
  
  try {
    if (xhr.requestPayload && xhr.requestPayload !== 'null') {
      requestPayload = JSON.stringify(JSON.parse(xhr.requestPayload), null, 2);
    }
  } catch (e) {
    // Not valid JSON, use as is
  }
  
  try {
    if (xhr.responseData && xhr.responseData !== 'null') {
      responseData = JSON.stringify(JSON.parse(xhr.responseData), null, 2);
    }
  } catch (e) {
    // Not valid JSON, use as is
  }
  
  // Update details
  requestPayloadElement.textContent = requestPayload;
  responseDataElement.textContent = responseData;
  
  // Format headers
  let requestHeadersText = 'No request headers available';
  let responseHeadersText = 'No response headers available';
  
  if (xhr.requestHeaders && Object.keys(xhr.requestHeaders).length > 0) {
    requestHeadersText = Object.entries(xhr.requestHeaders)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');
  }
  
  if (xhr.responseHeaders && Object.keys(xhr.responseHeaders).length > 0) {
    responseHeadersText = Object.entries(xhr.responseHeaders)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');
  }
  
  requestHeadersElement.textContent = requestHeadersText;
  responseHeadersElement.textContent = responseHeadersText;
}

// Render events timeline
function renderEventsTimeline() {
  if (!sessionData) return;
  
  // Render all events
  renderFilteredEvents(sessionData.events);
}

// Filter events
function filterEvents() {
  if (!sessionData) return;
  
  const searchTerm = eventsSearchInput.value.toLowerCase();
  const typeFilter = eventsTypeFilter.value;
  
  // Apply filters
  const filteredEvents = sessionData.events.filter(event => {
    // Type filter
    if (typeFilter && event.type !== typeFilter) {
      return false;
    }
    
    // Search term filter
    if (searchTerm) {
      const type = event.type.toLowerCase();
      const elementType = event.element?.type?.toLowerCase() || '';
      const elementId = getElementIdentifier(event.element).toLowerCase();
      const value = event.value ? event.value.toLowerCase() : '';
      const key = event.key ? event.key.toLowerCase() : '';
      
      if (!type.includes(searchTerm) && 
          !elementType.includes(searchTerm) && 
          !elementId.includes(searchTerm) && 
          !value.includes(searchTerm) && 
          !key.includes(searchTerm)) {
        return false;
      }
    }
    
    return true;
  });
  
  // Update timeline
  renderFilteredEvents(filteredEvents);
}

// Clear event filters
function clearEventFilters() {
  eventsSearchInput.value = '';
  eventsTypeFilter.value = '';
  filterEvents();
}

// Render filtered events
function renderFilteredEvents(events) {
  eventsTimeline.innerHTML = '';
  
  if (events.length === 0) {
    eventsTimeline.innerHTML = '<div class="no-events">No events match the current filters</div>';
    return;
  }
  
  events.forEach((event, index) => {
    const eventItem = document.createElement('div');
    eventItem.className = 'event-item';
    
    // Event header
    const eventHeader = document.createElement('div');
    eventHeader.className = 'event-header';
    
    // Event icon
    const eventIcon = document.createElement('div');
    eventIcon.className = 'event-icon';
    
    // Icon content based on event type
    let iconContent = '';
    switch (event.type) {
      case 'click':
        iconContent = '👆';
        break;
      case 'focus':
        iconContent = '⭐';
        break;
      case 'blur':
        iconContent = '⚪';
        break;
      case 'change':
        iconContent = '✏️';
        break;
      case 'keydown':
        iconContent = '⌨️';
        break;
      default:
        iconContent = '🔍';
    }
    
    eventIcon.textContent = iconContent;
    
    // Event title
    const eventTitle = document.createElement('div');
    eventTitle.className = 'event-title';
    
    let titleText = event.type.toUpperCase();
    if (event.element) {
      titleText += ` - ${event.element.type}`;
      
      const elementId = getElementIdentifier(event.element);
      if (elementId) {
        titleText += ` (${elementId})`;
      }
    }
    
    eventTitle.textContent = titleText;
    
    // Event time
    const eventTime = document.createElement('div');
    eventTime.className = 'event-time';
    eventTime.textContent = new Date(event.timestamp).toLocaleTimeString();
    
    // Add elements to header
    eventHeader.appendChild(eventIcon);
    eventHeader.appendChild(eventTitle);
    eventHeader.appendChild(eventTime);
    
    // Event details
    const eventDetails = document.createElement('div');
    eventDetails.className = 'event-details';
    
    // Add event-specific details
    let detailsHTML = '';
    
    if (event.element && event.element.attributes) {
      detailsHTML += '<div class="event-section"><h4>Element Attributes</h4>';
      
      for (const [key, value] of Object.entries(event.element.attributes)) {
        detailsHTML += `
          <div class="event-attribute">
            <div class="event-attribute-name">${key}:</div>
            <div class="event-attribute-value">${value}</div>
          </div>
        `;
      }
      
      detailsHTML += '</div>';
    }
    
    if (event.value) {
      detailsHTML += `
        <div class="event-section">
          <h4>Value</h4>
          <div class="event-value">${event.value}</div>
        </div>
      `;
    }
    
    if (event.key) {
      detailsHTML += `
        <div class="event-section">
          <h4>Key</h4>
          <div class="event-key">${event.key}</div>
        </div>
      `;
    }
    
    if (event.position) {
      detailsHTML += `
        <div class="event-section">
          <h4>Position</h4>
          <div class="event-position">X: ${event.position.x}, Y: ${event.position.y}</div>
        </div>
      `;
    }
    
    detailsHTML += `
      <div class="event-section">
        <h4>URL</h4>
        <div class="event-url">${event.url}</div>
      </div>
    `;
    
    eventDetails.innerHTML = detailsHTML;
    
    // Add elements to event item
    eventItem.appendChild(eventHeader);
    eventItem.appendChild(eventDetails);
    
    eventsTimeline.appendChild(eventItem);
  });
}

// Open export modal
function openExportModal() {
  exportModal.classList.add('active');
}

// Close export modal
function closeExportModal() {
  exportModal.classList.remove('active');
}

// Export session
function exportSession() {
  if (!sessionData) return;
  
  const format = exportFormatSelect.value;
  const includeDiagram = includeDiagramCheckbox.checked;
  const includeXhr = includeXhrCheckbox.checked;
  const includeEvents = includeEventsCheckbox.checked;
  
  // Handle diagram-only formats
  if (format === 'svg' || format === 'png') {
    exportDiagram(format);
    closeExportModal();
    return;
  }
  
  // Format the data based on the selected format
  let formattedData;
  let mimeType;
  let fileExtension;
  
  switch (format) {
    case 'json':
      formattedData = formatSessionAsJson(includeDiagram, includeXhr, includeEvents);
      mimeType = 'application/json';
      fileExtension = 'json';
      break;
      
    case 'markdown':
      formattedData = formatSessionAsMarkdown(includeDiagram, includeXhr, includeEvents);
      mimeType = 'text/markdown';
      fileExtension = 'md';
      break;
      
    case 'html':
      formattedData = formatSessionAsHtml(includeDiagram, includeXhr, includeEvents);
      mimeType = 'text/html';
      fileExtension = 'html';
      break;
  }
  
  // Create a download link
  const blob = new Blob([formattedData], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sessionData.name.replace(/[^a-z0-9]/gi, '_')}.${fileExtension}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  closeExportModal();
}

// Export diagram as SVG or PNG
function exportDiagram(format) {
  const svgElement = sequenceDiagramContainer.querySelector('svg');
  if (!svgElement) {
    console.error('SVG element not found in the sequence diagram container');
    alert('Could not export diagram: SVG element not found');
    return;
  }
  
  try {
    if (format === 'svg') {
      // Export as SVG
      const svgData = new XMLSerializer().serializeToString(svgElement);
      const blob = new Blob([svgData], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sessionData.name.replace(/[^a-z0-9]/gi, '_')}.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else if (format === 'png') {
      // Export as PNG
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const svgData = new XMLSerializer().serializeToString(svgElement);
      
      // Get SVG dimensions
      const svgRect = svgElement.getBoundingClientRect();
      const width = svgRect.width || svgElement.width.baseVal.value;
      const height = svgRect.height || svgElement.height.baseVal.value;
      
      // Set canvas dimensions
      canvas.width = width * diagramScale;
      canvas.height = height * diagramScale;
      
      // Create a new SVG image
      const img = new Image();
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      
      img.onload = function() {
        try {
          // Fill with white background
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          
          // Draw the SVG image
          ctx.drawImage(img, 0, 0, width, height, 0, 0, canvas.width, canvas.height);
          
          // Convert canvas to PNG
          const pngUrl = canvas.toDataURL('image/png');
          
          // Download PNG
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${sessionData.name.replace(/[^a-z0-9]/gi, '_')}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } catch (err) {
          console.error('Error generating PNG:', err);
          alert('Could not export as PNG: ' + err.message);
        }
      };
      
      img.onerror = function(err) {
        console.error('Error loading SVG image:', err);
        alert('Could not load SVG for PNG conversion');
      };
      
      img.src = url;
    }
  } catch (err) {
    console.error('Error exporting diagram:', err);
    alert('Could not export diagram: ' + err.message);
  }
}

// Format session as JSON
function formatSessionAsJson(includeDiagram, includeXhr, includeEvents) {
  if (!sessionData) return '{}';
  
  const exportData = {
    name: sessionData.name,
    startTime: sessionData.startTime,
    endTime: sessionData.endTime,
    duration: sessionData.endTime - sessionData.startTime
  };
  
  if (includeDiagram) {
    exportData.sequenceDiagram = generateSequenceDiagram();
  }
  
  if (includeXhr) {
    exportData.xhrRequests = sessionData.xhrRequests;
  }
  
  if (includeEvents) {
    exportData.events = sessionData.events;
  }
  
  return JSON.stringify(exportData, null, 2);
}

// Format session as Markdown
function formatSessionAsMarkdown(includeDiagram, includeXhr, includeEvents) {
  if (!sessionData) return '';
  
  let markdown = `# User Journey: ${sessionData.name}\n\n`;
  
  markdown += `- **Start Time:** ${new Date(sessionData.startTime).toLocaleString()}\n`;
  markdown += `- **End Time:** ${new Date(sessionData.endTime).toLocaleString()}\n`;
  markdown += `- **Duration:** ${Math.round((sessionData.endTime - sessionData.startTime) / 1000)} seconds\n\n`;
  
  if (includeDiagram) {
    markdown += `## Sequence Diagram\n\n`;
    markdown += '```mermaid\n';
    markdown += generateSequenceDiagram();
    markdown += '```\n\n';
  }
  
  if (includeEvents) {
    markdown += `## User Interactions\n\n`;
    
    sessionData.events.forEach((event, index) => {
      markdown += `### ${index + 1}. ${event.type.toUpperCase()} - ${new Date(event.timestamp).toLocaleTimeString()}\n\n`;
      
      if (event.element) {
        markdown += `- **Element:** ${event.element.type}\n`;
        
        if (event.element.attributes) {
          Object.entries(event.element.attributes).forEach(([key, value]) => {
            markdown += `  - ${key}: ${value}\n`;
          });
        }
        
        if (event.element.text) {
          markdown += `  - Text: "${event.element.text}"\n`;
        }
      }
      
      if (event.value) {
        markdown += `- **Value:** ${event.value}\n`;
      }
      
      if (event.key) {
        markdown += `- **Key:** ${event.key}\n`;
      }
      
      if (event.position) {
        markdown += `- **Position:** (${event.position.x}, ${event.position.y})\n`;
      }
      
      markdown += `- **URL:** ${event.url}\n\n`;
    });
  }
  
  if (includeXhr) {
    markdown += `## XHR Requests\n\n`;
    
    sessionData.xhrRequests.forEach((xhr, index) => {
      markdown += `### ${index + 1}. ${xhr.method} ${xhr.url} - ${xhr.status} ${xhr.statusText}\n\n`;
      
      markdown += `- **Time:** ${new Date(xhr.timestamp).toLocaleTimeString()}\n`;
      markdown += `- **Duration:** ${xhr.duration}ms\n`;
      
      if (xhr.actors && xhr.actors.length > 0) {
        markdown += `- **Actors:**\n`;
        xhr.actors.forEach(actor => {
          markdown += `  - ${actor.name} (${actor.source})\n`;
        });
      }
      
      if (xhr.requestPayload) {
        markdown += `\n**Request Payload:**\n\`\`\`json\n${xhr.requestPayload}\n\`\`\`\n\n`;
      }
      
      if (xhr.responseData) {
        markdown += `**Response Data:**\n\`\`\`json\n${xhr.responseData}\n\`\`\`\n\n`;
      }
    });
  }
  
  return markdown;
}

// Format session as HTML
function formatSessionAsHtml(includeDiagram, includeXhr, includeEvents) {
  if (!sessionData) return '';
  
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>User Journey: ${sessionData.name}</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 20px; color: #333; }
    h1, h2, h3 { margin-top: 20px; }
    .container { max-width: 1200px; margin: 0 auto; }
    .event { background: #f5f5f5; padding: 15px; margin-bottom: 15px; border-radius: 5px; }
    .xhr { background: #e6f7ff; padding: 15px; margin-bottom: 15px; border-radius: 5px; }
    .xhr-success { border-left: 5px solid #52c41a; }
    .xhr-error { border-left: 5px solid #f5222d; }
    pre { background: #f0f0f0; padding: 10px; border-radius: 3px; overflow-x: auto; }
    .meta { color: #888; font-size: 0.9em; }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 8px; border-bottom: 1px solid #ddd; }
    th { background-color: #f2f2f2; }
  </style>`;
  
  if (includeDiagram) {
    html += `
  <script src="https://cdn.jsdelivr.net/npm/mermaid/dist/mermaid.min.js"></script>
  <script>
    document.addEventListener('DOMContentLoaded', function() {
      mermaid.initialize({ startOnLoad: true });
    });
  </script>`;
  }
  
  html += `
</head>
<body>
  <div class="container">
    <h1>User Journey: ${sessionData.name}</h1>
    
    <p>
      <strong>Start Time:</strong> ${new Date(sessionData.startTime).toLocaleString()}<br>
      <strong>End Time:</strong> ${new Date(sessionData.endTime).toLocaleString()}<br>
      <strong>Duration:</strong> ${Math.round((sessionData.endTime - sessionData.startTime) / 1000)} seconds
    </p>`;
    
  if (includeDiagram) {
    html += `
    <h2>Sequence Diagram</h2>
    <div class="mermaid">
${generateSequenceDiagram()}
    </div>`;
  }
  
  if (includeEvents) {
    html += `
    <h2>User Interactions</h2>`;
    
    sessionData.events.forEach((event, index) => {
      html += `
    <div class="event">
      <h3>${index + 1}. ${event.type.toUpperCase()} - ${new Date(event.timestamp).toLocaleTimeString()}</h3>
      
      <div class="event-details">`;
      
      if (event.element) {
        html += `
        <p><strong>Element:</strong> ${event.element.type}</p>`;
        
        if (event.element.attributes && Object.keys(event.element.attributes).length > 0) {
          html += `
        <table>
          <tr>
            <th>Attribute</th>
            <th>Value</th>
          </tr>`;
          
          Object.entries(event.element.attributes).forEach(([key, value]) => {
            html += `
          <tr>
            <td>${key}</td>
            <td>${value}</td>
          </tr>`;
          });
          
          html += `
        </table>`;
        }
        
        if (event.element.text) {
          html += `
        <p><strong>Text:</strong> "${event.element.text}"</p>`;
        }
      }
      
      if (event.value) {
        html += `
        <p><strong>Value:</strong> ${event.value}</p>`;
      }
      
      if (event.key) {
        html += `
        <p><strong>Key:</strong> ${event.key}</p>`;
      }
      
      if (event.position) {
        html += `
        <p><strong>Position:</strong> (${event.position.x}, ${event.position.y})</p>`;
      }
      
      html += `
        <p class="meta"><strong>URL:</strong> ${event.url}</p>
      </div>
    </div>`;
    });
  }
  
  if (includeXhr) {
    html += `
    <h2>XHR Requests</h2>`;
    
    sessionData.xhrRequests.forEach((xhr, index) => {
      const isSuccess = xhr.status >= 200 && xhr.status < 300;
      
      html += `
    <div class="xhr ${isSuccess ? 'xhr-success' : 'xhr-error'}">
      <h3>${index + 1}. ${xhr.method} ${xhr.url}</h3>
      
      <p>
        <strong>Status:</strong> ${xhr.status} ${xhr.statusText}<br>
        <strong>Time:</strong> ${new Date(xhr.timestamp).toLocaleTimeString()}<br>
        <strong>Duration:</strong> ${xhr.duration}ms
      </p>`;
      
      if (xhr.actors && xhr.actors.length > 0) {
        html += `
      <div>
        <strong>Actors:</strong>
        <ul>`;
        
        xhr.actors.forEach(actor => {
          html += `
          <li>${actor.name} (${actor.source})</li>`;
        });
        
        html += `
        </ul>
      </div>`;
      }
      
      if (xhr.requestPayload) {
        html += `
      <div>
        <strong>Request Payload:</strong>
        <pre>${xhr.requestPayload}</pre>
      </div>`;
      }
      
      if (xhr.responseData) {
        html += `
      <div>
        <strong>Response Data:</strong>
        <pre>${xhr.responseData}</pre>
      </div>`;
      }
      
      html += `
    </div>`;
    });
  }
  
  html += `
  </div>
</body>
</html>`;
  
  return html;
}
