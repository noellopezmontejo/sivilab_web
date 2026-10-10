import re

path = r'frontend/src/views/ConsejeroView.tsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Insert Dashboard Gamification button
btn_marker = r'(<div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200 mb-6 flex flex-wrap gap-2 items-center justify-start">\s*<button\s*onClick=\{\(\) => \{\s*setConsejeroTab\(\'agenda\'\);)'

btn_replacement = r'''<div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200 mb-6 flex flex-wrap gap-2 items-center justify-start">
              <button
                onClick={() => setConsejeroTab('dashboard')}
                className={`relative flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-[11px] uppercase tracking-wider transition-all duration-300 ${
                  consejeroTab === 'dashboard'
                    ? 'bg-gradient-to-r from-[#bc955c] to-[#d4af37] text-white shadow-md transform scale-[1.02]'
                    : 'bg-transparent text-slate-600 hover:bg-slate-50 hover:text-[#bc955c]'
                }`}
              >
                <Award className={`w-4 h-4 ${consejeroTab === 'dashboard' ? 'text-white' : 'text-slate-400'}`} />
                Dashboard Gamificación
              </button>

              <button
                onClick={() => {
                  setConsejeroTab('agenda');'''

content = re.sub(btn_marker, btn_replacement, content)

# 2. Insert Dashboard Gamification rendering
render_marker = r'(\{/\* TAB CONTENT \*/\}\s*<div className="mt-8">\s*\{consejeroTab === \'agenda\' \? \()'
render_replacement = r'''{/* TAB CONTENT */}
          <div className="mt-8">
            {consejeroTab === 'dashboard' ? (
              <ConsejeroDashboard />
            ) : consejeroTab === 'agenda' ? ('''

content = re.sub(render_marker, render_replacement, content)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Replacement done.")
