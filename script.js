// 自動生成 2-bit (4 狀態) 的初始狀態表
document.addEventListener("DOMContentLoaded", function() {
    const tbody = document.getElementById('stateTableBody');
    const states = ['A', 'B', 'C', 'D'];
    let tableHTML = "";
    states.forEach(state => {
        [0, 1].forEach(x => {
            tableHTML += `
                <tr>
                    <td class="align-middle fw-bold">${state}</td>
                    <td class="align-middle">${x}</td>
                    <td>
                        <select class="form-select form-select-sm next-state">
                            <option value="A">A</option><option value="B">B</option>
                            <option value="C">C</option><option value="D">D</option>
                        </select>
                    </td>
                    <td><input type="number" min="0" max="1" class="form-control form-control-sm output-z text-center" value="0"></td>
                </tr>
            `;
        });
    });
    tbody.innerHTML = tableHTML;
});

const generateBtn = document.getElementById('generateBtn');

generateBtn.addEventListener('click', function() {
    const modelType = document.querySelector('input[name="modelType"]:checked').value;
    const ffType = document.querySelector('input[name="ffType"]:checked').value;
    const rows = document.querySelectorAll('#stateTableBody tr');
    
    // 狀態對應表 (A=00, B=01, C=10, D=11)
    const stateMap = { 'A': 0, 'B': 1, 'C': 2, 'D': 3 };
    
    // 初始化 3 變數 K-map 陣列 (大小為 8)
    let kmap_D1 = Array(8).fill(0), kmap_D0 = Array(8).fill(0);
    let kmap_J1 = Array(8).fill(0), kmap_K1 = Array(8).fill(0);
    let kmap_J0 = Array(8).fill(0), kmap_K0 = Array(8).fill(0);
    let kmap_Z  = Array(8).fill(0);

    // 讀取狀態表資料
    rows.forEach((row, index) => {
        const presentStateStr = row.cells[0].innerText.trim();
        const X = parseInt(row.cells[1].innerText.trim());
        const nextStateStr = row.querySelector('.next-state').value.trim();
        const Z = parseInt(row.querySelector('.output-z').value.trim());

        const Q_val = stateMap[presentStateStr];
        const Q1 = (Q_val >> 1) & 1; // 取高位元
        const Q0 = Q_val & 1;        // 取低位元
        
        const NextQ_val = stateMap[nextStateStr];
        const NextQ1 = (NextQ_val >> 1) & 1;
        const NextQ0 = NextQ_val & 1;

        // 計算 K-map 索引 (Q1, Q0, X)
        const mapIndex = (Q1 << 2) | (Q0 << 1) | X; 
        kmap_Z[mapIndex] = Z;

        if (ffType === "D") {
            kmap_D1[mapIndex] = NextQ1;
            kmap_D0[mapIndex] = NextQ0;
        } else if (ffType === "JK") {
            // 處理 Q1 的 JK 激勵表
            if (Q1 === 0 && NextQ1 === 0) { kmap_J1[mapIndex] = '0'; kmap_K1[mapIndex] = 'X'; }
            if (Q1 === 0 && NextQ1 === 1) { kmap_J1[mapIndex] = '1'; kmap_K1[mapIndex] = 'X'; }
            if (Q1 === 1 && NextQ1 === 0) { kmap_J1[mapIndex] = 'X'; kmap_K1[mapIndex] = '1'; }
            if (Q1 === 1 && NextQ1 === 1) { kmap_J1[mapIndex] = 'X'; kmap_K1[mapIndex] = '0'; }
            
            // 處理 Q0 的 JK 激勵表
            if (Q0 === 0 && NextQ0 === 0) { kmap_J0[mapIndex] = '0'; kmap_K0[mapIndex] = 'X'; }
            if (Q0 === 0 && NextQ0 === 1) { kmap_J0[mapIndex] = '1'; kmap_K0[mapIndex] = 'X'; }
            if (Q0 === 1 && NextQ0 === 0) { kmap_J0[mapIndex] = 'X'; kmap_K0[mapIndex] = '1'; }
            if (Q0 === 1 && NextQ0 === 1) { kmap_J0[mapIndex] = 'X'; kmap_K0[mapIndex] = '0'; }
        }
    });

    // 取得化簡方程式 (使用基礎字串呈現)
    let eqHTML = `<table class="table table-bordered text-center align-middle">
                    <thead class="table-light"><tr><th>Flip-Flop</th><th>Input</th><th>Equation (Simplified)</th></tr></thead><tbody>`;
    let eqs = {};

    if (ffType === "D") {
        eqs.D1 = simplifyThreeVar(kmap_D1); eqs.D0 = simplifyThreeVar(kmap_D0);
        eqHTML += `<tr><td rowspan="2">FF for Q1 & Q0</td><td>D1</td><td>D1 = ${eqs.D1}</td></tr>`;
        eqHTML += `<tr><td>D0</td><td>D0 = ${eqs.D0}</td></tr>`;
    } else {
        eqs.J1 = simplifyThreeVar(kmap_J1); eqs.K1 = simplifyThreeVar(kmap_K1);
        eqs.J0 = simplifyThreeVar(kmap_J0); eqs.K0 = simplifyThreeVar(kmap_K0);
        eqHTML += `<tr><td rowspan="2">FF for Q1</td><td>J1</td><td>J1 = ${eqs.J1}</td></tr>`;
        eqHTML += `<tr><td>K1</td><td>K1 = ${eqs.K1}</td></tr>`;
        eqHTML += `<tr><td rowspan="2">FF for Q0</td><td>J0</td><td>J0 = ${eqs.J0}</td></tr>`;
        eqHTML += `<tr><td>K0</td><td>K0 = ${eqs.K0}</td></tr>`;
    }
    
    eqs.Z = simplifyThreeVar(kmap_Z);
    eqHTML += `<tr class="table-primary"><td colspan="2">Output Z (${modelType})</td><td>Z = ${eqs.Z}</td></tr></tbody></table>`;
    
    document.getElementById('equationsContainer').innerHTML = eqHTML;

    // 繪製 K-maps
    let kmapHTML = "";
    if (ffType === "D") {
        kmapHTML += generate3VarKmapHTML("D1", kmap_D1);
        kmapHTML += generate3VarKmapHTML("D0", kmap_D0);
    } else {
        kmapHTML += generate3VarKmapHTML("J1", kmap_J1);
        kmapHTML += generate3VarKmapHTML("K1", kmap_K1);
        kmapHTML += generate3VarKmapHTML("J0", kmap_J0);
        kmapHTML += generate3VarKmapHTML("K0", kmap_K0);
    }
    kmapHTML += generate3VarKmapHTML("Z", kmap_Z);
    document.getElementById('kmapContainer').innerHTML = kmapHTML;

    // 繪製電路圖
    draw2BitCircuit(modelType, ffType, eqs);
});

// 生成 3 變數 K-map 表格
function generate3VarKmapHTML(title, map) {
    return `
        <div class="m-2 text-center" style="font-size: 0.85rem;">
            <div class="fw-bold mb-1">${title}</div>
            <table class="table table-bordered table-sm text-center bg-white shadow-sm" style="width: 140px;">
                <thead class="table-light"><tr><th style="font-size:10px;">Q1Q0\\X</th><th>0</th><th>1</th></tr></thead>
                <tbody>
                    <tr><th>00</th><td>${map[0]}</td><td>${map[1]}</td></tr>
                    <tr><th>01</th><td>${map[2]}</td><td>${map[3]}</td></tr>
                    <tr><th>11</th><td>${map[6]}</td><td>${map[7]}</td></tr>
                    <tr><th>10</th><td>${map[4]}</td><td>${map[5]}</td></tr>
                </tbody>
            </table>
        </div>
    `;
}

// 簡易 3 變數 SOP 化簡器 (實作基礎 Minterm 轉換)
function simplifyThreeVar(map) {
    let ones = [], hasX = false;
    map.forEach((v, i) => { if (v === 1 || v === '1') ones.push(i); if (v === 'X') hasX = true; });
    if (ones.length === 0) return "0";
    if (ones.length === 8 || (hasX && ones.length >= 4)) return "1"; // 簡化處理全滿狀態
    
    // 若無法完美化簡，回傳標準 SOP 格式作為展示
    let terms = ones.map(m => {
        let q1 = (m >> 2) & 1 ? "Q1" : "Q1'";
        let q0 = (m >> 1) & 1 ? "Q0" : "Q0'";
        let x = m & 1 ? "X" : "X'";
        return q1 + q0 + x;
    });
    return terms.join(" + ");
}
// ==========================================
// 動態 2-Bit 順序邏輯電路繪圖引擎 (Combinational Block Approach)
// ==========================================
function draw2BitCircuit(modelType, ffType, eqs) {
    const canvas = document.getElementById('circuitCanvas');
    if (!canvas) return;
    
    // 設定畫布大小
    canvas.width = 850;
    canvas.height = 550;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.lineWidth = 1.5; 
    ctx.font = "14px Arial";
    ctx.textBaseline = "middle";

    // --- 1. 定義主要區塊座標 ---
    const clBoxX = 150, clBoxY = 120, clBoxW = 220, clBoxH = 260;
    const ff1X = 500, ff1Y = 140, ffW = 90, ffH = 120;
    const ff2X = 650, ff2Y = 140;

    // --- 2. 繪製組合邏輯黑盒子 ---
    ctx.strokeStyle = "#333";
    ctx.fillStyle = "#f8f9fa";
    ctx.fillRect(clBoxX, clBoxY, clBoxW, clBoxH);
    ctx.strokeRect(clBoxX, clBoxY, clBoxW, clBoxH);
    
    ctx.fillStyle = "black";
    ctx.font = "bold 16px Arial";
    ctx.fillText("Combinational", clBoxX + 55, clBoxY + 30);
    ctx.fillText("Logic", clBoxX + 85, clBoxY + 50);

    // --- 3. 動態將方程式寫入黑盒子中 (這是連動的關鍵！) ---
    ctx.fillStyle = "blue";
    ctx.font = "14px monospace";
    let textY = clBoxY + 90;
    
    if (ffType === "D") {
        ctx.fillText(`D1 = ${eqs.D1}`, clBoxX + 20, textY); textY += 40;
        ctx.fillText(`D0 = ${eqs.D0}`, clBoxX + 20, textY); textY += 40;
    } else {
        ctx.fillText(`J1 = ${eqs.J1}`, clBoxX + 20, textY); textY += 25;
        ctx.fillText(`K1 = ${eqs.K1}`, clBoxX + 20, textY); textY += 25;
        ctx.fillText(`J0 = ${eqs.J0}`, clBoxX + 20, textY); textY += 25;
        ctx.fillText(`K0 = ${eqs.K0}`, clBoxX + 20, textY); textY += 25;
    }
    
    // Z 方程式
    ctx.fillStyle = "red";
    ctx.fillText(`Z = ${eqs.Z}`, clBoxX + 20, clBoxY + clBoxH - 30);
    ctx.fillStyle = "black";

    // --- 4. 繪製全局輸入線 (X) 與時脈 (CLK) ---
    ctx.fillText("X", 20, clBoxY + 80);
    strokeLine(ctx, 40, clBoxY + 80, clBoxX, clBoxY + 80); // X 進入黑盒子

    ctx.fillText("CLK", 20, 480);
    strokeLine(ctx, 60, 480, 700, 480); // CLK 主線

    // --- 5. 繪製 Flip-Flop Q1 與 Q0 ---
    drawFlipFlop(ctx, ff1X, ff1Y, ffW, ffH, ffType, "1");
    drawFlipFlop(ctx, ff2X, ff2Y, ffW, ffH, ffType, "0");

    // CLK 連線與觸發箭頭 (含實心連接點)
    strokeLine(ctx, ff1X + 45, 480, ff1X + 45, ff1Y + ffH);
    drawConnection(ctx, ff1X + 45, 480);
    drawTriangle(ctx, ff1X + 45, ff1Y + ffH, true);

    strokeLine(ctx, ff2X + 45, 480, ff2X + 45, ff2Y + ffH);
    drawConnection(ctx, ff2X + 45, 480);
    drawTriangle(ctx, ff2X + 45, ff2Y + ffH, true);

    // --- 6. 連接黑盒子與 Flip-Flop ---
    if (ffType === "D") {
        strokeLine(ctx, clBoxX + clBoxW, ff1Y + 40, ff1X, ff1Y + 40); // D1
        strokeLine(ctx, clBoxX + clBoxW, ff2Y + 40, ff2X, ff2Y + 40); // D0
    } else {
        strokeLine(ctx, clBoxX + clBoxW, ff1Y + 30, ff1X, ff1Y + 30); // J1
        strokeLine(ctx, clBoxX + clBoxW, ff1Y + 90, ff1X, ff1Y + 90); // K1
        strokeLine(ctx, clBoxX + clBoxW, ff2Y + 30, ff2X, ff2Y + 30); // J0
        strokeLine(ctx, clBoxX + clBoxW, ff2Y + 90, ff2X, ff2Y + 90); // K0
    }

    // --- 7. Q 輸出與回授線 (回到黑盒子) ---
    // Q1 輸出與回授
    strokeLine(ctx, ff1X + ffW, ff1Y + 30, 800, ff1Y + 30);
    ctx.fillText("Q1", 810, ff1Y + 30);
    drawConnection(ctx, ff1X + ffW + 15, ff1Y + 30);
    
    ctx.strokeStyle = "#198754"; // 綠色線代表回授
    strokeLine(ctx, ff1X + ffW + 15, ff1Y + 30, ff1X + ffW + 15, 60);
    strokeLine(ctx, ff1X + ffW + 15, 60, 100, 60);
    strokeLine(ctx, 100, 60, 100, clBoxY + 120);
    strokeLine(ctx, 100, clBoxY + 120, clBoxX, clBoxY + 120);

    // Q0 輸出與回授
    ctx.strokeStyle = "black";
    strokeLine(ctx, ff2X + ffW, ff2Y + 30, 800, ff2Y + 30);
    ctx.fillText("Q0", 810, ff2Y + 30);
    drawConnection(ctx, ff2X + ffW + 15, ff2Y + 30);

    ctx.strokeStyle = "#0d6efd"; // 藍色線代表回授
    strokeLine(ctx, ff2X + ffW + 15, ff2Y + 30, ff2X + ffW + 15, 40);
    strokeLine(ctx, ff2X + ffW + 15, 40, 80, 40);
    strokeLine(ctx, 80, 40, 80, clBoxY + 160);
    strokeLine(ctx, 80, clBoxY + 160, clBoxX, clBoxY + 160);

    // --- 8. 繪製 Z 輸出 (Mealy / Moore 判斷) ---
    ctx.strokeStyle = "red";
    if (modelType === "Moore") {
        // Moore: Z 僅與 Q 有關，直接從黑盒子拉出
        strokeLine(ctx, clBoxX + clBoxW, clBoxY + clBoxH - 30, 800, clBoxY + clBoxH - 30);
        ctx.fillStyle = "red";
        ctx.fillText("Z", 810, clBoxY + clBoxH - 30);
    } else {
        // Mealy: 為了視覺表現，可以在黑盒子外部畫一個 AND 閘象徵與 X 的結合
        drawAndGate(ctx, 720, clBoxY + clBoxH - 50);
        strokeLine(ctx, clBoxX + clBoxW, clBoxY + clBoxH - 30, 720, clBoxY + clBoxH - 30);
        
        // 從 X 線拉一條線到 AND 閘
        strokeLine(ctx, 60, clBoxY + 80, 60, clBoxY + clBoxH - 40);
        strokeLine(ctx, 60, clBoxY + clBoxH - 40, 720, clBoxY + clBoxH - 40);
        drawConnection(ctx, 60, clBoxY + 80);

        // 如果 Z 方程式有 X'，畫空心白圈代表 NOT
        if (eqs.Z.includes("X'")) {
            drawInverter(ctx, 715, clBoxY + clBoxH - 40);
        }

        strokeLine(ctx, 760, clBoxY + clBoxH - 35, 800, clBoxY + clBoxH - 35);
        ctx.fillStyle = "red";
        ctx.fillText("Z", 810, clBoxY + clBoxH - 35);
    }
}

// 輔助繪製 Flip-Flop 框體
function drawFlipFlop(ctx, x, y, w, h, type, index) {
    ctx.strokeStyle = "purple";
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "purple";
    ctx.fillText(`${type} FF`, x + w/2 - 15, y - 10);
    ctx.fillStyle = "black";
    ctx.fillText(`Q`, x + w - 15, y + 30);
    
    if (type === "D") {
        ctx.fillText(`D`, x + 10, y + 40);
    } else {
        ctx.fillText(`J`, x + 10, y + 30);
        ctx.fillText(`K`, x + 10, y + 90);
    }
}

// 畫直線
function strokeLine(ctx, x1, y1, x2, y2) { 
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); 
}

// 實心黑點 (代表電氣連接)
function drawConnection(ctx, x, y) {
    ctx.save(); ctx.fillStyle = "black"; ctx.beginPath(); 
    ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

// 空心白圈 (代表 NOT 反相)
function drawInverter(ctx, x, y) {
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); 
    ctx.fillStyle = "white"; ctx.fill(); 
    ctx.strokeStyle = "black"; ctx.stroke(); ctx.restore();
}

// 時脈邊緣觸發三角形
function drawTriangle(ctx, x, y, isBottom) {
    ctx.save(); ctx.beginPath();
    if (isBottom) { ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.lineTo(x, y - 10); }
    ctx.closePath(); ctx.stroke(); ctx.restore();
}

// 繪製 AND 閘 (Mealy Z 輸出使用)
function drawAndGate(ctx, x, y) { 
    ctx.save(); ctx.strokeStyle = "black"; ctx.beginPath(); 
    ctx.moveTo(x, y); ctx.lineTo(x + 20, y); 
    ctx.arc(x + 20, y + 15, 15, -Math.PI/2, Math.PI/2); 
    ctx.lineTo(x, y + 30); ctx.closePath(); 
    ctx.stroke(); ctx.fillStyle = "white"; ctx.fill(); ctx.restore(); 
}