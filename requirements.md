# Requirements Specification: User Journey Documenter Chrome Extension

## 1. Overview

The User Journey Documenter is a Chrome extension designed to record and visualize a user's interactions with a website. It captures clicks, inputs, keystrokes, and XHR requests, then presents this data as a sequence diagram with a supporting XHR request table.

## 2. Functional Requirements

### 2.1 Event Capturing

The extension must:

- [x] Record all user click events
- [x] Capture input field interactions (focus, blur, change)
- [x] Log keystrokes with appropriate privacy filtering
- [x] Intercept and record all XHR requests and responses
- [x] Store timestamps for all captured events
- [x] Prioritize capturing data-test-id attributes and element names for identification
- [x] Record the DOM path of elements when data-test-id is not available

### 2.2 Data Storage

The extension must:

- [x] Store captured events in memory during recording
- [x] Save session data in the extension's local storage
- [x] Provide options to export data in JSON format
- [x] Allow naming and organizing multiple recorded sessions
- [x] Implement session management (create, view, delete, export)

### 2.3 XHR Request Filtering

The extension must:

- [x] Allow users to define regular expressions for filtering XHR requests
- [x] Support multiple regex patterns for complex filtering scenarios
- [x] Provide a user-friendly interface for creating and testing regex patterns
- [x] Save filter patterns as part of the configuration
- [x] Apply filters in real-time during recording
- [x] Allow enabling/disabling filters without recreating them

### 2.4 Actor Extraction

The extension must:

- [x] Allow users to specify regex delimiters for extracting actors from XHR requests
- [x] Support different extraction patterns for different types of requests
- [x] Extract actors from URL paths, domains, request payloads, and/or response data
- [x] Provide a preview of extracted actors before recording
- [x] Allow manual override and customization of extracted actors
- [x] Save actor extraction patterns in user configuration
- [x] Support grouping of similar actors for cleaner sequence diagrams

### 2.5 Visualization

The extension must:

- [x] Generate a sequence diagram of the user journey
- [x] Include extracted actors in the sequence diagram based on regex delimiters
- [x] Represent system components with appropriate naming and icons
- [x] Show message flows between actors based on XHR requests
- [x] Create a detailed table of XHR requests with:
  - HTTP method
  - URL
  - Status code
  - Request payload
  - Response data (truncated if large)
  - Timestamp
  - Extracted actor names
- [x] Allow filtering of the XHR table by method, status, actor, etc.
- [x] Provide a timeline view of all interactions
- [x] Support zooming and panning of the sequence diagram

### 2.6 User Interface

The extension must provide:

- [x] A popup for starting/stopping recording
- [x] A dedicated panel for viewing results
- [x] Clear visual indication when recording is active
- [x] Configuration options for what to record
- [x] UI for creating and managing XHR request regex filters
- [x] Interface for configuring actor extraction regex delimiters
- [x] Preview of actor extraction results from sample URLs
- [x] Real-time feedback on which requests match the current filters
- [x] Export functionality for documentation

## 3. Technical Requirements

### 3.1 Chrome Extension Architecture

- [x] Implement as a manifest v3 Chrome extension
- [x] Use a background service worker for persistent functionality
- [x] Inject content scripts for page interaction
- [x] Create a devtools panel for visualization
- [x] Support Chrome version 88 and above

### 3.2 Event Handling

- [x] Implement non-intrusive event listeners
- [x] Use event delegation where appropriate for performance
- [x] Handle dynamically loaded content
- [x] Properly manage event listener cleanup

### 3.3 XHR Interception

- [x] Override XMLHttpRequest and fetch to capture network requests
- [x] Preserve original functionality of intercepted methods
- [x] Capture request and response headers and bodies
- [x] Handle streaming responses appropriately
- [x] Implement regex-based filtering system for XHR requests
- [x] Apply filters to URL, method, headers, and payload
- [x] Optimize regex evaluation for minimal performance impact

### 3.4 Data Processing

- [x] Implement intelligent element identification logic
- [x] Filter sensitive data (passwords, payment info)
- [x] Compress large payloads for storage efficiency
- [x] Implement data sanitization for visualization
- [x] Provide regex testing utility for validating XHR filters and actor extraction
- [x] Efficiently evaluate regex patterns against request properties
- [x] Support for regex flags (case insensitive, global, multiline)
- [x] Parse and extract actor names from XHR requests using regex delimiters
- [x] Implement smart actor name normalization and deduplication
- [x] Support hierarchical actor relationships (parent/child components)

### 3.5 Visualization Engine

- [x] Use a lightweight sequence diagram library
- [x] Implement custom rendering for specificity
- [x] Ensure responsive visualization
- [x] Support exporting diagrams as SVG or PNG
- [x] Integrate actor extraction results into diagram generation
- [x] Provide customizable templates for different actor types
- [x] Allow manual arrangement of actors in the diagram
- [x] Support collapsible/expandable message groups

## 4. Non-functional Requirements

### 4.1 Performance

- [x] Minimal impact on page loading time (< 200ms)
- [x] Low memory footprint during recording (< 50MB)
- [x] Efficient storage of captured data
- [x] Smooth visualization of large journeys (100+ interactions)

### 4.2 Security & Privacy

- [x] Do not capture passwords or sensitive form data
- [x] Provide options to mask certain data fields
- [x] Local storage only, no data sent to external servers
- [x] Clear disclosure of what is being recorded
- [x] Option to exclude domains or paths from recording

### 4.3 Usability

- [x] Intuitive controls for recording and viewing
- [x] Clear visualization of complex journeys
- [x] Helpful tooltips and onboarding
- [x] Keyboard shortcuts for common actions

### 4.4 Compatibility

- [x] Work across major websites without conflicts
- [x] Handle single-page applications correctly
- [x] Support for complex DOM structures
- [x] Graceful degradation when features are unavailable

## 5. Development Requirements

### 5.1 Dependencies

- [x] Mermaid.js or similar for sequence diagrams
- [x] ES6+ JavaScript
- [x] No external service dependencies
- [x] Minimal third-party libraries

### 5.2 Build System

- [x] Webpack for bundling
- [x] Babel for transpilation
- [x] ESLint for code quality
- [x] Jest for unit testing

### 5.3 Testing

- [x] Unit tests for core functionality
- [x] Integration tests for Chrome API interaction
- [x] Manual test plan for UI/UX validation
- [x] Cross-browser compatibility testing

## 6. Future Enhancements

- [ ] Support for Firefox and Edge
- [ ] AI-powered journey analysis
- [ ] Test case generation from recorded journeys
- [ ] Integration with testing frameworks
- [ ] Cloud storage option for team sharing
- [ ] Enhanced privacy controls