// Inisialisasi ikon dari CDN Lucide
lucide.createIcons();

// State Presisi default tabel
let decimalPrecision = 8;

// --- SISTEM ROUTER NAVIGASI (PINDAH HALAMAN) ---
function navigate(viewId) {
    // Sembunyikan semua id view-section
    document.querySelectorAll('.view-section').forEach(el => el.classList.add('hidden'));
    
    // Tampilkan view target (contoh: view-bisection)
    document.getElementById(`view-${viewId}`).classList.remove('hidden');

    // Update class tombol navigasi agar tombol aktif terlihat menonjol
    document.querySelectorAll('.nav-btn').forEach(btn => {
        if (btn.dataset.target === viewId) {
            btn.classList.add('nav-active');
            btn.classList.remove('text-gray-600');
        } else {
            btn.classList.remove('nav-active');
            btn.classList.add('text-gray-600');
        }
    });

    // Gulirkan layar ke atas
    window.scrollTo(0, 0);
}

// --- PENGATURAN PRESET SOAL EXCEL UAS ---
function loadPreset(method) {
    if (method === 'bisection') {
        document.getElementById('bisect-func').value = "-12 - 21*x + 18*x^2 - 2.75*x^3";
        document.getElementById('bisect-a').value = "-1.0";
        document.getElementById('bisect-b').value = "0.0";
        document.getElementById('bisect-tol').value = "0.01";
        document.getElementById('bisect-iter').value = "30";
    } else if (method === 'regulafalsi') {
        document.getElementById('regula-func').value = "-12 - 21*x + 18*x^2 - 2.75*x^3";
        document.getElementById('regula-a').value = "-1.0";
        document.getElementById('regula-b').value = "0.0";
        document.getElementById('regula-tol').value = "0.01";
        document.getElementById('regula-iter').value = "30";
    }
}

// --- PENGATURAN FORMAT PRESISI DESIMAL ---
function updatePrecision(val) {
    decimalPrecision = parseInt(val);
    document.getElementById('precision-label').innerText = val + " Digit";
}

// Format Angka Anti-NaN
function formatNum(num) {
    if (num === null || num === undefined || isNaN(num)) return "-";
    if (!isFinite(num)) return num > 0 ? "∞" : "-∞";
    return Number(num).toFixed(decimalPrecision);
}

// --- AMAN EVALUATOR MATEMATIKA ---
function parseFunction(expr) {
    try {
        let s = expr.toLowerCase().trim();
        if (!s) return null;
        
        // Bersihkan awalan f(x)= atau y= 
        s = s.replace(/^(f\(x\)\s*=\s*|y\s*=\s*|f\s*=\s*)/, '');
        // Bersihkan akhiran "= 0"
        s = s.replace(/=\s*0$/, '');
        if (s.includes('=')) return null;

        // Ganti tanda koma (standar desimal ID) menjadi titik agar dipahami javascript
        s = s.replace(/,/g, '.');

        // Tambah tanda perkalian implisit (contoh: 21x -> 21*x, 18x^2 -> 18*x^2)
        s = s.replace(/(\d+(?:\.\d+)?)\s*x/g, '$1*x');
        
        // Ganti lambang pangkat ke format javascript
        s = s.replace(/\^/g, '**');

        // Pemetaan fungsi ke format Javascript Math.*
        s = s.replace(/math\./g, ''); 
        const mathFns = ['sin', 'cos', 'tan', 'log', 'exp', 'sqrt', 'abs', 'pi', 'e'];
        mathFns.forEach(fn => {
            const regex = new RegExp(`\\b${fn}\\b`, 'g');
            s = s.replace(regex, `Math.${fn === 'pi' ? 'PI' : (fn === 'e' ? 'E' : fn)}`);
        });

        const func = new Function('x', `return ${s}`);
        const test = func(1.5); 
        if (isNaN(test) || test === undefined) return null;
        
        return func;
    } catch (err) {
        return null;
    }
}

// --- RESET FORMULIR ---
function resetForm(type) {
    if (type === 'bisect') {
        document.getElementById('form-bisection').reset();
        document.getElementById('bisect-err-card').classList.add('hidden');
        document.getElementById('bisect-cards').classList.add('hidden');
        document.getElementById('bisect-table-wrapper').classList.add('hidden');
    } else if (type === 'regula') {
        document.getElementById('form-regula').reset();
        document.getElementById('regula-err-card').classList.add('hidden');
        document.getElementById('regula-cards').classList.add('hidden');
        document.getElementById('regula-table-wrapper').classList.add('hidden');
    }
}

// BISECTION LOGIC
document.getElementById('form-bisection').addEventListener('submit', function(e) {
    e.preventDefault();
    const errBox = document.getElementById('bisect-err-card');
    const errText = document.getElementById('bisect-err-text');
    const cards = document.getElementById('bisect-cards');
    const tableWrapper = document.getElementById('bisect-table-wrapper');

    errBox.classList.add('hidden');
    cards.classList.add('hidden');
    tableWrapper.classList.add('hidden');

    const funcStr = document.getElementById('bisect-func').value;
    const xlVal = parseFloat(document.getElementById('bisect-a').value.replace(',', '.'));
    const xuVal = parseFloat(document.getElementById('bisect-b').value.replace(',', '.'));
    const tolVal = parseFloat(document.getElementById('bisect-tol').value.replace(',', '.'));
    const maxIter = parseInt(document.getElementById('bisect-iter').value);

    if (isNaN(xlVal) || isNaN(xuVal) || isNaN(tolVal) || isNaN(maxIter)) {
        errText.innerText = "Masukkan data parameter batas dan toleransi berupa angka desimal valid.";
        errBox.classList.remove('hidden'); return;
    }

    const f = parseFunction(funcStr);
    if (!f) {
        errText.innerText = "Sintaks formula f(x) salah. Pastikan penulisan sesuai dengan standar sistem (contoh: 7/x - 4 atau -12 - 21*x + 18*x^2).";
        errBox.classList.remove('hidden'); return;
    }

    let a = xlVal;
    let b = xuVal;
    let fA = f(a);
    let fB = f(b);

    if (!isFinite(fA) || !isFinite(fB)) {
        errText.innerText = `Evaluasi fungsi menghasilkan nilai tak terbatas (infinite) pada batas interval.`;
        errBox.classList.remove('hidden'); return;
    }

    if (fA * fB >= 0) {
        errText.innerText = `Syarat awal teorema nilai antara tidak terpenuhi. Nilai f(a) = ${formatNum(fA)} dan f(b) = ${formatNum(fB)}. Karena f(a) * f(b) >= 0, keberadaan akar tunggal di dalam selang ini tidak terjamin.`;
        errBox.classList.remove('hidden'); return;
    }

    let iterations = [];
    let c = 0;
    let cPrev = null;

    for (let i = 0; i <= maxIter; i++) {
        fA = f(a);
        fB = f(b);
        c = (a + b) / 2;
        let fC = f(c);
        
        if (!isFinite(fC)) {
            errText.innerText = `Iterasi ke-${i} dihentikan karena pembagian dengan nol.`;
            errBox.classList.remove('hidden'); return;
        }

        let currentWidth = Math.abs(b - a);
        let relError = null;
        if (cPrev !== null && c !== 0) {
            relError = Math.abs((c - cPrev) / c) * 100;
        }

        let selangBaru = fA * fC < 0 ? "[a, c]" : "[c, b]";

        iterations.push({
            iter: i, a: a, b: b, c: c, fa: fA, fb: fB, fc: fC, width: currentWidth, selang: selangBaru, relError: relError
        });

        if (currentWidth < tolVal || fC === 0 || (relError !== null && relError < tolVal)) {
            break;
        }

        if (fA * fC < 0) { b = c; } else { a = c; }
        cPrev = c;
    }

    const lastRow = iterations[iterations.length - 1];
    document.getElementById('bisect-card-root').innerText = formatNum(lastRow.c);
    document.getElementById('bisect-card-fxr').innerText = formatNum(lastRow.fc);
    document.getElementById('bisect-card-iter').innerText = iterations.length;
    document.getElementById('bisect-card-status').innerText = "Selesai";
    document.getElementById('bisect-eq-badge').innerText = `f(x) = ${funcStr}`;

    const tbody = document.getElementById('bisect-tbody');
    tbody.innerHTML = '';
    
    iterations.forEach((row) => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-gray-50 transition-colors";
        tr.innerHTML = `
            <td class="px-2 py-2 border-r font-bold text-gray-500 text-center text-[11px]">${row.iter}.0</td>
            <td class="px-2 py-2 text-gray-800 text-center text-[11px]">${formatNum(row.a)}</td>
            <td class="px-2 py-2 font-semibold text-blue-600 text-center text-[11px]">${formatNum(row.c)}</td>
            <td class="px-2 py-2 text-gray-800 text-center text-[11px]">${formatNum(row.b)}</td>
            <td class="px-2 py-2 text-gray-500 text-center text-[11px]">${formatNum(row.fa)}</td>
            <td class="px-2 py-2 text-gray-700 text-center text-[11px]">${formatNum(row.fc)}</td>
            <td class="px-2 py-2 text-gray-500 text-center text-[11px]">${formatNum(row.fb)}</td>
            <td class="px-2 py-2 text-gray-500 text-center text-[11px]">${formatNum(row.width)}</td>
            <td class="px-2 py-2 text-center text-[11px]"><span class="px-1.5 py-0.5 rounded text-[10px] bg-gray-100 text-gray-700 font-bold tracking-wider">${row.selang}</span></td>
            <td class="px-2 py-2 font-bold text-gray-900 text-center text-[11px]">${row.relError !== null ? formatNum(row.relError) + '%' : '-'}</td>
        `;
        tbody.appendChild(tr);
    });

    cards.classList.remove('hidden');
    tableWrapper.classList.remove('hidden');
});

// REGULA FALSI LOGIC
document.getElementById('form-regula').addEventListener('submit', function(e) {
    e.preventDefault();
    const errBox = document.getElementById('regula-err-card');
    const errText = document.getElementById('regula-err-text');
    const cards = document.getElementById('regula-cards');
    const tableWrapper = document.getElementById('regula-table-wrapper');

    errBox.classList.add('hidden');
    cards.classList.add('hidden');
    tableWrapper.classList.add('hidden');

    const funcStr = document.getElementById('regula-func').value;
    const xlVal = parseFloat(document.getElementById('regula-a').value.replace(',', '.'));
    const xuVal = parseFloat(document.getElementById('regula-b').value.replace(',', '.'));
    const tolVal = parseFloat(document.getElementById('regula-tol').value.replace(',', '.'));
    const maxIter = parseInt(document.getElementById('regula-iter').value);

    if (isNaN(xlVal) || isNaN(xuVal) || isNaN(tolVal) || isNaN(maxIter)) {
        errText.innerText = "Masukkan data parameter batas dan toleransi berupa angka desimal valid.";
        errBox.classList.remove('hidden'); return;
    }

    const f = parseFunction(funcStr);
    if (!f) {
        errText.innerText = "Sintaks formula f(x) salah. Pastikan penulisan sesuai dengan standar sistem (contoh: 7/x - 4 atau -12 - 21*x + 18*x^2).";
        errBox.classList.remove('hidden'); return;
    }

    let a = xlVal;
    let b = xuVal;
    let fA = f(a);
    let fB = f(b);

    if (!isFinite(fA) || !isFinite(fB)) {
        errText.innerText = `Evaluasi fungsi menghasilkan nilai tak terbatas (infinite) pada batas interval.`;
        errBox.classList.remove('hidden'); return;
    }

    if (fA * fB >= 0) {
        errText.innerText = `Syarat awal teorema nilai antara tidak terpenuhi. Nilai f(a) = ${formatNum(fA)} dan f(b) = ${formatNum(fB)}. Karena f(a) * f(b) >= 0, keberadaan akar tunggal di dalam selang ini tidak terjamin.`;
        errBox.classList.remove('hidden'); return;
    }

    let iterations = [];
    let c = 0;
    let cPrev = null;

    for (let i = 0; i <= maxIter; i++) {
        fA = f(a);
        fB = f(b);

        if ((fA - fB) === 0) {
            errText.innerText = "Pembagian dengan nol terdeteksi karena f(a) = f(b). Proses dihentikan.";
            errBox.classList.remove('hidden'); return;
        }
        c = b - (fB * (a - b)) / (fA - fB);
        let fC = f(c);
        
        if (!isFinite(fC)) {
            errText.innerText = `Iterasi ke-${i} dihentikan karena pembagian dengan nol.`;
            errBox.classList.remove('hidden'); return;
        }

        let currentWidth = Math.abs(b - a);
        let relError = null;
        if (cPrev !== null && c !== 0) {
            relError = Math.abs((c - cPrev) / c) * 100;
        }

        let selangBaru = fA * fC < 0 ? "[a, c]" : "[c, b]";

        iterations.push({
            iter: i, a: a, b: b, c: c, fa: fA, fb: fB, fc: fC, width: currentWidth, selang: selangBaru, relError: relError
        });

        if (currentWidth < tolVal || fC === 0 || (relError !== null && relError < tolVal)) {
            break;
        }

        if (fA * fC < 0) { b = c; } else { a = c; }
        cPrev = c;
    }

    const lastRow = iterations[iterations.length - 1];
    document.getElementById('regula-card-root').innerText = formatNum(lastRow.c);
    document.getElementById('regula-card-fxr').innerText = formatNum(lastRow.fc);
    document.getElementById('regula-card-iter').innerText = iterations.length;
    document.getElementById('regula-card-status').innerText = "Selesai";
    document.getElementById('regula-eq-badge').innerText = `f(x) = ${funcStr}`;

    const tbody = document.getElementById('regula-tbody');
    tbody.innerHTML = '';
    
    iterations.forEach((row) => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-gray-50 transition-colors";
        tr.innerHTML = `
            <td class="px-2 py-2 border-r font-bold text-gray-500 text-center text-[11px]">${row.iter}.0</td>
            <td class="px-2 py-2 text-gray-800 text-center text-[11px]">${formatNum(row.a)}</td>
            <td class="px-2 py-2 font-semibold text-blue-600 text-center text-[11px]">${formatNum(row.c)}</td>
            <td class="px-2 py-2 text-gray-800 text-center text-[11px]">${formatNum(row.b)}</td>
            <td class="px-2 py-2 text-gray-500 text-center text-[11px]">${formatNum(row.fa)}</td>
            <td class="px-2 py-2 text-gray-700 text-center text-[11px]">${formatNum(row.fc)}</td>
            <td class="px-2 py-2 text-gray-500 text-center text-[11px]">${formatNum(row.fb)}</td>
            <td class="px-2 py-2 text-gray-500 text-center text-[11px]">${formatNum(row.width)}</td>
            <td class="px-2 py-2 text-center text-[11px]"><span class="px-1.5 py-0.5 rounded text-[10px] bg-gray-100 text-gray-700 font-bold tracking-wider">${row.selang}</span></td>
            <td class="px-2 py-2 font-bold text-gray-900 text-center text-[11px]">${row.relError !== null ? formatNum(row.relError) + '%' : '-'}</td>
        `;
        tbody.appendChild(tr);
    });

    cards.classList.remove('hidden');
    tableWrapper.classList.remove('hidden');
});