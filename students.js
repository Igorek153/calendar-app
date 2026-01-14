// ================== ДАННЫЕ ==================
let students = JSON.parse(localStorage.getItem('students')) || [];
let lessons = JSON.parse(localStorage.getItem('lessons')) || [];
let editingStudentId = null;

// ================== ЭЛЕМЕНТЫ DOM ==================
const studentsList = document.getElementById('studentsList');
const studentName = document.getElementById('studentName');
const studentPrice = document.getElementById('studentPrice');
const studentColor = document.getElementById('studentColor');
const addStudentBtn = document.getElementById('addStudentBtn');

// ================== СОХРАНЕНИЕ ==================
function save() {
    localStorage.setItem('students', JSON.stringify(students));
    localStorage.setItem('lessons', JSON.stringify(lessons));
}

// ================== РЕНДЕР ==================
function renderStudents() {
    studentsList.innerHTML = '';
    students.forEach(s => {
        const li = document.createElement('li');
        li.className = 'student-item';

        li.innerHTML = `
            <div class="student-info">
                <div class="student-color" style="background:${s.color}"></div>
                <div>
                    <div class="student-name">${s.name}</div>
                    <div class="student-price">₴${s.price}</div>
                </div>
            </div>
            <div class="student-actions">
                <button onclick="editStudent(${s.id})">✏️</button>
                <button onclick="deleteStudent(${s.id})">❌</button>
            </div>
        `;

        studentsList.appendChild(li);
    });
}

// ================== ДОБАВИТЬ / ОБНОВИТЬ ==================
function addStudent() {
    const name = studentName.value.trim();
    const price = +studentPrice.value;
    const color = studentColor.value;

    if (!name || !price) return;

    if (editingStudentId !== null) {
        const s = students.find(s => s.id === editingStudentId);
        s.name = name;
        s.price = price;
        s.color = color;
        editingStudentId = null;
    } else {
        students.push({ id: Date.now(), name, price, color });
    }

    studentName.value = '';
    studentPrice.value = '';

    save();
    renderStudents();
}

// ================== РЕДАКТИРОВАТЬ ==================
function editStudent(id) {
    const s = students.find(s => s.id === id);
    if (!s) return;

    studentName.value = s.name;
    studentPrice.value = s.price;
    studentColor.value = s.color;
    editingStudentId = id;
}

// ================== УДАЛИТЬ ==================
function deleteStudent(id) {
    // Удаляем студента
    students = students.filter(s => s.id !== id);

    // Удаляем все уроки этого студента
    lessons = lessons.filter(l => l.studentId !== id);

    save();
    renderStudents();
}

// ================== ИНИЦИАЛИЗАЦИЯ ==================
addStudentBtn.addEventListener('click', addStudent);
renderStudents();
