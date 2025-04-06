/**
 * User Journey Documenter - Popup Interface
 * 
 * Provides recording controls, configuration options, XHR filter management,
 * actor extraction configuration, and session management.
 */

// DOM Elements
const statusIndicator = document.getElementById('status-indicator');
const statusText = document.getElementById('status-text');
const toggleRecordingBtn = document.getElementById('toggle-recording');
const sessionNameInput = document.getElementById('session-name');

// Tab Navigation
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Config Tab Elements
const captureClicksCheckbox = document.getElementById('capture-clicks');
const captureInputsCheckbox = document.getElementById('capture-inputs');
const captureXhrCheckbox = document.getElementById('capture-xhr');
const elementPrioritySelect = document.getElementById('element-priority');
const maskPasswordsCheckbox = document.getElementById('mask-passwords');
const maskCreditCardCheckbox = document.getElementById('mask-credit-card');
const autoExportCheckbox = document.getElementById('auto-export');
const saveHistoryCheckbox = document.getElementById('save-history');

// Filters Tab Elements
const enableFiltersCheckbox = document.getElementById('enable-filters');
const filterList = document.getElementById('filter-list');
const addFilterBtn = document.getElementById('add-filter-btn');
const filterPatternInput = document.getElementById('filter-pattern');
const filterTypeSelect = document.getElementById('filter-type');
const testFilterBtn = document.getElementById('test-filter-btn');

// Actors Tab Elements
const enableActorsCheckbox = document.getElementById('enable-actors');
const urlPatternInput = document.getElementById('url-pattern');
const payloadPatternInput = document.getElementById('payload-pattern');
const domainPatternInput = document.getElementById('domain-pattern');
const responsePatternInput = document.getElementById('response-pattern');
const previewActorsBtn = document.getElementById('preview-actors-btn');

// Export Tab Elements
const sessionSelect = document.getElementById('session-select');
const viewSessionBtn = document.getElementById('view-session-btn');
const deleteSessionBtn = document.getElementById('delete-session-btn');
const exportFormatSelect = document.getElementById('export-format');
const exportBtn = document.getElementById('export-btn');

// State
let isRecording = false;
let settings = {};
let xhrFilters = [];
let actorExtractionPatterns = {};
let sessions = [];

// Initialize popup
document.addEventListener('DOMContentLoaded', initialize);

// Initialize the popup
async function initialize() {
  // Load settings and state
  await loadSettings();
  await loadXhrFilters();
  await loadActorExtractionPatterns();
  await loadSessions();
  
  // Check recording status
  await checkRecordingStatus();
  
  // Set up event listeners
  setupEventListeners();
  
  // Update UI based on loaded data
  updateUI();
}

// Load settings from storage
async function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['settings'], (result) => {
      settings = result.settings || {
        captureClicks: true,
        captureInputs: true,
        captureXHR: true,
        elementIdentificationPriority: ['data-test-id', 'id', 'name', 'css-selector'],
        maskPasswords: true,
        maskCreditCardData: true,
        saveSessionHistory: true,
        autoExport: false
      };
      resolve();
    });
  });
}

// Load XHR filters from storage
async function loadXhrFilters() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['xhrFilters'], (result) => {
      xhrFilters = result.xhrFilters || [];
      resolve();
    });
  });
}

// Load actor extraction patterns from storage
async function loadActorExtractionPatterns() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['actorExtractionPatterns'], (result) => {
      actorExtractionPatterns = result.actorExtractionPatterns || {
        urlPath: null,
        requestPayload: null,
        domainName: null,
        responseData: null
      };
      resolve();
    });
  });
}

// Load sessions from storage
async function loadSessions() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getSessions' }, (response) => {
      sessions = response.sessions || [];
      resolve();
    });
  });
}

// Check recording status
async function checkRecordingStatus() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getRecordingStatus' }, (response) => {
      isRecording = response.isRecording || false;
      resolve();
    });
  });
}

// Set up event listeners
function setupEventListeners() {
  // Tab navigation
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const tabName = button.getAttribute('data-tab');
      switchTab(tabName);
    });
  });
  
  // Toggle recording button
  toggleRecordingBtn.addEventListener('click', toggleRecording);
  
  // Config tab
  captureClicksCheckbox.addEventListener('change', saveSettings);
  captureInputsCheckbox.addEventListener('change', saveSettings);
  captureXhrCheckbox.addEventListener('change', saveSettings);
  elementPrioritySelect.addEventListener('change', saveSettings);
  maskPasswordsCheckbox.addEventListener('change', saveSettings);
  maskCreditCardCheckbox.addEventListener('change', saveSettings);
  autoExportCheckbox.addEventListener('change', saveSettings);
  saveHistoryCheckbox.addEventListener('change', saveSettings);
  
  // Filters tab
  enableFiltersCheckbox.addEventListener('change', saveXhrFilters);
  addFilterBtn.addEventListener('click', addFilter);
  testFilterBtn.addEventListener('click', testFilter);
  
  // Actors tab
  enableActorsCheckbox.addEventListener('change', saveActorExtractionPatterns);
  urlPatternInput.addEventListener('change', saveActorExtractionPatterns);
  payloadPatternInput.addEventListener('change', saveActorExtractionPatterns);
  domainPatternInput.addEventListener('change', saveActorExtractionPatterns);
  responsePatternInput.addEventListener('change', saveActorExtractionPatterns);
  previewActorsBtn.addEventListener('click', previewActors);
  
  // Export tab
  viewSessionBtn.addEventListener('click', viewSession);
  deleteSessionBtn.addEventListener('click', deleteSession);
  exportBtn.addEventListener('click', exportSession);
}

// Update UI based on loaded data
function updateUI() {
  // Update recording status
  updateRecordingStatus();
  
  // Update config tab
  captureClicksCheckbox.checked = settings.captureClicks !== false;
  captureInputsCheckbox.checked = settings.captureInputs !== false;
  captureXhrCheckbox.checked = settings.captureXHR !== false;
  
  const priorityStr = settings.elementIdentificationPriority?.join(',');
  if (priorityStr) {
    for (const option of elementPrioritySelect.options) {
      if (option.value === priorityStr) {
        option.selected = true;
        break;
      }
    }
  }
  
  maskPasswordsCheckbox.checked = settings.maskPasswords !== false;
  maskCreditCardCheckbox.checked = settings.maskCreditCardData !== false;
  autoExportCheckbox.checked = settings.autoExport === true;
  saveHistoryCheckbox.checked = settings.saveSessionHistory !== false;
  
  // Update filters tab
  enableFiltersCheckbox.checked = xhrFilters.some(filter => filter.enabled);
  updateFilterList();
  
  // Update actors tab
  enableActorsCheckbox.checked = actorExtractionPatterns.urlPath || 
                                actorExtractionPatterns.requestPayload || 
                                actorExtractionPatterns.domainName || 
                                actorExtractionPatterns.responseData;
  
  urlPatternInput.value = actorExtractionPatterns.urlPath || '';
  payloadPatternInput.value = actorExtractionPatterns.requestPayload || '';
  domainPatternInput.value = actorExtractionPatterns.domainName || '';
  responsePatternInput.value = actorExtractionPatterns.responseData || '';
  
  // Update export tab
  updateSessionList();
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

// Toggle recording state
async function toggleRecording() {
  if (isRecording) {
    // Stop recording
    chrome.runtime.sendMessage({ action: 'stopRecording' }, (response) => {
      if (response.success) {
        isRecording = false;
        updateRecordingStatus();
        loadSessions().then(updateSessionList);
      }
    });
  } else {
    // Start recording
    const sessionName = sessionNameInput.value || `Session ${new Date().toLocaleString()}`;
    
    chrome.runtime.sendMessage({ 
      action: 'startRecording',
      sessionName: sessionName
    }, (response) => {
      if (response.success) {
        isRecording = true;
        updateRecordingStatus();
      }
    });
  }
}

// Update recording status UI
function updateRecordingStatus() {
  if (isRecording) {
    statusIndicator.classList.remove('inactive');
    statusIndicator.classList.add('active');
    statusText.textContent = 'Recording Active';
    toggleRecordingBtn.textContent = 'Stop';
    toggleRecordingBtn.classList.add('recording');
  } else {
    statusIndicator.classList.remove('active');
    statusIndicator.classList.add('inactive');
    statusText.textContent = 'Recording Inactive';
    toggleRecordingBtn.textContent = 'Start';
    toggleRecordingBtn.classList.remove('recording');
  }
}

// Save settings to storage
function saveSettings() {
  settings = {
    captureClicks: captureClicksCheckbox.checked,
    captureInputs: captureInputsCheckbox.checked,
    captureXHR: captureXhrCheckbox.checked,
    elementIdentificationPriority: elementPrioritySelect.value.split(','),
    maskPasswords: maskPasswordsCheckbox.checked,
    maskCreditCardData: maskCreditCardCheckbox.checked,
    autoExport: autoExportCheckbox.checked,
    saveSessionHistory: saveHistoryCheckbox.checked
  };
  
  chrome.runtime.sendMessage({ 
    action: 'saveSettings',
    settings: settings
  });
  
  // Update content script settings
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, { 
        action: 'updateSettings',
        settings: settings
      });
    }
  });
}

// Update the filter list UI
function updateFilterList() {
  filterList.innerHTML = '';
  
  xhrFilters.forEach((filter, index) => {
    const filterItem = document.createElement('div');
    filterItem.className = 'filter-item';
    
    const filterCheckbox = document.createElement('input');
    filterCheckbox.type = 'checkbox';
    filterCheckbox.checked = filter.enabled;
    filterCheckbox.addEventListener('change', () => {
      xhrFilters[index].enabled = filterCheckbox.checked;
      saveXhrFilters();
    });
    
    const filterLabel = document.createElement('span');
    filterLabel.className = 'filter-label';
    filterLabel.textContent = `${filter.type}: ${filter.pattern}`;
    
    const deleteButton = document.createElement('button');
    deleteButton.className = 'delete-btn';
    deleteButton.textContent = '×';
    deleteButton.addEventListener('click', () => {
      xhrFilters.splice(index, 1);
      saveXhrFilters();
      updateFilterList();
    });
    
    filterItem.appendChild(filterCheckbox);
    filterItem.appendChild(filterLabel);
    filterItem.appendChild(deleteButton);
    
    filterList.appendChild(filterItem);
  });
}

// Add a new XHR filter
function addFilter() {
  const pattern = filterPatternInput.value.trim();
  const type = filterTypeSelect.value;
  
  if (!pattern) {
    alert('Please enter a filter pattern');
    return;
  }
  
  // Validate regex if it's a regex type
  if (type.includes('regex')) {
    try {
      new RegExp(pattern);
    } catch (error) {
      alert(`Invalid regex pattern: ${error.message}`);
      return;
    }
  }
  
  xhrFilters.push({
    pattern,
    type,
    enabled: true
  });
  
  saveXhrFilters();
  updateFilterList();
  
  // Clear input
  filterPatternInput.value = '';
}

// Test a filter pattern
function testFilter() {
  const pattern = filterPatternInput.value.trim();
  const type = filterTypeSelect.value;
  
  if (!pattern) {
    alert('Please enter a filter pattern');
    return;
  }
  
  // Validate regex if it's a regex type
  if (type.includes('regex')) {
    try {
      new RegExp(pattern);
    } catch (error) {
      alert(`Invalid regex pattern: ${error.message}`);
      return;
    }
  }
  
  // Open the regex tester in a new tab
  chrome.tabs.create({
    url: chrome.runtime.getURL('lib/regex-tester/index.html') + 
         `?pattern=${encodeURIComponent(pattern)}&type=${encodeURIComponent(type)}`
  });
}

// Save XHR filters to storage
function saveXhrFilters() {
  chrome.storage.local.set({ xhrFilters });
  
  // Update content script filters
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, { 
        action: 'updateFilters',
        filters: xhrFilters
      });
    }
  });
}

// Save actor extraction patterns to storage
function saveActorExtractionPatterns() {
  actorExtractionPatterns = {
    urlPath: urlPatternInput.value.trim() || null,
    requestPayload: payloadPatternInput.value.trim() || null,
    domainName: domainPatternInput.value.trim() || null,
    responseData: responsePatternInput.value.trim() || null
  };
  
  chrome.storage.local.set({ actorExtractionPatterns });
  
  // Update content script actor patterns
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, { 
        action: 'updateActorPatterns',
        patterns: actorExtractionPatterns
      });
    }
  });
}

// Preview actors extracted using the current patterns
function previewActors() {
  // Validate regex patterns
  const patterns = [
    { name: 'URL Path', value: urlPatternInput.value.trim() },
    { name: 'Request Payload', value: payloadPatternInput.value.trim() },
    { name: 'Domain Name', value: domainPatternInput.value.trim() },
    { name: 'Response Data', value: responsePatternInput.value.trim() }
  ];
  
  for (const pattern of patterns) {
    if (pattern.value) {
      try {
        new RegExp(pattern.value);
      } catch (error) {
        alert(`Invalid regex pattern for ${pattern.name}: ${error.message}`);
        return;
      }
    }
  }
  
  // Open the actor parser in a new tab
  chrome.tabs.create({
    url: chrome.runtime.getURL('lib/actor-parser/index.html') + 
         `?urlPattern=${encodeURIComponent(urlPatternInput.value.trim())}` +
         `&payloadPattern=${encodeURIComponent(payloadPatternInput.value.trim())}` +
         `&domainPattern=${encodeURIComponent(domainPatternInput.value.trim())}` +
         `&responsePattern=${encodeURIComponent(responsePatternInput.value.trim())}`
  });
}

// Update the session list UI
function updateSessionList() {
  sessionSelect.innerHTML = '';
  
  sessions.forEach(session => {
    const option = document.createElement('option');
    option.value = session.id;
    
    const date = new Date(session.startTime).toLocaleDateString();
    const time = new Date(session.startTime).toLocaleTimeString();
    
    option.textContent = `${session.name} (${date} ${time})`;
    sessionSelect.appendChild(option);
  });
  
  // Enable/disable buttons based on selection
  updateExportButtons();
}

// Update export buttons based on session selection
function updateExportButtons() {
  const isSessionSelected = sessionSelect.value !== '';
  viewSessionBtn.disabled = !isSessionSelected;
  deleteSessionBtn.disabled = !isSessionSelected;
  exportBtn.disabled = !isSessionSelected;
}

// View a session
function viewSession() {
  const sessionId = sessionSelect.value;
  if (!sessionId) return;
  
  // Open the visualization panel in a new tab
  chrome.tabs.create({
    url: chrome.runtime.getURL('panel/panel.html') + `?sessionId=${sessionId}`
  });
}

// Delete a session
function deleteSession() {
  const sessionId = sessionSelect.value;
  if (!sessionId) return;
  
  if (confirm('Are you sure you want to delete this session?')) {
    chrome.runtime.sendMessage({ 
      action: 'deleteSession',
      sessionId: sessionId
    }, (response) => {
      if (response.success) {
        loadSessions().then(updateSessionList);
      } else {
        alert('Error deleting session: ' + (response.error || 'Unknown error'));
      }
    });
  }
}

// Export a session
function exportSession() {
  const sessionId = sessionSelect.value;
  if (!sessionId) return;
  
  const format = exportFormatSelect.value;
  
  chrome.runtime.sendMessage({ 
    action: 'getSessionData',
    sessionId: sessionId
  }, (response) => {
    if (response.sessionData) {
      const sessionData = response.sessionData;
      
      // Format the data based on the selected format
      let formattedData;
      let mimeType;
      let fileExtension;
      
      switch (format) {
        case 'json':
          formattedData = JSON.stringify(sessionData, null, 2);
          mimeType = 'application/json';
          fileExtension = 'json';
          break;
          
        case 'markdown':
          formattedData = formatSessionAsMarkdown(sessionData);
          mimeType = 'text/markdown';
          fileExtension = 'md';
          break;
          
        case 'html':
          formattedData = formatSessionAsHtml(sessionData);
          mimeType = 'text/html';
          fileExtension = 'html';
          break;
      }
      
      // Create a download link
      const blob = new Blob([formattedData], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sessionData.name.replace(/[^a-z0-9]/gi, '_')}_${fileExtension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      alert('Error exporting session: Session data not found');
    }
  });
}

// Format session data as Markdown
function formatSessionAsMarkdown(sessionData) {
  let markdown = `# User Journey: ${sessionData.name}\n\n`;
  
  markdown += `- **Start Time:** ${new Date(sessionData.startTime).toLocaleString()}\n`;
  markdown += `- **End Time:** ${new Date(sessionData.endTime).toLocaleString()}\n`;
  markdown += `- **Duration:** ${Math.round((sessionData.endTime - sessionData.startTime) / 1000)} seconds\n\n`;
  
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
  
  return markdown;
}

// Format session data as HTML
function formatSessionAsHtml(sessionData) {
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
  </style>
</head>
<body>
  <div class="container">
    <h1>User Journey: ${sessionData.name}</h1>
    
    <p>
      <strong>Start Time:</strong> ${new Date(sessionData.startTime).toLocaleString()}<br>
      <strong>End Time:</strong> ${new Date(sessionData.endTime).toLocaleString()}<br>
      <strong>Duration:</strong> ${Math.round((sessionData.endTime - sessionData.startTime) / 1000)} seconds
    </p>
    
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
  
  html += `
  </div>
</body>
</html>`;
  
  return html;
}
