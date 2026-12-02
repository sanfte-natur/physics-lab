document.addEventListener('DOMContentLoaded', () => {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    if (currentUser && currentUser.role === 'admin') {
        const nav = document.querySelector('.nav-links');
        if (nav && !nav.querySelector('a[href="admin.html"]')) {
            const adminLink = document.createElement('a');
            adminLink.href = 'admin.html';
            adminLink.innerText = 'АДМИНКА';
            adminLink.style.color = 'var(--accent-color)';
            nav.appendChild(adminLink);
        }
    }
});