document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const rawId = urlParams.get('id') || '01';
    const expId = String(rawId).padStart(2, '0');

    const titleEl = document.getElementById('expTitle');
    const controlsContainer = document.getElementById('controlsContainer');
    const resultsContainer = document.getElementById('resultsContainer');
    const canvas = document.getElementById('simCanvas');
    const ctx = canvas.getContext('2d');
    const startBtn = document.getElementById('startBtn');
    const saveBtn = document.getElementById('saveBtn');

    setTimeout(() => {
        if (canvas && canvas.parentElement) {
            canvas.width = canvas.parentElement.clientWidth;
            canvas.height = canvas.parentElement.clientHeight;
            if (currentExp && currentExp.init) currentExp.init();
        }
    }, 100);

    let animationId = null;
    let isAnimating = false;

    const experiments = {
        '01': {
            title: 'Математический маятник',
            controls: [
                { id: 'L', label: 'Длина нити (м)', min: 0.5, max: 3, step: 0.1, value: 2 },
                { id: 'angle', label: 'Угол (град)', min: 5, max: 45, step: 1, value: 15 }
            ],
            init: () => { stopAnim(); drawPendulum(2, 15); updatePendulumResults(2); },
            onUpdate: () => {
                stopAnim();
                const L = parseFloat(document.getElementById('L').value);
                const angle = parseFloat(document.getElementById('angle').value);
                document.getElementById('L-val').innerText = L.toFixed(1) + ' м';
                document.getElementById('angle-val').innerText = angle + '°';
                drawPendulum(L, angle);
                updatePendulumResults(L);
            },
            start: () => {
                const L = parseFloat(document.getElementById('L').value);
                const angle = parseFloat(document.getElementById('angle').value);
                animatePendulum(L, angle);
            }
        },
        '02': {
            title: 'Свободное падение',
            controls: [ { id: 'h', label: 'Высота (м)', min: 1, max: 100, step: 1, value: 10 } ],
            init: () => { stopAnim(); drawFall(10); updateFallResults(10); },
            onUpdate: () => {
                stopAnim();
                const h = parseFloat(document.getElementById('h').value);
                document.getElementById('h-val').innerText = h + ' м';
                drawFall(h);
                updateFallResults(h);
            },
            start: () => {
                const h = parseFloat(document.getElementById('h').value);
                animateFall(h);
            }
        },
        '03': {
            title: 'Наклонная плоскость',
            controls: [ { id: 'angle', label: 'Угол наклона (град)', min: 5, max: 60, step: 1, value: 30 } ],
            init: () => { stopAnim(); drawIncline(30); updateInclineResults(30); },
            onUpdate: () => {
                stopAnim();
                const angle = parseFloat(document.getElementById('angle').value);
                document.getElementById('angle-val').innerText = angle + '°';
                drawIncline(angle);
                updateInclineResults(angle);
            },
            start: () => {
                const angle = parseFloat(document.getElementById('angle').value);
                animateIncline(angle);
            }
        },
        '04': {
            title: 'Закон Ома',
            controls: [
                { id: 'U', label: 'Напряжение (В)', min: 1, max: 24, step: 1, value: 12 },
                { id: 'R', label: 'Сопротивление (Ом)', min: 1, max: 10, step: 1, value: 4 }
            ],
            init: () => { stopAnim(); drawCircuit(12, 4); updateOhmResults(12, 4); },
            onUpdate: () => {
                stopAnim();
                const U = parseFloat(document.getElementById('U').value);
                const R = parseFloat(document.getElementById('R').value);
                document.getElementById('U-val').innerText = U + ' В';
                document.getElementById('R-val').innerText = R + ' Ом';
                drawCircuit(U, R);
                updateOhmResults(U, R);
            },
            start: () => {
                const U = parseFloat(document.getElementById('U').value);
                const R = parseFloat(document.getElementById('R').value);
                animateCircuit(U, R);
            }
        },
        '05': {
            title: 'Колебательный контур',
            controls: [
                { id: 'L', label: 'Индуктивность (Гн)', min: 0.1, max: 2, step: 0.1, value: 1 },
                { id: 'C', label: 'Ёмкость (мкФ)', min: 1, max: 10, step: 1, value: 5 }
            ],
            init: () => { stopAnim(); drawOscillator(1, 5); updateOscillatorResults(1, 5); },
            onUpdate: () => {
                stopAnim();
                const L = parseFloat(document.getElementById('L').value);
                const C = parseFloat(document.getElementById('C').value);
                document.getElementById('L-val').innerText = L.toFixed(1) + ' Гн';
                document.getElementById('C-val').innerText = C + ' мкФ';
                drawOscillator(L, C);
                updateOscillatorResults(L, C);
            },
            start: () => {
                const L = parseFloat(document.getElementById('L').value);
                const C = parseFloat(document.getElementById('C').value);
                animateOscillator(L, C);
            }
        },
        '06': {
            title: 'Преломление света',
            controls: [ { id: 'angle', label: 'Угол падения (град)', min: 5, max: 80, step: 1, value: 30 } ],
            init: () => { stopAnim(); drawRefraction(30); updateRefractionResults(30); },
            onUpdate: () => {
                stopAnim();
                const angle = parseFloat(document.getElementById('angle').value);
                document.getElementById('angle-val').innerText = angle + '°';
                drawRefraction(angle);
                updateRefractionResults(angle);
            },
            start: () => {
                const angle = parseFloat(document.getElementById('angle').value);
                animateRefraction(angle);
            }
        }
    };

    const currentExp = experiments[expId];

    if (currentExp) {
        titleEl.innerText = currentExp.title;

        currentExp.controls.forEach(ctrl => {
            const group = document.createElement('div');
            group.className = 'control-group';
            group.innerHTML = `
                <label>${ctrl.label}</label>
                <input type="range" id="${ctrl.id}" min="${ctrl.min}" max="${ctrl.max}" step="${ctrl.step}" value="${ctrl.value}">
                <span id="${ctrl.id}-val">${ctrl.value}</span>
            `;
            controlsContainer.appendChild(group);
            const input = group.querySelector('input');
            input.addEventListener('input', currentExp.onUpdate);
        });

        startBtn.addEventListener('click', () => {
            if (isAnimating) {
                stopAnim();
                startBtn.innerText = 'ЗАПУСТИТЬ';
                startBtn.style.background = '';
                startBtn.style.color = '';
            } else {
                localStorage.setItem(`exp_${expId}_passed`, 'true');
                currentExp.start();
                startBtn.innerText = 'ОСТАНОВИТЬ';
                startBtn.style.background = 'var(--accent-color)';
                startBtn.style.color = '#fff';
            }
        });

        if (saveBtn) {
            saveBtn.addEventListener('click', async () => {
                let paramsObj = {};
                currentExp.controls.forEach(ctrl => {
                    const val = document.getElementById(ctrl.id).value;
                    paramsObj[ctrl.label] = val;
                });

                let resultsObj = {};
                const resultBoxes = resultsContainer.querySelectorAll('.result-box');
                resultBoxes.forEach(box => {
                    const label = box.querySelector('span').innerText;
                    const value = box.querySelector('strong').innerText;
                    resultsObj[label] = value;
                });

                const token = localStorage.getItem('token');

                try {
                    const response = await fetch('https://physics-lab-production-0ca095a5.up.railway.app/api/results', {
                        method: 'POST',
                        headers: { 
                            'Content-Type': 'application/json',
                            'Authorization': 'Bearer ' + token
                        },
                        body: JSON.stringify({
                            experiment_id: parseInt(expId),
                            params: paramsObj,
                            result_data: resultsObj
                        })
                    });

                    if (response.ok) {
                        saveBtn.innerText = 'СОХРАНЕНО ✓';
                        saveBtn.style.background = '#10b981';
                        saveBtn.style.color = '#fff';
                        localStorage.setItem(`exp_${expId}_passed`, 'true');
                    } else {
                        alert('Ошибка сохранения на сервере');
                    }
                } catch (error) {
                    console.error(error);
                    alert('Нет связи с сервером. Проверьте npm start.');
                }

                setTimeout(() => {
                    saveBtn.innerText = 'СОХРАНИТЬ В АРХИВ';
                    saveBtn.style.background = '';
                    saveBtn.style.color = '';
                }, 2000);
            });
        }

        setTimeout(() => currentExp.init(), 100);
    }

    function stopAnim() {
        if (animationId) cancelAnimationFrame(animationId);
        isAnimating = false;
        animationId = null;
    }

    function drawPendulum(L, angleDeg, time = 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const originX = canvas.width / 2;
        const originY = 50;
        const length = L * 100;
        let currentAngle = angleDeg;
        if (time > 0) {
            const T = 2 * Math.PI * Math.sqrt(L / 9.81);
            currentAngle = angleDeg * Math.cos(2 * Math.PI * time / T);
        }
        const angleRad = currentAngle * (Math.PI / 180);
        const bobX = originX + length * Math.sin(angleRad);
        const bobY = originY + length * Math.cos(angleRad);

        ctx.fillStyle = '#111';
        ctx.fillRect(originX - 50, originY - 5, 100, 5);
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(bobX, bobY);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bobX, bobY, 20, 0, Math.PI * 2);
        ctx.fillStyle = '#ff3300';
        ctx.fill();
    }

    function animatePendulum(L, angle) {
        isAnimating = true;
        const startTime = performance.now();
        function loop(now) {
            if (!isAnimating) return;
            const t = (now - startTime) / 1000;
            drawPendulum(L, angle, t);
            animationId = requestAnimationFrame(loop);
        }
        animationId = requestAnimationFrame(loop);
    }

    function updatePendulumResults(L) {
        const T = 2 * Math.PI * Math.sqrt(L / 9.81);
        resultsContainer.innerHTML = `
            <div class="result-box"><span>Период (T)</span><strong>${T.toFixed(2)} с</strong></div>
            <div class="result-box"><span>Частота (f)</span><strong>${(1/T).toFixed(2)} Гц</strong></div>
        `;
    }


    function drawFall(h, yPos = null) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const groundY = canvas.height - 50;
        const startY = 50;
        ctx.fillStyle = '#111';
        ctx.fillRect(0, groundY, canvas.width, 5);
        let ballY = groundY - 20;
        if (yPos !== null) ballY = yPos;
        ctx.beginPath();
        ctx.arc(canvas.width / 2, ballY, 20, 0, Math.PI * 2);
        ctx.fillStyle = '#ff3300';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(canvas.width / 2 + 50, startY);
        ctx.lineTo(canvas.width / 2 + 50, groundY);
        ctx.strokeStyle = '#111';
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#111';
        ctx.font = '12px monospace';
        ctx.fillText(`h = ${h} м`, canvas.width / 2 + 60, groundY / 2);
    }

    function animateFall(h) {
        isAnimating = true;
        const startTime = performance.now();
        const g = 9.81;
        const tMax = Math.sqrt(2 * h / g);
        const groundY = canvas.height - 70;
        const startY = 50;
        function loop(now) {
            if (!isAnimating) return;
            const t = (now - startTime) / 1000;
            if (t > tMax) {
                drawFall(h, groundY);
                isAnimating = false;
                startBtn.innerText = 'ЗАПУСТИТЬ';
                startBtn.style.background = '';
                startBtn.style.color = '';
                return;
            }
            const currentY = startY + 0.5 * g * t * t * 50;
            drawFall(h, currentY);
            animationId = requestAnimationFrame(loop);
        }
        animationId = requestAnimationFrame(loop);
    }

    function updateFallResults(h) {
        const t = Math.sqrt(2 * h / 9.81);
        resultsContainer.innerHTML = `
            <div class="result-box"><span>Время (t)</span><strong>${t.toFixed(2)} с</strong></div>
            <div class="result-box"><span>Скорость (v)</span><strong>${(9.81 * t).toFixed(2)} м/с</strong></div>
        `;
    }


    function drawIncline(angleDeg, pos = 0.5) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const angleRad = angleDeg * (Math.PI / 180);
        

        const endX = canvas.width - 100; 
        const endY = canvas.height - 100;
        const length = 300;

    
        ctx.beginPath();
        ctx.moveTo(endX, endY); 
        ctx.lineTo(endX - length * Math.cos(angleRad), endY - length * Math.sin(angleRad)); // Верхний левый угол (по гипотенузе)
        ctx.lineTo(endX - length * Math.cos(angleRad), endY);
        ctx.closePath();
        ctx.fillStyle = '#e0e0e0';
        ctx.fill();
        ctx.strokeStyle = '#111';
        ctx.stroke();

   
        const bx = (endX - length * Math.cos(angleRad)) + (pos * length * Math.cos(angleRad));
        const by = (endY - length * Math.sin(angleRad)) + (pos * length * Math.sin(angleRad)) - 15;

        ctx.beginPath();
        ctx.arc(bx, by, 15, 0, Math.PI * 2);
        ctx.fillStyle = '#ff3300';
        ctx.fill();
    }

    function animateIncline(angleDeg) {
        isAnimating = true;
        const startTime = performance.now();
        const duration = 2000;
        function loop(now) {
            if (!isAnimating) return;
            const progress = Math.min((now - startTime) / duration, 1);
            drawIncline(angleDeg, progress);
            if (progress < 1) {
                animationId = requestAnimationFrame(loop);
            } else {
                isAnimating = false;
                startBtn.innerText = 'ЗАПУСТИТЬ';
                startBtn.style.background = '';
                startBtn.style.color = '';
            }
        }
        animationId = requestAnimationFrame(loop);
    }

    function updateInclineResults(angleDeg) {
        const a = 9.81 * Math.sin(angleDeg * Math.PI / 180);
        resultsContainer.innerHTML = `
            <div class="result-box"><span>Ускорение (a)</span><strong>${a.toFixed(2)} м/с²</strong></div>
        `;
    }


    function drawCircuit(U, R, time = 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(canvas.width / 4, canvas.height / 4, canvas.width / 2, canvas.height / 2);
        ctx.stroke();
        ctx.fillStyle = '#111';
        ctx.fillRect(canvas.width / 4 - 10, canvas.height / 2 - 20, 20, 40);
        ctx.fillStyle = '#e0e0e0';
        ctx.fillRect(canvas.width * 3 / 4 - 10, canvas.height / 2 - 20, 20, 40);
        ctx.strokeRect(canvas.width * 3 / 4 - 10, canvas.height / 2 - 20, 20, 40);
        if (time > 0) {
            const I = U / R;
            const speed = I * 50;
            const offset = (time * speed) % 200;
            ctx.fillStyle = '#ff3300';
            for (let i = 0; i < 20; i++) {
                let x, y;
                const pos = (i * 50 + offset) % 200;
                if (pos < 50) { x = canvas.width / 4 + pos * 2; y = canvas.height / 4; }
                else if (pos < 100) { x = canvas.width * 3 / 4; y = canvas.height / 4 + (pos - 50) * 2; }
                else if (pos < 150) { x = canvas.width * 3 / 4 - (pos - 100) * 2; y = canvas.height * 3 / 4; }
                else { x = canvas.width / 4; y = canvas.height * 3 / 4 - (pos - 150) * 2; }
                ctx.beginPath();
                ctx.arc(x, y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.fillStyle = '#111';
        ctx.font = '12px monospace';
        ctx.fillText(`${U} В`, canvas.width / 4 - 30, canvas.height / 2 - 30);
        ctx.fillText(`${R} Ом`, canvas.width * 3 / 4 - 30, canvas.height / 2 - 30);
    }

    function animateCircuit(U, R) {
        isAnimating = true;
        const startTime = performance.now();
        function loop(now) {
            if (!isAnimating) return;
            const t = (now - startTime) / 1000;
            drawCircuit(U, R, t);
            animationId = requestAnimationFrame(loop);
        }
        animationId = requestAnimationFrame(loop);
    }

    function updateOhmResults(U, R) {
        const I = U / R;
        resultsContainer.innerHTML = `
            <div class="result-box"><span>Сила тока (I)</span><strong>${I.toFixed(2)} А</strong></div>
            <div class="result-box"><span>Мощность (P)</span><strong>${(U * I).toFixed(2)} Вт</strong></div>
        `;
    }

  
    function drawOscillator(L, C, time = 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 100, 0, Math.PI * 2);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.rect(cx - 110, cy - 20, 20, 40);
        ctx.fillStyle = '#e0e0e0';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 90, cy - 20);
        ctx.lineTo(cx + 90, cy + 20);
        ctx.moveTo(cx + 110, cy - 20);
        ctx.lineTo(cx + 110, cy + 20);
        ctx.stroke();
        if (time > 0) {
            const T = 2 * Math.PI * Math.sqrt(L * C * 1e-6);
            const phase = (time / T) * Math.PI * 2;
            ctx.beginPath();
            for (let i = 0; i < 360; i++) {
                const angle = (i * Math.PI) / 180;
                const r = 100 + 10 * Math.sin(10 * angle + phase);
                const x = cx + r * Math.cos(angle);
                const y = cy + r * Math.sin(angle);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = '#ff3300';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        ctx.fillStyle = '#111';
        ctx.font = '12px monospace';
        ctx.fillText(`L = ${L} Гн`, cx - 110, cy + 40);
        ctx.fillText(`C = ${C} мкФ`, cx + 90, cy + 40);
    }

    function animateOscillator(L, C) {
        isAnimating = true;
        const startTime = performance.now();
        function loop(now) {
            if (!isAnimating) return;
            const t = (now - startTime) / 1000;
            drawOscillator(L, C, t);
            animationId = requestAnimationFrame(loop);
        }
        animationId = requestAnimationFrame(loop);
    }

    function updateOscillatorResults(L, C) {
        const T = 2 * Math.PI * Math.sqrt(L * C * 1e-6);
        resultsContainer.innerHTML = `
            <div class="result-box"><span>Период (T)</span><strong>${(T * 1000).toFixed(2)} мс</strong></div>
            <div class="result-box"><span>Частота (f)</span><strong>${(1/T).toFixed(0)} Гц</strong></div>
        `;
    }

   
    function drawRefraction(angleDeg, time = 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const angleRad = angleDeg * (Math.PI / 180);
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(canvas.width, cy);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - 200 * Math.sin(angleRad), cy - 200 * Math.cos(angleRad));
        ctx.strokeStyle = '#ff3300';
        ctx.stroke();
        const refractedAngle = Math.asin(Math.sin(angleRad) / 1.33);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 200 * Math.sin(refractedAngle), cy + 200 * Math.cos(refractedAngle));
        ctx.strokeStyle = '#111';
        ctx.stroke();
        ctx.fillStyle = '#111';
        ctx.font = '12px monospace';
        ctx.fillText(`θ1 = ${angleDeg}°`, cx - 150, cy - 30);
        ctx.fillText(`θ2 = ${(refractedAngle * 180 / Math.PI).toFixed(1)}°`, cx + 50, cy - 30);
    }

    function animateRefraction(angleDeg) {
        isAnimating = true;
        const startTime = performance.now();
        const duration = 2000;
        function loop(now) {
            if (!isAnimating) return;
            const progress = Math.min((now - startTime) / duration, 1);
            const currentAngle = angleDeg * Math.sin(progress * Math.PI);
            drawRefraction(currentAngle);
            if (progress < 1) {
                animationId = requestAnimationFrame(loop);
            } else {
                drawRefraction(angleDeg);
                isAnimating = false;
                startBtn.innerText = 'ЗАПУСТИТЬ';
                startBtn.style.background = '';
                startBtn.style.color = '';
            }
        }
        animationId = requestAnimationFrame(loop);
    }

    function updateRefractionResults(angleDeg) {
        const angleRad = angleDeg * (Math.PI / 180);
        const refractedAngle = Math.asin(Math.sin(angleRad) / 1.33) * (180 / Math.PI);
        resultsContainer.innerHTML = `
            <div class="result-box"><span>Угол преломления</span><strong>${refractedAngle.toFixed(1)}°</strong></div>
        `;
    }
});