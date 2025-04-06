/**
 * User Journey Documenter - XHR Interceptor
 * 
 * Intercepts XMLHttpRequest and fetch API calls to capture request and response data.
 * This module is used by the content script to monitor network activity.
 */

class XhrInterceptor {
  /**
   * Initialize the XHR interceptor
   * @param {Function} callback - Function to call when an XHR request is intercepted
   */
  constructor(callback) {
    this.callback = callback;
    this.originalXHR = window.XMLHttpRequest;
    this.originalFetch = window.fetch;
    this.isIntercepting = false;
  }
  
  /**
   * Start intercepting XHR requests
   */
  start() {
    if (this.isIntercepting) return;
    
    this.interceptXHR();
    this.interceptFetch();
    this.isIntercepting = true;
    
    console.log('XHR Interceptor started');
  }
  
  /**
   * Stop intercepting XHR requests
   */
  stop() {
    if (!this.isIntercepting) return;
    
    // Restore original XMLHttpRequest
    window.XMLHttpRequest = this.originalXHR;
    
    // Restore original fetch
    window.fetch = this.originalFetch;
    
    this.isIntercepting = false;
    
    console.log('XHR Interceptor stopped');
  }
  
  /**
   * Intercept XMLHttpRequest
   */
  interceptXHR() {
    const self = this;
    const originalXHR = this.originalXHR;
    
    // Create proxy for XMLHttpRequest
    window.XMLHttpRequest = function() {
      const xhr = new originalXHR();
      const originalOpen = xhr.open;
      const originalSend = xhr.send;
      
      let requestMethod;
      let requestUrl;
      let requestStartTime;
      let requestPayload;
      let requestHeaders = {};
      
      // Override open method
      xhr.open = function(method, url, ...args) {
        requestMethod = method;
        requestUrl = url;
        return originalOpen.apply(this, [method, url, ...args]);
      };
      
      // Override setRequestHeader method
      const originalSetRequestHeader = xhr.setRequestHeader;
      xhr.setRequestHeader = function(name, value) {
        requestHeaders[name] = value;
        return originalSetRequestHeader.apply(this, arguments);
      };
      
      // Override send method
      xhr.send = function(data) {
        requestStartTime = Date.now();
        requestPayload = data;
        
        // Add event listeners for response
        xhr.addEventListener('load', function() {
          const duration = Date.now() - requestStartTime;
          const responseData = xhr.responseText;
          
          // Parse response headers
          const responseHeaders = {};
          const headerString = xhr.getAllResponseHeaders();
          if (headerString) {
            const headerPairs = headerString.split('\r\n');
            for (let i = 0; i < headerPairs.length; i++) {
              const headerPair = headerPairs[i];
              const index = headerPair.indexOf(': ');
              if (index > 0) {
                const key = headerPair.substring(0, index);
                const value = headerPair.substring(index + 2);
                responseHeaders[key] = value;
              }
            }
          }
          
          // Create XHR event data
          const xhrData = {
            type: 'xhr',
            timestamp: requestStartTime,
            method: requestMethod,
            url: requestUrl,
            status: xhr.status,
            statusText: xhr.statusText,
            duration: duration,
            requestHeaders: requestHeaders,
            responseHeaders: responseHeaders,
            requestPayload: requestPayload ? self.safeStringify(requestPayload) : null,
            responseData: self.safeStringify(responseData)
          };
          
          // Call the callback function
          if (self.callback) {
            self.callback(xhrData);
          }
        });
        
        // Handle errors
        xhr.addEventListener('error', function() {
          const duration = Date.now() - requestStartTime;
          
          // Create XHR event data for failed request
          const xhrData = {
            type: 'xhr',
            timestamp: requestStartTime,
            method: requestMethod,
            url: requestUrl,
            status: 0,
            statusText: 'Failed',
            duration: duration,
            requestHeaders: requestHeaders,
            responseHeaders: {},
            requestPayload: requestPayload ? self.safeStringify(requestPayload) : null,
            responseData: 'Network error',
            error: true
          };
          
          // Call the callback function
          if (self.callback) {
            self.callback(xhrData);
          }
        });
        
        return originalSend.apply(this, arguments);
      };
      
      return xhr;
    };
  }
  
  /**
   * Intercept fetch API
   */
  interceptFetch() {
    const self = this;
    const originalFetch = this.originalFetch;
    
    window.fetch = async function(input, init) {
      const requestStartTime = Date.now();
      
      let requestMethod = init?.method || 'GET';
      let requestUrl = typeof input === 'string' ? input : input.url;
      let requestPayload = init?.body;
      let requestHeaders = init?.headers ? Object.fromEntries(new Headers(init.headers).entries()) : {};
      
      try {
        // Call original fetch
        const response = await originalFetch.apply(this, arguments);
        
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
          requestHeaders: requestHeaders,
          responseHeaders: Object.fromEntries(response.headers.entries()),
          requestPayload: requestPayload ? self.safeStringify(requestPayload) : null,
          responseData: self.safeStringify(responseData)
        };
        
        // Call the callback function
        if (self.callback) {
          self.callback(xhrData);
        }
        
        return response;
      } catch (error) {
        // Create XHR event data for failed request
        const xhrData = {
          type: 'xhr',
          timestamp: requestStartTime,
          method: requestMethod,
          url: requestUrl,
          status: 0,
          statusText: 'Failed',
          duration: Date.now() - requestStartTime,
          requestHeaders: requestHeaders,
          responseHeaders: {},
          requestPayload: requestPayload ? self.safeStringify(requestPayload) : null,
          responseData: error.message,
          error: true
        };
        
        // Call the callback function
        if (self.callback) {
          self.callback(xhrData);
        }
        
        throw error;
      }
    };
  }
  
  /**
   * Safely stringify an object or value
   * @param {*} value - The value to stringify
   * @returns {string|null} The stringified value or null if it cannot be stringified
   */
  safeStringify(value) {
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
}

// Export the XhrInterceptor class
if (typeof module !== 'undefined' && module.exports) {
  module.exports = XhrInterceptor;
} else {
  window.XhrInterceptor = XhrInterceptor;
}
