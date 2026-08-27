const fs = require('fs');
const path = require('path');

const content = `@echo off
cd /d "C:\\Users\\SKN\\.gemini\\antigravity\\scratch\\nse-fno-scanner"
npx.cmd electron .
`;

fs.writeFileSync(path.join(__dirname, 'start.bat'), content, 'ascii');
console.log('Minimal start.bat created!');
