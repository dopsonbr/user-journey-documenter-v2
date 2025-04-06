/**
 * User Journey Documenter - Background Service Worker
 * 
 * Manages extension lifecycle, handles communication between components,
 * stores and retrieves session data, and coordinates recording state.
 */

// Extension state
let isRecording = false;
let activeSessionId = null;
let activeTabId = null;

// Initialize extension when installed or updated
chrome.runtime.onInstalled.addListener(() => {
  console.log('User Journey Documenter extension installed');
  
  // Initialize storage with default settings if needed
  chrome.storage.local.get(['settings', 'sessions'], (result) => {
    if (!result.settings) {
      const defaultSettings = {
        captureClicks: true,
        captureInputs: true,
        captureXHR: true,
        elementIdentificationPriority: ['data-test-id', 'id', 'name', 'css-selector'],
        maskPasswords: true,
        maskCreditCardData: true,
        saveSessionHistory: true,
        autoExport: false
      };
      
      chrome.storage.local.set({ settings: defaultSettings });
    }
    
    if (!result.sessions) {
      chrome.storage.local.set({ sessions: {} });
    }
  });
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'startRecording':
      startRecording(message.sessionName, sender.tab?.id);
      sendResponse({ success: true, isRecording: true });
      break;
      
    case 'stopRecording':
      stopRecording();
      sendResponse({ success: true, isRecording: false });
      break;
      
    case 'getRecordingStatus':
      sendResponse({ isRecording, activeSessionId });
      break;
      
    case 'storeEvent':
      storeEvent(message.sessionId, message.eventData);
      sendResponse({ success: true });
      break;
      
    case 'getSessions':
      getSessions(sendResponse);
      return true; // Keep the message channel open for async response
      
    case 'getSessionData':
      getSessionData(message.sessionId, sendResponse);
      return true; // Keep the message channel open for async response
      
    case 'deleteSession':
      deleteSession(message.sessionId, sendResponse);
      return true; // Keep the message channel open for async response
      
    case 'saveSettings':
      saveSettings(message.settings, sendResponse);
      return true; // Keep the message channel open for async response
      
    case 'getSettings':
      getSettings(sendResponse);
      return true; // Keep the message channel open for async response
  }
});

// Start recording a new session
function startRecording(sessionName, tabId) {
  isRecording = true;
  activeTabId = tabId;
  
  // Generate a unique session ID
  activeSessionId = 'session_' + Date.now();
  
  // Initialize the session in storage
  const sessionData = {
    id: activeSessionId,
    name: sessionName || 'Unnamed Session',
    startTime: Date.now(),
    endTime: null,
    events: [],
    xhrRequests: []
  };
  
  chrome.storage.local.get(['sessions'], (result) => {
    const sessions = result.sessions || {};
    sessions[activeSessionId] = sessionData;
    chrome.storage.local.set({ sessions });
  });
  
  // Notify the content script to start recording
  if (activeTabId) {
    chrome.tabs.sendMessage(activeTabId, { 
      action: 'startRecording',
      sessionId: activeSessionId
    });
  }
  
  // Update the extension icon to indicate recording is active
  chrome.action.setBadgeText({ text: 'REC' });
  chrome.action.setBadgeBackgroundColor({ color: '#dc3545' });
}

// Stop the current recording session
function stopRecording() {
  if (!isRecording) return;
  
  isRecording = false;
  
  // Update the session end time
  chrome.storage.local.get(['sessions'], (result) => {
    const sessions = result.sessions || {};
    if (sessions[activeSessionId]) {
      sessions[activeSessionId].endTime = Date.now();
      chrome.storage.local.set({ sessions });
    }
  });
  
  // Notify the content script to stop recording
  if (activeTabId) {
    chrome.tabs.sendMessage(activeTabId, { action: 'stopRecording' });
  }
  
  // Reset the extension icon
  chrome.action.setBadgeText({ text: '' });
  
  // Check if auto-export is enabled
  chrome.storage.local.get(['settings'], (result) => {
    const settings = result.settings || {};
    if (settings.autoExport) {
      exportSession(activeSessionId, 'json');
    }
  });
  
  activeSessionId = null;
  activeTabId = null;
}

// Store an event in the current session
function storeEvent(sessionId, eventData) {
  if (!sessionId) return;
  
  chrome.storage.local.get(['sessions'], (result) => {
    const sessions = result.sessions || {};
    if (sessions[sessionId]) {
      if (eventData.type === 'xhr') {
        sessions[sessionId].xhrRequests.push(eventData);
      } else {
        sessions[sessionId].events.push(eventData);
      }
      chrome.storage.local.set({ sessions });
    }
  });
}

// Get all recorded sessions
function getSessions(sendResponse) {
  chrome.storage.local.get(['sessions'], (result) => {
    const sessions = result.sessions || {};
    const sessionList = Object.values(sessions).map(session => ({
      id: session.id,
      name: session.name,
      startTime: session.startTime,
      endTime: session.endTime,
      eventCount: (session.events || []).length,
      xhrCount: (session.xhrRequests || []).length
    }));
    
    sendResponse({ sessions: sessionList });
  });
}

// Get data for a specific session
function getSessionData(sessionId, sendResponse) {
  chrome.storage.local.get(['sessions'], (result) => {
    const sessions = result.sessions || {};
    const sessionData = sessions[sessionId] || null;
    sendResponse({ sessionData });
  });
}

// Delete a session
function deleteSession(sessionId, sendResponse) {
  chrome.storage.local.get(['sessions'], (result) => {
    const sessions = result.sessions || {};
    if (sessions[sessionId]) {
      delete sessions[sessionId];
      chrome.storage.local.set({ sessions }, () => {
        sendResponse({ success: true });
      });
    } else {
      sendResponse({ success: false, error: 'Session not found' });
    }
  });
}

// Save user settings
function saveSettings(settings, sendResponse) {
  chrome.storage.local.set({ settings }, () => {
    sendResponse({ success: true });
  });
}

// Get user settings
function getSettings(sendResponse) {
  chrome.storage.local.get(['settings'], (result) => {
    const settings = result.settings || {};
    sendResponse({ settings });
  });
}

// Export session data (placeholder for actual implementation)
function exportSession(sessionId, format) {
  // This would be implemented to export the session data in the specified format
  console.log(`Exporting session ${sessionId} in ${format} format`);
  
  // In a real implementation, this would create a file and trigger a download
  // or open a new tab with the exported data
}
