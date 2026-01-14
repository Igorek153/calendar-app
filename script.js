// ================== CONFIG ==================
const START_HOUR = 8;
const END_HOUR = 22;
const PX_PER_MINUTE = 1;

// ================== STATE ==================
let students = JSON.parse(localStorage.getItem('students')) || [];
let lessons = JSON.parse(localStorage.getItem('lessons')) || [];

let currentWeekStart = getStartOfWeek(new Date());

// ================== DOM ==================
const calendar = document.getElementById('calendar');
const monthLabel = document.getElementById('monthLabel');

const studentSelect = document.getElementById('studentSelect');
const lessonDate = document.getElementById('lessonDate');
const lessonStart = document.getElementById('lessonStart');
const lessonEnd = document.getElementById('lessonEnd');
const regularLesson = document.getElementById('regularLesson');
const addLessonBtn = document.getElementById('addLessonBtn');

const prevWeek = document.getElementById('prevWeek');
const nextWeek = document.getElementById('nextWeek');

// ================== DATE HELPERS ==================
function getStartOfWeek(date) {
    const d = new Date(date);
    const day = d.getDay() || 7;
    d.setDate(d.getDate() - day + 1);
    d.setHours(0, 0, 0, 0);
    return d;
}

function formatDate(date) {
    return date.toLocaleDateString('sv-SE');
}

function formatRange(start) {
    const end = new Date(start);
    end.setDate(end.getDate() + 6);

    const monthName = start.toLocaleString('ru', { month: 'long' });
    const year = start.getFullYear();

    return `${monthName} ${start.getDate()}–${end.getDate()}, ${year}`;
}


// ================== STORAGE ==================
function save() {
    localStorage.setItem('students', JSON.stringify(students));
    localStorage.setItem('lessons', JSON.stringify(lessons));
}

// ================== STUDENTS ==================
function fillStudentsSelect() {
    studentSelect.innerHTML = '<option value="">Ученик</option>';
    students.forEach(s => {
        const o = document.createElement('option');
        o.value = s.id;
        o.textContent = s.name;
        studentSelect.appendChild(o);
    });
}

// ================== TIME ==================
function timeToMin(t) {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
}

// ================== LESSONS ==================
function getLessonsForWeek(weekStart) {
    const result = [];
    const weekDates = [...Array(7)].map((_, i) => {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + i);
        return d;
    });

    lessons.forEach(l => {
        const startDate = new Date(l.date);
        startDate.setHours(0, 0, 0, 0);

        if (l.regular) {
            weekDates.forEach(d => {
                const instanceDate = formatDate(d);
                if (
                    d >= startDate &&
                    d.getDay() === l.weekDay &&
                    (!l.removedDates || !l.removedDates.includes(instanceDate))
                ) {
                    result.push({ ...l, instanceDate });
                }
            });
        } else {
            weekDates.forEach(d => {
                if (formatDate(d) === l.date) {
                    result.push({ ...l, instanceDate: l.date });
                }
            });
        }
    });

    return result;
}

function getLessonsForMonth(year, month) {
    const result = [];
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    lessons.forEach(l => {
        const startDate = new Date(l.date);
        startDate.setHours(0, 0, 0, 0);

        if (l.regular) {
            const d = new Date(firstDay);
            while (d <= lastDay) {
                const instanceDate = formatDate(d);
                if (
                    d >= startDate &&
                    d.getDay() === l.weekDay &&
                    (!l.removedDates || !l.removedDates.includes(instanceDate))
                ) {
                    result.push({ ...l, instanceDate });
                }
                d.setDate(d.getDate() + 1);
            }
        } else {
            const ld = new Date(l.date);
            if (ld.getMonth() === month && ld.getFullYear() === year) {
                result.push({ ...l, instanceDate: l.date });
            }
        }
    });

    return result;
}

// ================== VALIDATION ==================
function hasTimeConflict(date, start, end) {
    const startMin = timeToMin(start);
    const endMin = timeToMin(end);
    const weekLessons = getLessonsForWeek(currentWeekStart);

    return weekLessons.some(l => {
        if (l.instanceDate !== date) return false;
        const lStart = timeToMin(l.start);
        const lEnd = timeToMin(l.end);
        return startMin < lEnd && endMin > lStart;
    });
}

function validateAddLesson() {
    const studentId = studentSelect.value;
    const date = lessonDate.value;
    const start = lessonStart.value;
    const end = lessonEnd.value;

    let disabled = true;
    if (studentId && date && start && end) {
        if (timeToMin(start) < timeToMin(end)) {
            disabled = hasTimeConflict(date, start, end);
        }
    }
    addLessonBtn.disabled = disabled;
}

// ================== ADD LESSON ==================
function addLesson() {
    const studentId = +studentSelect.value;
    const date = lessonDate.value;
    const start = lessonStart.value;
    const end = lessonEnd.value;
    const regular = regularLesson.checked;

    if (!studentId || !date || !start || !end) return;

    lessons.push({
        id: Date.now(),
        studentId,
        date,
        start,
        end,
        regular,
        weekDay: regular ? new Date(date).getDay() : null,
        paidDates: [],
        removedDates: []
    });

    save();
    renderCalendar();
}

// ================== PAID ==================
function togglePaid(id, date) {
    const l = lessons.find(x => x.id === id);
    if (!l) return;
    l.paidDates = l.paidDates || [];
    const i = l.paidDates.indexOf(date);
    i === -1 ? l.paidDates.push(date) : l.paidDates.splice(i, 1);
    save();
    renderCalendar();
}

// ================== RENDER ==================
function renderCalendar() {
    calendar.innerHTML = '';
    monthLabel.textContent = formatRange(currentWeekStart);

    const lessonsWeek = getLessonsForWeek(currentWeekStart);
    calendar.style.gridTemplateColumns = `60px repeat(7, 1fr)`;

    // пустой угол
    calendar.appendChild(document.createElement('div'));

    // заголовки дней недели
    for (let i = 0; i < 7; i++) {
        const d = new Date(currentWeekStart);
        d.setDate(d.getDate() + i);
        const h = document.createElement('div');
        h.className = 'calendar-header';
        h.textContent = `${d.getDate()} ${['Вс','Пн','Вт','Ср','Чт','Пт','Сб'][d.getDay()]}`;
        calendar.appendChild(h);
    }

    // колонка времени
    const timeCol = document.createElement('div');
    timeCol.className = 'time-column';
    for (let h = START_HOUR; h < END_HOUR; h++) {
        const t = document.createElement('div');
        t.className = 'time-label';
        t.textContent = `${h}:00`;
        timeCol.appendChild(t);
    }
    calendar.appendChild(timeCol);

    // колонки дней с уроками
    for (let i = 0; i < 7; i++) {
        const col = document.createElement('div');
        col.className = 'day-column';
        const d = new Date(currentWeekStart);
        d.setDate(d.getDate() + i);
        const dateStr = formatDate(d);

        let daySum = 0;

        lessonsWeek.filter(l => l.instanceDate === dateStr)
            .forEach(l => {
                const student = students.find(s => s.id === l.studentId);
                if (!student) return;

                const div = document.createElement('div');
                div.className = 'lesson';
                div.style.background = student.color;
                div.style.top = `${(timeToMin(l.start) - START_HOUR * 60) * PX_PER_MINUTE}px`;
                div.style.height = `${(timeToMin(l.end) - timeToMin(l.start)) * PX_PER_MINUTE}px`;
                if (l.paidDates?.includes(l.instanceDate)) div.classList.add('paid');

                div.innerHTML = `
                    <div class="lesson-header">
                        <span>${student.name}</span>
                        <button class="delete-lesson-btn">✖</button>
                    </div>
                    <small>${l.start} – ${l.end}</small>
                `;

                // Оплата при клике на весь блок кроме кнопки
                div.addEventListener('click', e => {
                    if (!e.target.classList.contains('delete-lesson-btn')) {
                        togglePaid(l.id, l.instanceDate);
                    }
                });

                // Удаление урока
                div.querySelector('.delete-lesson-btn').onclick = e => {
                    e.stopPropagation();
                    if (!confirm(`Удалить урок ${student.name} ${l.start}–${l.end}?`)) return;

                    if (l.regular) {
                        if (!l.removedDates) l.removedDates = [];
                        l.removedDates.push(l.instanceDate);
                    } else {
                        lessons = lessons.filter(x => x.id !== l.id);
                    }

                    save();
                    renderCalendar();
                };

                col.appendChild(div);
                daySum += student.price;
            });

        // сумма дня
        const sumDiv = document.createElement('div');
        sumDiv.style.position = 'absolute';
        sumDiv.style.top = '0';
        sumDiv.style.left = '0';
        sumDiv.style.right = '0';
        sumDiv.style.textAlign = 'center';
        sumDiv.style.fontWeight = 'bold';
        sumDiv.style.padding = '2px 0';
        sumDiv.style.fontSize = '14px';
        sumDiv.textContent = `₴${daySum}`;
        col.appendChild(sumDiv);

        calendar.appendChild(col);
    }

    // пересчёт финансы за месяц
    calculateFinanceForMonth();
    // проверка кнопки
    validateAddLesson();
}

// ================== FINANCE ==================
function calculateFinanceForMonth() {
    const now = currentWeekStart;
    const year = now.getFullYear();
    const month = now.getMonth();

    let planned = 0;
    let actual = 0;

    const monthLessons = getLessonsForMonth(year, month);

    monthLessons.forEach(l => {
        const student = students.find(s => s.id === l.studentId);
        if (!student) return;

        planned += student.price;
        if (l.paidDates?.includes(l.instanceDate)) actual += student.price;
    });

    document.getElementById('plannedIncome').textContent = planned;
    document.getElementById('actualIncome').textContent = actual;
}

// ================== NAV ==================
prevWeek.onclick = () => {
    currentWeekStart.setDate(currentWeekStart.getDate() - 7);
    renderCalendar();
};

nextWeek.onclick = () => {
    currentWeekStart.setDate(currentWeekStart.getDate() + 7);
    renderCalendar();
};

// ================== EVENTS ==================
[studentSelect, lessonDate, lessonStart, lessonEnd].forEach(el =>
    el.addEventListener('input', validateAddLesson)
);

// ================== INIT ==================
fillStudentsSelect();
renderCalendar();
