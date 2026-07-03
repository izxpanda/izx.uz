const API_URL = "http://localhost:8000";

// Tizimga kirgan foydalanuvchining auth ma'lumotlari
let authHeader = null;
let currentRole = null;
let currentUsername = null;

// Elementlarni tanlab olish
const loginSection = document.getElementById('login-section');
const adminSection = document.getElementById('admin-section');
const userSection = document.getElementById('user-section');

// Yordamchi funksiya: Basic Auth sarlavhasini yaratish
function makeAuthHeader(username, password) {
    return 'Basic ' + btoa(username + ':' + password);
}

// 1. LOGIN TIZIMI
document.getElementById('login-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    const userInp = document.getElementById('username').value.trim();
    const passInp = document.getElementById('password').value;
    const errorMsg = document.getElementById('login-error');
    errorMsg.innerText = "";

    const tempAuth = makeAuthHeader(userInp, passInp);

    try {
        const response = await fetch(`${API_URL}/api/login`, {
            method: 'POST',
            headers: { 'Authorization': tempAuth }
        });

        const data = await response.json();

        if (response.ok) {
            authHeader = tempAuth;
            currentRole = data.role;
            currentUsername = data.username;
            showPanel(data.role);
        } else {
            errorMsg.innerText = data.detail || "Kirishda xatolik yuz berdi!";
        }
    } catch (error) {
        errorMsg.innerText = "Serverga ulanib bo'lmadi. Server yoqilganligini tekshiring!";
    }
});

async function showPanel(role) {
    loginSection.classList.add('hidden');
    if (role === 'admin') {
        adminSection.classList.remove('hidden');
        await updateCategorySelect();
    } else if (role === 'user') {
        userSection.classList.remove('hidden');
        document.getElementById('user-display-name').innerText = currentUsername;
        await renderUserContent();
    }
}

function logout() {
    adminSection.classList.add('hidden');
    userSection.classList.add('hidden');
    loginSection.classList.remove('hidden');
    document.getElementById('login-form').reset();
    document.getElementById('login-error').innerText = "";
    authHeader = null;
    currentRole = null;
    currentUsername = null;
}

// 2. ADMIN FUNKSIYALARI
async function createCategory() {
    const catName = document.getElementById('category-name').value.trim();
    if (!catName) return alert("Bo'lim nomini kiriting!");

    try {
        const response = await fetch(`${API_URL}/api/admin/category`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authHeader
            },
            body: JSON.stringify({ name: catName })
        });

        const data = await response.json();
        if (response.ok) {
            alert(data.message);
            document.getElementById('category-name').value = "";
            await updateCategorySelect();
        } else {
            alert("Xatolik: " + (data.detail || "Bo'lim yaratilmadi"));
        }
    } catch (error) {
        alert("Server bilan aloqa uzildi!");
    }
}

async function updateCategorySelect() {
    const select = document.getElementById('anime-category-select');
    select.innerHTML = "";

    try {
        const response = await fetch(`${API_URL}/api/admin/categories`, {
            method: 'GET',
            headers: { 'Authorization': authHeader }
        });
        const data = await response.json();

        if (response.ok && data.categories) {
            data.categories.forEach(category => {
                let opt = document.createElement('option');
                opt.value = category;
                opt.innerText = category;
                select.appendChild(opt);
            });
        }
    } catch (error) {
        console.error("Kategoriyalarni yuklashda xatolik:", error);
    }
}

async function uploadAnime() {
    const category = document.getElementById('anime-category-select').value;
    const title = document.getElementById('anime-title').value.trim();
    const url = document.getElementById('anime-url').value.trim();

    if (!category || !title || !url) return alert("Barcha maydonlarni to'ldiring!");

    try {
        const response = await fetch(`${API_URL}/api/admin/anime`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authHeader
            },
            body: JSON.stringify({ category, title, url })
        });

        const data = await response.json();
        if (response.ok) {
            alert(data.message);
            document.getElementById('anime-title').value = "";
            document.getElementById('anime-url').value = "";
        } else {
            alert("Xatolik: " + (data.detail || "Yuklab bo'lmadi"));
        }
    } catch (error) {
        alert("Server bilan aloqa uzildi!");
    }
}

// 3. KUZATUVCHI FUNKSIYALARI
async function renderUserContent() {
    const container = document.getElementById('anime-display-container');
    container.innerHTML = "";

    try {
        const response = await fetch(`${API_URL}/api/user/animes`, {
            method: 'GET',
            headers: { 'Authorization': authHeader }
        });
        const animeData = await response.json();

        if (!response.ok || Object.keys(animeData).length === 0) {
            container.innerHTML = "<p>Hozircha hech qanday anime yuklanmagan.</p>";
            return;
        }

        for (const [category, items] of Object.entries(animeData)) {
            let catBlock = document.createElement('div');
            catBlock.className = 'category-block';
            catBlock.innerHTML = `<h3>${category}</h3>`;

            if (items.length === 0) {
                catBlock.innerHTML += `<p style="color:#aaa; font-size:14px;">Bu bo'limda anime yo'q.</p>`;
            }

            items.forEach(anime => {
                let animeItem = document.createElement('div');
                animeItem.className = 'anime-item';
                animeItem.innerHTML = `
                    <span>${anime.title}</span>
                    <a href="${anime.url}" target="_blank">Tomosha qilish ↗</a>
                `;
                catBlock.appendChild(animeItem);
            });

            container.appendChild(catBlock);
        }
    } catch (error) {
        container.innerHTML = "<p>Ma'lumotlarni serverdan yuklashda xatolik!</p>";
    }
}

// 4. ADMIN FOYDALANUVCHI YARATISH
async function createUser() {
    const username = document.getElementById('new-user-username').value.trim();
    const password = document.getElementById('new-user-password').value.trim();
    const confirmPassword = document.getElementById('new-user-password-confirm').value.trim();
    const messageEl = document.getElementById('user-creation-message');

    if (!username || !password || !confirmPassword) {
        showMessage("❌ Barcha maydonlarni to'ldiring!", "#ff6b6b");
        return;
    }
    if (password !== confirmPassword) {
        showMessage("❌ Parollar mos kelmadi!", "#ff6b6b");
        return;
    }
    if (password.length < 4) {
        showMessage("❌ Parol kamida 4 ta belgidan iborat bo'lishi kerak!", "#ff6b6b");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/api/admin/user`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authHeader
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage(`✅ Foydalanuvchi "${username}" muvaffaqiyatli yaratildi!`, "#51cf66");
            document.getElementById('new-user-username').value = "";
            document.getElementById('new-user-password').value = "";
            document.getElementById('new-user-password-confirm').value = "";
        } else {
            showMessage("❌ " + (data.detail || "Xatolik yuz berdi"), "#ff6b6b");
        }
    } catch (error) {
        showMessage("❌ Server bilan aloqa uzildi!", "#ff6b6b");
    }
}

function showMessage(text, color) {
    const messageEl = document.getElementById('user-creation-message');
    messageEl.innerText = text;
    messageEl.style.color = color;
    setTimeout(() => { messageEl.innerText = ""; }, 3000);
}

// 5. QIDIRISH FUNKTSIYASI
async function searchAnime() {
    const searchTerm = document.getElementById('search-input').value.trim();
    const container = document.getElementById('anime-display-container');

    if (!searchTerm) {
        await renderUserContent();
        return;
    }

    try {
        const response = await fetch(`${API_URL}/api/user/search?q=${encodeURIComponent(searchTerm)}`, {
            method: 'GET',
            headers: { 'Authorization': authHeader }
        });
        const data = await response.json();

        container.innerHTML = "";

        if (response.ok && data.results && data.results.length > 0) {
            // Qidiruv natijalarini guruhlash
            const grouped = {};
            data.results.forEach(anime => {
                if (!grouped[anime.category]) grouped[anime.category] = [];
                grouped[anime.category].push(anime);
            });

            for (const [category, items] of Object.entries(grouped)) {
                let catBlock = document.createElement('div');
                catBlock.className = 'category-block';
                catBlock.innerHTML = `<h3>${category}</h3>`;

                items.forEach(anime => {
                    let animeItem = document.createElement('div');
                    animeItem.className = 'anime-item';
                    animeItem.innerHTML = `
                        <span>${anime.title}</span>
                        <a href="${anime.url}" target="_blank">Tomosha qilish ↗</a>
                    `;
                    catBlock.appendChild(animeItem);
                });
                container.appendChild(catBlock);
            }
        } else {
            container.innerHTML = `<p style="text-align:center; color:#aaa;">Qidiruvga mos anime topilmadi.</p>`;
        }
    } catch (error) {
        console.error("Qidiruvda xatolik:", error);
    }
}

// --- Visual effects: particle background + parallax ---
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');
let particles = [];
let w = canvas.width = window.innerWidth;
let h = canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
});

function rand(min, max){ return Math.random() * (max - min) + min }

function createParticles(count = 80){
    particles = [];
    for(let i=0;i<count;i++){
        particles.push({
            x: rand(0,w),
            y: rand(0,h),
            r: rand(0.8,2.8),
            dx: rand(-0.3,0.3),
            dy: rand(-0.3,0.3),
            hue: rand(0,360)
        });
    }
}

function draw(){
    ctx.clearRect(0,0,w,h);
    for(let p of particles){
        p.x += p.dx;
        p.y += p.dy;
        if(p.x < 0) p.x = w;
        if(p.x > w) p.x = 0;
        if(p.y < 0) p.y = h;
        if(p.y > h) p.y = 0;

        ctx.beginPath();
        ctx.fillStyle = `hsla(${p.hue},70%,60%,0.12)`;
        ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
        ctx.fill();
    }

    for(let i=0;i<particles.length;i++){
        for(let j=i+1;j<particles.length;j++){
            let a = particles[i];
            let b = particles[j];
            let dx = a.x - b.x;
            let dy = a.y - b.y;
            let d = Math.sqrt(dx*dx + dy*dy);
            if(d < 110){
                ctx.strokeStyle = `rgba(255,255,255,${(110-d)/400})`;
                ctx.lineWidth = 0.6;
                ctx.beginPath();
                ctx.moveTo(a.x,a.y);
                ctx.lineTo(b.x,b.y);
                ctx.stroke();
            }
        }
    }
    requestAnimationFrame(draw);
}

createParticles();
draw();

window.addEventListener('scroll', ()=>{
    const blocks = document.querySelectorAll('.category-block');
    blocks.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const offset = rect.top / window.innerHeight;
        el.style.transform = `translateY(${Math.min(0, -offset * 30)}px)`;
    });
});