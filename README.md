# User Journey Documenter Chrome Extension

A Chrome extension that records and documents a user's journey through a website, capturing clicks, inputs, keystrokes, and XHR requests. The extension presents the captured data as an interactive sequence diagram with a detailed XHR request table.

## Features

- **Interaction Recording**: Captures user clicks, inputs, and keystrokes
- **Element Identification**: Prioritizes data-test-id attributes and element names for better tracking
- **XHR Request Monitoring**: Records all network requests during the session
- **Visualization**: Generates sequence diagrams of the user journey
- **Data Export**: Allows exporting of session data for documentation or testing purposes

## Installation

1. Clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked" and select the directory containing the extension files
5. The extension icon should appear in your browser toolbar

## Usage

1. Navigate to the website you want to document
2. Click the extension icon in the toolbar to open the configuration panel
3. Optionally set regular expressions to filter which XHR requests are captured
4. Configure regex delimiters to extract actors from XHR requests for the sequence diagram
5. Click "Start Recording" to begin the session
6. Perform the user journey you want to document
7. Click the extension icon again and select "Stop Recording"
8. View the generated sequence diagram and XHR request table in the extension panel
9. Optionally export the data as JSON or markdown

## How It Works

### Recording Process

The extension injects a content script into the webpage that:

1. Attaches event listeners for clicks, inputs, and keystrokes
2. Intercepts and logs XHR requests using a proxy
3. Filters XHR requests using user-defined regular expressions
4. Prioritizes capturing data-test-id attributes when available
5. Records timestamps for accurate sequencing

### Data Visualization

The recorded journey is visualized as:

1. A sequence diagram showing interactions between:
   - The user and the website
   - System components/actors extracted from XHR requests using user-defined regex delimiters
   - Clear distinction between frontend and backend components
2. A detailed table of XHR requests with method, URL, status, and payload information

## Configuration Options

- **Recording Filters**: Customize which elements and attributes to track
- **XHR Request Filters**: Define regular expressions to capture only matching XHR requests
- **Actor Extraction**: Specify regex delimiters to parse actors from XHR requests for sequence diagrams
- **Diagram Style**: Adjust the appearance of the sequence diagram
- **Privacy Settings**: Control what data is captured (e.g., exclude password inputs)
- **Auto-Export**: Configure automatic export of session data

## Development

### Project Structure

```
user-journey-documenter/
├── src/                   # Source code directory
│   ├── manifest.json      # Extension configuration
│   ├── background.js      # Background service worker
│   ├── content-script.js  # Injected into the target webpage
│   ├── popup/             # Extension popup interface
│   │   ├── popup.html
│   │   ├── popup.js
│   │   └── popup.css
│   ├── panel/             # Visualization panel
│   │   ├── panel.html
│   │   ├── panel.js
│   │   └── panel.css
│   ├── config/            # Configuration settings
│   │   ├── filters.js     # XHR regex filter implementation
│   │   ├── actors.js      # Actor extraction configuration
│   │   └── settings.js    # User preferences
│   └── lib/               # External libraries
│       ├── sequence-diagram/  # Diagram generation library
│       ├── xhr-interceptor/   # XHR monitoring utilities
│       ├── actor-parser/      # Actor extraction from XHR requests
│       └── regex-tester/      # Utility for testing regex patterns
├── dist/                  # Build output directory
├── docs/                  # Documentation directory
│   ├── requirements.md    # Project requirements
│   ├── implementation-plan.md # Implementation plan
│   └── mockups/           # UI mockups
├── package.json           # Project dependencies and scripts
└── build.js               # Build script
```

### Building From Source

1. Install dependencies: `npm install`
2. Build the extension: `npm run build`
3. The built extension will be in the `dist/` directory

### Development Workflow

1. Make changes to files in the `src` directory
2. Run `npm run build` to build the extension
3. For automatic rebuilding when files change, run `npm run watch`
4. To load the extension in Chrome, use the `dist` directory
5. To clean the build directory, run `npm run clean`

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the LICENSE file for details.
