// ===== Utility =====
function getCurrentUser() {
    return JSON.parse(localStorage.getItem('currentUser'));
}

function getUsers() {
    return JSON.parse(localStorage.getItem('users')) || [];
}

function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

// Đảm bảo user có cấu trúc cần thiết
function ensureUserStructure(user) {
    if (!user.albums) user.albums = {};               // { albumId: [imgData, ...] }
    if (!user.imagesInfo) user.imagesInfo = {};       // { albumId: [infoObj, ...] }
}

// ===== Render gallery theo album =====
function renderGallery() {
    const galleryContainer = document.getElementById('galleryContainer');
    if (!galleryContainer) return;
    galleryContainer.innerHTML = "";

    const currentUser = getCurrentUser();
    if (!currentUser) return;

    const users = getUsers();
    const user = users.find(u => u.username === currentUser.username);
    if (!user) return;

    ensureUserStructure(user);

    Object.keys(user.albums).forEach(albumId => {
        const albumDiv = document.createElement('div');
        albumDiv.className = 'album';
        albumDiv.id = albumId;

        const title = document.createElement('h3');
        title.textContent = albumId;
        title.style.textTransform = "capitalize";
        albumDiv.appendChild(title);

        const grid = document.createElement('div');
        grid.className = 'album-grid';
        grid.style.display = "flex";
        grid.style.flexWrap = "wrap";
        grid.style.gap = "10px";

        const imgs = user.albums[albumId] || [];

        if (imgs.length === 0) {
            const emptyMsg = document.createElement('p');
            emptyMsg.textContent = "Album trống";
            emptyMsg.style.fontStyle = "italic";
            emptyMsg.style.color = "#666";
            grid.appendChild(emptyMsg);
        } else {
            imgs.forEach((imgData, index) => {
                const imgBox = document.createElement('div');
                imgBox.style.textAlign = 'center';

                const img = document.createElement('img');
                img.src = imgData;
                img.dataset.album = albumId;
                img.dataset.index = index;
                img.style.cursor = 'pointer';
                img.style.maxWidth = '150px';
                img.style.border = '1px solid #aaa';
                img.style.borderRadius = '5px';
                img.classList.add('gallery-img');

                const info = (user.imagesInfo && user.imagesInfo[albumId]) ? user.imagesInfo[albumId][index] : null;
                const infoDiv = document.createElement('div');
                infoDiv.className = 'imgInfo';
                infoDiv.style.fontSize = '12px';
                infoDiv.style.marginTop = '5px';
                infoDiv.innerHTML = `<strong>${info?.name || ''}</strong><br>${info?.desc || ''}<br>${info?.date || ''}`;

                imgBox.appendChild(img);
                imgBox.appendChild(infoDiv);
                grid.appendChild(imgBox);

                // Double click -> edit popup
                img.addEventListener('dblclick', () => {
                    const editDiv = document.getElementById('editpic');
                    if (!editDiv) return;
                    editDiv.style.display = 'flex';
                    const preview = document.getElementById('editPreview');
                    if (preview) preview.src = imgData;

                    document.getElementById('picName').value = info?.name || '';
                    document.getElementById('picDesc').value = info?.desc || '';
                    document.getElementById('picDate').value = info?.date || '';

                    const form = document.getElementById('editForm');
                    form.dataset.album = albumId;
                    form.dataset.index = index;
                });

                // Click -> chọn/bo chọn
                img.addEventListener('click', () => {
                    img.classList.toggle('selected');
                });
            });
        }

        albumDiv.appendChild(grid);
        galleryContainer.appendChild(albumDiv);
    });
}
// ===== Tạo album =====
document.getElementById('btn-cre-div').addEventListener('click', () => {
    const albumName = prompt('Nhập tên album:');
    if (!albumName) return;

    const albumId = albumName.replace(/\s+/g, '-').toLowerCase();
    const currentUser = getCurrentUser();
    if (!currentUser) return alert('Chưa đăng nhập!');

    const users = getUsers();
    const userIndex = users.findIndex(u => u.username === currentUser.username);
    if (userIndex === -1) return alert('User không tồn tại!');

    ensureUserStructure(users[userIndex]);

    if (users[userIndex].albums[albumId]) {
        return alert('Album đã tồn tại!');
    }

    users[userIndex].albums[albumId] = [];
    users[userIndex].imagesInfo[albumId] = [];
    saveUsers(users);
    alert('Đã tạo album!');
    renderGallery();
});

// ===== Thêm ảnh vào album =====
function addImageToUser(file) {
    const reader = new FileReader();
    reader.onload = e => {
        const imgData = e.target.result;

        const users = getUsers();
        const currentUser = getCurrentUser();
        if (!currentUser) return alert('Chưa đăng nhập!');

        const userIndex = users.findIndex(u => u.username === currentUser.username);
        if (userIndex === -1) return alert('User không tồn tại!');

        ensureUserStructure(users[userIndex]);

        // Lấy danh sách album để người dùng chọn
        const albumList = Object.keys(users[userIndex].albums);
        let albumChoice = '';

        if (albumList.length === 0) {
            albumChoice = 'default';
            users[userIndex].albums[albumChoice] = [];
            users[userIndex].imagesInfo[albumChoice] = [];
        } else if (albumList.length === 1) {
            // Nếu chỉ có 1 album thì auto dùng album đó (tránh prompt thừa)
            albumChoice = albumList[0];
        } else {
            // Nếu có nhiều album thì hỏi người dùng chọn ID
            albumChoice = prompt('Nhập ID album muốn lưu ảnh:\n' + albumList.join('\n'));
            if (!albumChoice || !albumList.includes(albumChoice)) {
                alert('Album không hợp lệ hoặc bỏ trống. Ảnh sẽ lưu vào album mặc định.');
                albumChoice = 'default';
                if (!users[userIndex].albums[albumChoice]) {
                    users[userIndex].albums[albumChoice] = [];
                    users[userIndex].imagesInfo[albumChoice] = [];
                }
            }
        }

        // Lưu ảnh và placeholder info
        users[userIndex].albums[albumChoice].push(imgData);
        if (!users[userIndex].imagesInfo[albumChoice]) users[userIndex].imagesInfo[albumChoice] = [];
        users[userIndex].imagesInfo[albumChoice].push({ name: '', desc: '', date: '' });

        saveUsers(users);
        renderGallery();
    };
    reader.readAsDataURL(file);
}

// ===== Upload handlers =====
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('btnUpload');
if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', e => {
        const files = e.target.files;
        if (!files) return;
        for (let file of files) {
            if (file.type && file.type.startsWith('image/')) addImageToUser(file);
        }
        fileInput.value = '';
    });
}

// ===== Edit info ảnh =====
const editForm = document.getElementById('editForm');
if (editForm) {
    editForm.addEventListener('submit', e => {
        e.preventDefault();
        const albumId = editForm.dataset.album;
        const index = parseInt(editForm.dataset.index);
        const currentUser = getCurrentUser();
        if (!currentUser) return alert('Chưa đăng nhập!');

        const users = getUsers();
        const userIndex = users.findIndex(u => u.username === currentUser.username);
        if (userIndex === -1) return alert('User không tồn tại!');

        ensureUserStructure(users[userIndex]);

        if (!albumId || isNaN(index)) return alert('Không xác định ảnh để lưu thông tin!');

        if (!users[userIndex].imagesInfo[albumId]) users[userIndex].imagesInfo[albumId] = [];
        users[userIndex].imagesInfo[albumId][index] = {
            name: document.getElementById('picName').value,
            desc: document.getElementById('picDesc').value,
            date: document.getElementById('picDate').value
        };

        saveUsers(users);
        alert('Đã lưu thông tin ảnh!');
        document.getElementById('editpic').style.display = 'none';
        renderGallery();
    });
}

// Đóng popup edit khi click ra ngoài
const editpic = document.getElementById('editpic');
if (editpic) {
    editpic.addEventListener('click', e => {
        if (e.target.id === 'editpic') {
            editpic.style.display = 'none';
        }
    });
}

// ===== Delete ảnh theo album + index =====
const btnDelete = document.getElementById('btnDelete');
if (btnDelete) {
    btnDelete.addEventListener('click', () => {
        const currentUser = getCurrentUser();
        if (!currentUser) return alert('Chưa đăng nhập!');

        const users = getUsers();
        const userIndex = users.findIndex(u => u.username === currentUser.username);
        if (userIndex === -1) return alert('User không tồn tại!');

        const selectedImgs = Array.from(document.querySelectorAll('img.selected'));
        if (selectedImgs.length === 0) return alert('Chọn ảnh cần xóa!');

        // Group theo album để xóa chính xác (xóa index lớn trước)
        const byAlbum = {};
        selectedImgs.forEach(img => {
            const album = img.dataset.album;
            const idx = parseInt(img.dataset.index);
            if (!byAlbum[album]) byAlbum[album] = [];
            byAlbum[album].push(idx);
        });

        Object.keys(byAlbum).forEach(albumId => {
            const idxs = byAlbum[albumId].sort((a, b) => b - a);
            idxs.forEach(i => {
                if (users[userIndex].albums && users[userIndex].albums[albumId]) {
                    users[userIndex].albums[albumId].splice(i, 1);
                }
                if (users[userIndex].imagesInfo && users[userIndex].imagesInfo[albumId]) {
                    users[userIndex].imagesInfo[albumId].splice(i, 1);
                }
            });
        });

        saveUsers(users);
        renderGallery();
    });
}

// ===== Logout & initial render =====
const logoutBtn = document.getElementById('logout');
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('currentUser');
        window.location.href = 'log/login.html';
    });
}

window.addEventListener('load', renderGallery);
function renderSidebarAlbums() {
    const albumList = document.getElementById('albumList');
    albumList.innerHTML = '';
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    const users = JSON.parse(localStorage.getItem('users')) || [];
    const user = users.find(u => u.username === currentUser.username);
    if (!user || !user.albums) return;

    Object.keys(user.albums).forEach(albumId => {
        const li = document.createElement('li');
        li.textContent = albumId;
        li.style.cursor = 'pointer';
        li.addEventListener('click', () => {
            filterAlbum(albumId);
        });
        albumList.appendChild(li);
    });
}

function filterAlbum(albumId) {
    const galleryContainer = document.getElementById('galleryContainer');
    const albums = galleryContainer.querySelectorAll('.album');
    albums.forEach(album => {
        album.style.display = album.id === albumId ? 'block' : 'none';
    });
}
window.addEventListener('load', () => {
    renderGallery();
    renderSidebarAlbums();
});
users[userIndex].albums[albumId] = [];
users[userIndex].imagesInfo[albumId] = [];
saveUsers(users);
alert('Đã tạo album!');
renderGallery();
renderSidebarAlbums(); // cập nhật sidebar
document.getElementById('gal').addEventListener('click', (e) => {
    e.preventDefault();
    window.location.href="#gallery";
});