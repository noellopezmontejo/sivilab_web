const fs = require('fs');

let content = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8');

const startMarker = '{currentSession ? (';
const midMarker = ') : (';

let startIndex = content.indexOf(startMarker);
if (startIndex === -1) {
    console.log("Start marker not found.");
    process.exit(1);
}

// Find the mid marker by searching forward
let midIndex = content.indexOf(midMarker, startIndex);
if (midIndex === -1) {
    console.log("Mid marker not found.");
    process.exit(1);
}

// Delete the first branch
const firstPart = content.substring(0, startIndex);
const secondPart = content.substring(midIndex + midMarker.length);
content = firstPart + secondPart;

// Now we have a hanging `)}` somewhere at the end of this block.
// It should be just before the first modal: `{viewingCancelDetails && (` or similar
// Let's search backwards from the first Modal
const modalMarker1 = '{viewingCancelDetails && (';
const modalMarker2 = '{matchingBuscadorModal && proxyBuscador && (';
const modalMarker3 = '{showNewCitaModal && (';

let firstModalIndex = content.indexOf('{showNewCitaModal && (');
if (firstModalIndex === -1) firstModalIndex = content.indexOf(modalMarker1);

let searchArea = content.substring(0, firstModalIndex);
// The last `)}` in the search area is likely the one we need to remove.
let lastBraceIndex = searchArea.lastIndexOf(')}');

if (lastBraceIndex !== -1) {
    content = content.substring(0, lastBraceIndex) + content.substring(lastBraceIndex + 2);
    fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', content);
    console.log("Success!");
} else {
    console.log("Could not find hanging brace.");
}
