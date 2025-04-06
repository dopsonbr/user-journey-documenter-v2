/**
 * User Journey Documenter - Build Script
 * 
 * Simple build script to copy files from src to dist directory.
 */

const fs = require('fs-extra');
const path = require('path');

// Clean and create dist directory
console.log('Cleaning dist directory...');
fs.emptyDirSync('dist');

// Copy all files from src to dist
console.log('Copying files from src to dist...');
fs.copySync('src', 'dist');

console.log('Build completed successfully!');
