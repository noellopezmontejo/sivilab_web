const fs = require('fs');
let content = fs.readFileSync('frontend/src/views/ConsejeroView.tsx', 'utf8');

const search = '          </div>\n        </div>\n      \n\n      {/* Modal para Ver Detalle';
const replace = '          </div>\n        </div>\n      )}\n\n      {/* Modal para Ver Detalle';

if (content.includes(search)) {
    content = content.replace(search, replace);
    fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', content);
    console.log("Fixed brace using exact string match");
} else {
    // try a more generic replace
    content = content.replace(/          <\/div>\r?\n        <\/div>\r?\n      \r?\n\r?\n      \{\/\* Modal para Ver Detalle/, '          </div>\n        </div>\n      )}\n\n      {/* Modal para Ver Detalle');
    fs.writeFileSync('frontend/src/views/ConsejeroView.tsx', content);
    console.log("Fixed brace using regex match");
}
