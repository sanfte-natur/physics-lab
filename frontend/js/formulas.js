document.addEventListener('DOMContentLoaded', () => {

    const formulas = [
        'E = mc²', 'F = ma', 'T = 2π√(L/g)', 'PV = nRT', 
        'E = hν', 'v = λf', 'I = U/R', 'A = F/s', 
        'Q = cmΔt', 'p = mv', 'F = G(m1m2/r²)', 'W = Fd'
    ];

    let bg = document.querySelector('.formula-bg');
    if (!bg) {
        bg = document.createElement('div');
        bg.className = 'formula-bg';
        document.body.prepend(bg); 
    }


    for (let i = 0; i < 15; i++) {
        const el = document.createElement('div');
        el.className = 'formula';
        

        el.innerText = formulas[Math.floor(Math.random() * formulas.length)];
        

        const size = Math.floor(Math.random() * 80) + 20;
        el.style.fontSize = size + 'px';
        

        el.style.left = Math.random() * 100 + 'vw';
        el.style.top = Math.random() * 100 + 'vh';
        
      
        const duration = Math.floor(Math.random() * 40) + 20;
        el.style.animation = `floatFormula ${duration}s linear infinite`;
        
   
        el.style.animationDelay = `-${Math.random() * 20}s`;
        

        el.style.opacity = Math.random() * 0.2 + 0.05;

        bg.appendChild(el);
    }
});