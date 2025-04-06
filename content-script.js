/**
 * User Journey Documenter - Content Script
 * 
 * Injects event listeners for user interactions (clicks, inputs, keystrokes),
 * intercepts XHR requests and responses, identifies elements using prioritized attributes,
 * applies privacy filters to sensitive data, and sends captured events to the background service worker.
 */

// Session state
let isRecording = false;
let sessionId = null;
let settings = null;
let xhrFilters = [];
let actorExtractionPatterns = {
  urlPath: null,
  requestPayload: null,
  domainName: null
};

// Initialize content script
initialize();

// Set up message listener for communication with background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'startRecording':
      startRecording(message.sessionId);
      sendResponse({ success: true });
      break;
      
    case 'stopRecording':
      stopRecording();
      sendResponse({ success: true });
      break;
      
    case 'updateSettings':
      settings = message.settings;
      sendResponse({ success: true });
      break;
      
    case 'updateFilters':
      xhrFilters = message.filters;
      sendResponse({ success: true });
      break;
      
    case 'updateActorPatterns':
      actorExtractionPatterns = message.patterns;
      sendResponse({ success: true });
      break;
  }
});

// Initialize the content script
async function initialize() {
  // Get settings from storage
  try {
    const result = await chrome.storage.local.get(['settings', 'xhrFilters', 'actorExtractionPatterns']);
    settings = result.settings || {};
    xhrFilters = result.xhrFilters || [];
    actorExtractionPatterns = result.actorExtractionPatterns || {
      urlPath: null,
      requestPayload: null,
      domainName: null
    };
    
    // Check if we should be recording (in case of page refresh during recording)
    const status = await getRecordingStatus();
    if (status.isRecording) {
      startRecording(status.activeSessionId);
    }
  } catch (error) {
    console.error('Error initializing content script:', error);
  }
  
  // Set up XHR interception regardless of recording state
  interceptXHR();
}

// Get recording status from background script
async function getRecordingStatus() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getRecordingStatus' }, (response) => {
      resolve(response || { isRecording: false, activeSessionId: null });
    });
  });
}

// Start recording user interactions
function startRecording(newSessionId) {
  isRecording = true;
  sessionId = newSessionId;
  
  // Set up event listeners
  setupEventListeners();
  
  console.log('Recording started:', sessionId);
}

// Stop recording user interactions
function stopRecording() {
  isRecording = false;
  sessionId = null;
  
  // Remove event listeners
  removeEventListeners();
  
  console.log('Recording stopped');
}

// Set up event listeners for user interactions
function setupEventListeners() {
  if (settings?.captureClicks !== false) {
    document.addEventListener('click', handleClick, true);
  }
  
  if (settings?.captureInputs !== false) {
    document.addEventListener('focus', handleFocus, true);
    document.addEventListener('blur', handleBlur, true);
    document.addEventListener('change', handleChange, true);
    document.addEventListener('keydown', handleKeydown, true);
  }
}

// Remove event listeners
function removeEventListeners() {
  document.removeEventListener('click', handleClick, true);
  document.removeEventListener('focus', handleFocus, true);
  document.removeEventListener('blur', handleBlur, true);
  document.removeEventListener('change', handleChange, true);
  document.removeEventListener('keydown', handleKeydown, true);
}

// Handle click events
function handleClick(event) {
  if (!isRecording) return;
  
  const element = event.target;
  const elementInfo = identifyElement(element);
  
  const eventData = {
    type: 'click',
    timestamp: Date.now(),
    element: elementInfo,
    position: {
      x: event.clientX,
      y: event.clientY
    },
    url: window.location.href
  };
  
  sendEventToBackground(eventData);
}

// Handle focus events
function handleFocus(event) {
  if (!isRecording) return;
  
  const element = event.target;
  const elementInfo = identifyElement(element);
  
  const eventData = {
    type: 'focus',
    timestamp: Date.now(),
    element: elementInfo,
    url: window.location.href
  };
  
  sendEventToBackground(eventData);
}

// Handle blur events
function handleBlur(event) {
  if (!isRecording) return;
  
  const element = event.target;
  const elementInfo = identifyElement(element);
  
  const eventData = {
    type: 'blur',
    timestamp: Date.now(),
    element: elementInfo,
    url: window.location.href
  };
  
  sendEventToBackground(eventData);
}

// Handle change events
function handleChange(event) {
  if (!isRecording) return;
  
  const element = event.target;
  const elementInfo = identifyElement(element);
  
  // Apply privacy filters to the value
  let value = element.value;
  if (shouldMaskValue(element)) {
    value = '********';
  }
  
  const eventData = {
    type: 'change',
    timestamp: Date.now(),
    element: elementInfo,
    value: value,
    url: window.location.href
  };
  
  sendEventToBackground(eventData);
}

// Handle keydown events
function handleKeydown(event) {
  if (!isRecording) return;
  
  const element = event.target;
  
  // Skip if not an input element
  if (!element.tagName || !['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName.toUpperCase())) {
    return;
  }
  
  const elementInfo = identifyElement(element);
  
  // Apply privacy filters to the key
  let key = event.key;
  if (shouldMaskValue(element)) {
    key = '*';
  }
  
  const eventData = {
    type: 'keydown',
    timestamp: Date.now(),
    element: elementInfo,
    key: key,
    url: window.location.href
  };
  
  sendEventToBackground(eventData);
}

// Identify an element using prioritized attributes
function identifyElement(element) {
  if (!element || !element.tagName) {
    return { type: 'unknown' };
  }
  
  const tagName = element.tagName.toLowerCase();
  const elementInfo = {
    type: tagName,
    attributes: {}
  };
  
  // Use the priority order from settings, or default
  const priorityOrder = settings?.elementIdentificationPriority || 
    ['data-test-id', 'id', 'name', 'css-selector'];
  
  // Try to identify the element using the priority order
  let identified = false;
  
  for (const priority of priorityOrder) {
    switch (priority) {
      case 'data-test-id':
        const testId = element.getAttribute('data-test-id') || 
                      element.getAttribute('data-testid') || 
                      element.getAttribute('data-qa') || 
                      element.getAttribute('data-automation-id');
        if (testId) {
          elementInfo.attributes['data-test-id'] = testId;
          identified = true;
        }
        break;
        
      case 'id':
        if (element.id) {
          elementInfo.attributes.id = element.id;
          identified = true;
        }
        break;
        
      case 'name':
        if (element.name) {
          elementInfo.attributes.name = element.name;
          identified = true;
        }
        break;
        
      case 'css-selector':
        // Only compute CSS path as a last resort
        if (!identified) {
          elementInfo.attributes.cssPath = getCssPath(element);
          identified = true;
        }
        break;
    }
    
    if (identified && priority !== 'css-selector') {
      break;
    }
  }
  
  // Add additional useful attributes
  if (element.className && typeof element.className === 'string' && element.className.trim()) {
    elementInfo.attributes.class = element.className;
  }
  
  if (element.type) {
    elementInfo.attributes.type = element.type;
  }
  
  if (element.value && !shouldMaskValue(element)) {
    elementInfo.attributes.value = element.value;
  }
  
  if (element.checked !== undefined) {
    elementInfo.attributes.checked = element.checked;
  }
  
  if (element.textContent && element.textContent.trim() && element.textContent.length < 50) {
    elementInfo.text = element.textContent.trim();
  }
  
  return elementInfo;
}

// Get CSS path for an element
function getCssPath(element) {
  if (!element || !element.tagName) return '';
  
  const path = [];
  let currentElement = element;
  
  while (currentElement && currentElement.nodeType === Node.ELEMENT_NODE) {
    let selector = currentElement.tagName.toLowerCase();
    
    if (currentElement.id) {
      selector += `#${currentElement.id}`;
      path.unshift(selector);
      break;
    } else {
      let sibling = currentElement;
      let siblingIndex = 1;
      
      while (sibling = sibling.previousElementSibling) {
        if (sibling.tagName === currentElement.tagName) {
          siblingIndex++;
        }
      }
      
      if (siblingIndex > 1) {
        selector += `:nth-of-type(${siblingIndex})`;
      }
      
      path.unshift(selector);
      currentElement = currentElement.parentNode;
    }
  }
  
  return path.join(' > ');
}

// Check if a value should be masked for privacy
function shouldMaskValue(element) {
  if (!element || !element.tagName) return false;
  
  // Check for password inputs
  if (settings?.maskPasswords !== false && 
      (element.type === 'password' || 
       element.name?.toLowerCase().includes('password') || 
       element.id?.toLowerCase().includes('password'))) {
    return true;
  }
  
  // Check for credit card inputs
  if (settings?.maskCreditCardData !== false && 
      (element.name?.toLowerCase().includes('card') || 
       element.id?.toLowerCase().includes('card') || 
       element.name?.toLowerCase().includes('credit') || 
       element.id?.toLowerCase().includes('credit') || 
       element.name?.toLowerCase().includes('cc') || 
       element.id?.toLowerCase().includes('cc'))) {
    return true;
  }
  
  return false;
}

// Intercept XHR requests
function interceptXHR() {
  // Save original XMLHttpRequest
  const originalXHR = window.XMLHttpRequest;
  
  // Create proxy for XMLHttpRequest
  window.XMLHttpRequest = function() {
    const xhr = new originalXHR();
    const originalOpen = xhr.open;
    const originalSend = xhr.send;
    
    let requestMethod;
    let requestUrl;
    let requestStartTime;
    let requestPayload;
    
    // Override open method
    xhr.open = function(method, url, ...args) {
      requestMethod = method;
      requestUrl = url;
      return originalOpen.apply(this, [method, url, ...args]);
    };
    
    // Override send method
    xhr.send = function(data) {
      requestStartTime = Date.now();
      requestPayload = data;
      
      // Add event listeners for response
      xhr.addEventListener('load', function() {
        if (!isRecording || !settings?.captureXHR) return;
        
        const duration = Date.now() - requestStartTime;
        const responseData = xhr.responseText;
        
        // Create XHR event data
        const xhrData = {
          type: 'xhr',
          timestamp: requestStartTime,
          method: requestMethod,
          url: requestUrl,
          status: xhr.status,
          statusText: xhr.statusText,
          duration: duration,
          requestHeaders: {}, // Would need to use setRequestHeader override to capture
          responseHeaders: {}, // Would need to parse getAllResponseHeaders()
          requestPayload: requestPayload ? safeStringify(requestPayload) : null,
          responseData: safeStringify(responseData),
          actors: extractActors(requestMethod, requestUrl, requestPayload, responseData)
        };
        
        // Check if this XHR should be captured based on filters
        if (shouldCaptureXHR(xhrData)) {
          sendEventToBackground(xhrData);
        }
      });
      
      return originalSend.apply(this, arguments);
    };
    
    return xhr;
  };
  
  // Intercept fetch API
  const originalFetch = window.fetch;
  window.fetch = async function(input, init) {
    const requestStartTime = Date.now();
    
    let requestMethod = init?.method || 'GET';
    let requestUrl = typeof input === 'string' ? input : input.url;
    let requestPayload = init?.body;
    
    try {
      // Call original fetch
      const response = await originalFetch.apply(this, arguments);
      
      if (isRecording && settings?.captureXHR) {
        const duration = Date.now() - requestStartTime;
        
        // Clone the response so we can read the body
        const clonedResponse = response.clone();
        let responseData;
        
        try {
          responseData = await clonedResponse.text();
        } catch (e) {
          responseData = 'Unable to read response body';
        }
        
        // Create XHR event data
        const xhrData = {
          type: 'xhr',
          timestamp: requestStartTime,
          method: requestMethod,
          url: requestUrl,
          status: response.status,
          statusText: response.statusText,
          duration: duration,
          requestHeaders: init?.headers ? Object.fromEntries(new Headers(init.headers).entries()) : {},
          responseHeaders: Object.fromEntries(response.headers.entries()),
          requestPayload: requestPayload ? safeStringify(requestPayload) : null,
          responseData: safeStringify(responseData),
          actors: extractActors(requestMethod, requestUrl, requestPayload, responseData)
        };
        
        // Check if this XHR should be captured based on filters
        if (shouldCaptureXHR(xhrData)) {
          sendEventToBackground(xhrData);
        }
      }
      
      return response;
    } catch (error) {
      if (isRecording && settings?.captureXHR) {
        // Create XHR event data for failed request
        const xhrData = {
          type: 'xhr',
          timestamp: requestStartTime,
          method: requestMethod,
          url: requestUrl,
          status: 0,
          statusText: 'Failed',
          duration: Date.now() - requestStartTime,
          requestHeaders: init?.headers ? Object.fromEntries(new Headers(init.headers).entries()) : {},
          responseHeaders: {},
          requestPayload: requestPayload ? safeStringify(requestPayload) : null,
          responseData: error.message,
          error: true,
          actors: extractActors(requestMethod, requestUrl, requestPayload, null)
        };
        
        // Check if this XHR should be captured based on filters
        if (shouldCaptureXHR(xhrData)) {
          sendEventToBackground(xhrData);
        }
      }
      
      throw error;
    }
  };
}

// Check if an XHR request should be captured based on filters
function shouldCaptureXHR(xhrData) {
  // If no filters are defined, capture all requests
  if (!xhrFilters || xhrFilters.length === 0) {
    return true;
  }
  
  // Check each filter
  for (const filter of xhrFilters) {
    if (!filter.enabled) continue;
    
    try {
      const { pattern, type } = filter;
      
      switch (type) {
        case 'url-contains':
          if (xhrData.url.includes(pattern)) {
            return true;
          }
          break;
          
        case 'url-regex':
          if (new RegExp(pattern).test(xhrData.url)) {
            return true;
          }
          break;
          
        case 'method':
          if (xhrData.method.toUpperCase() === pattern.toUpperCase()) {
            return true;
          }
          break;
          
        case 'status':
          if (xhrData.status.toString() === pattern) {
            return true;
          }
          break;
          
        case 'payload-contains':
          if (xhrData.requestPayload && xhrData.requestPayload.includes(pattern)) {
            return true;
          }
          break;
          
        case 'payload-regex':
          if (xhrData.requestPayload && new RegExp(pattern).test(xhrData.requestPayload)) {
            return true;
          }
          break;
      }
    } catch (error) {
      console.error('Error applying XHR filter:', error);
    }
  }
  
  return false;
}

// Extract actors from XHR request/response using regex patterns
function extractActors(method, url, requestPayload, responseData) {
  const actors = [];
  
  try {
    // Extract from URL path
    if (actorExtractionPatterns.urlPath) {
      const urlPattern = new RegExp(actorExtractionPatterns.urlPath);
      const urlMatch = url.match(urlPattern);
      
      if (urlMatch && urlMatch[1]) {
        actors.push({
          name: urlMatch[1],
          source: 'url'
        });
      }
    }
    
    // Extract from request payload
    if (actorExtractionPatterns.requestPayload && requestPayload) {
      const payloadStr = typeof requestPayload === 'string' ? 
        requestPayload : safeStringify(requestPayload);
      
      if (payloadStr) {
        const payloadPattern = new RegExp(actorExtractionPatterns.requestPayload);
        const payloadMatch = payloadStr.match(payloadPattern);
        
        if (payloadMatch && payloadMatch[1]) {
          actors.push({
            name: payloadMatch[1],
            source: 'request'
          });
        }
      }
    }
    
    // Extract from domain name
    if (actorExtractionPatterns.domainName) {
      const domainPattern = new RegExp(actorExtractionPatterns.domainName);
      const domainMatch = url.match(domainPattern);
      
      if (domainMatch && domainMatch[1]) {
        actors.push({
          name: domainMatch[1],
          source: 'domain'
        });
      }
    }
    
    // Extract from response data
    if (actorExtractionPatterns.responseData && responseData) {
      const responseStr = typeof responseData === 'string' ? 
        responseData : safeStringify(responseData);
      
      if (responseStr) {
        const responsePattern = new RegExp(actorExtractionPatterns.responseData);
        const responseMatch = responseStr.match(responsePattern);
        
        if (responseMatch && responseMatch[1]) {
          actors.push({
            name: responseMatch[1],
            source: 'response'
          });
        }
      }
    }
  } catch (error) {
    console.error('Error extracting actors:', error);
  }
  
  return actors;
}

// Safely stringify an object or value
function safeStringify(value) {
  if (value === undefined || value === null) {
    return null;
  }
  
  if (typeof value === 'string') {
    return value;
  }
  
  try {
    return JSON.stringify(value);
  } catch (error) {
    return String(value);
  }
}

// Send event data to background script
function sendEventToBackground(eventData) {
  chrome.runtime.sendMessage({
    action: 'storeEvent',
    sessionId: sessionId,
    eventData: eventData
  });
}
