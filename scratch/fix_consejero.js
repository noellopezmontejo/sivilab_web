const fs = require('fs');

let content = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8');

const markerStart = '                    <p className="text-xs text-slate-400 italic py-6 text-center bg-slate-50 border border-dashed rounded">';
const markerEnd = '        <div className="space-y-6">\n          {/* Tab Navigation for Counselor */}';

let startIndex = content.indexOf(markerStart);
let endIndex = content.indexOf(markerEnd);

if (startIndex === -1 || endIndex === -1) {
    console.log("Markers not found");
    console.log("startIndex:", startIndex);
    console.log("endIndex:", endIndex);
    process.exit(1);
}

// Find the line start for startIndex (to cleanly remove from the exact start of the line)
const exactStart = content.lastIndexOf('\n', startIndex);
// Find the exact end (we want to KEEP markerEnd, but remove the `) : (` before it)
// Let's just remove from exactStart to endIndex. Wait!
// Before markerEnd, there is `      ) : (` which also needs to go.
// Let's find the `) : (` right before markerEnd.
const beforeEndIndex = content.lastIndexOf(') : (', endIndex);

let newContent = content.substring(0, exactStart) + '\n' + content.substring(endIndex);

// Also we need to remove that extra hanging `)}` that my previous script failed to remove.
// Let's find the closing tag for the main wrapper div.
const modalMarker = '{viewingCancelDetails && (';
let firstModalIndex = newContent.indexOf('{showNewCitaModal && (');
if (firstModalIndex === -1) firstModalIndex = newContent.indexOf(modalMarker);

let searchArea = newContent.substring(0, firstModalIndex);
let lastBraceIndex = searchArea.lastIndexOf(')}');

if (lastBraceIndex !== -1) {
    newContent = newContent.substring(0, lastBraceIndex) + newContent.substring(lastBraceIndex + 2);
}

fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', newContent);
console.log("Fixed!");
