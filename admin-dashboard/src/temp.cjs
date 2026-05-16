const fs = require('fs');
let f = fs.readFileSync('App.tsx', 'utf8');

f = f.replace(/contentStyle=\{\{\s*backgroundColor:\s*'#fff',\s*border:\s*'1px solid #e5e7eb'\s*\}\}/g, 
  "contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }}");
f = f.replace(/<Tooltip \/>/g, "<Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />");

f = f.replace(/stroke="#e5e7eb"/g, 'stroke="var(--line)"');
f = f.replace(/stroke="#6b7280"/g, 'stroke="var(--ink-soft)"');

f = f.replace(/stroke="#0d9d8d"/g, 'stroke="var(--nav-active-bg)"');
f = f.replace(/fill="#0d9d8d"/g, 'fill="var(--nav-active-bg)"');

fs.writeFileSync('App.tsx', f);
console.log("App.tsx transformed successfully.");
