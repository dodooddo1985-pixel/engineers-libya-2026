// ============================================================
// الملف: script.js (يدعم الزائر، تسجيل الدخول، إنشاء حساب، تعديل)
// ============================================================

// ----- 1. استيراد مكتبات Firebase (الإصدار 12.16.0) -----
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import { getDatabase, ref, onValue, push, set, remove } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-database.js";
import {
    getAuth,
    signInWithPopup,
    GoogleAuthProvider,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

// ----- 2. إعدادات Firebase - مشروع engineers-libya -----
const firebaseConfig = {
    apiKey: "AIzaSyAsG8lC7zCfTpn3mXc1Rl1yhUVPt9bROBY",
    authDomain: "engineers-libya.firebaseapp.com",
    databaseURL: "https://engineers-libya-default-rtdb.firebaseio.com",
    projectId: "engineers-libya",
    storageBucket: "engineers-libya.firebasestorage.app",
    messagingSenderId: "127064592760",
    appId: "1:127064592760:web:a4eb5d7fcd4da62e2fb88d",
    measurementId: "G-QCLT8669K5"
};

// ----- 3. تهيئة Firebase -----
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

const contactsRef = ref(db, "contacts");

// ----- 4. عناصر DOM -----
// شاشة الدخول
const loginScreen = document.getElementById("loginScreen");
const mainContent = document.getElementById("mainContent");
const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const registerForm = document.getElementById("registerForm");
const registerEmail = document.getElementById("registerEmail");
const registerPassword = document.getElementById("registerPassword");
const googleLoginBtn = document.getElementById("googleLoginBtn");
const guestLoginBtn = document.getElementById("guestLoginBtn");
const loginMessage = document.getElementById("loginMessage");
const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");

// عناصر المستخدم
const userAvatar = document.getElementById("userAvatar");
const userName = document.getElementById("userName");
const userRole = document.getElementById("userRole");
const logoutBtn = document.getElementById("logoutBtn");

// عناصر الإضافة والعرض
const listEl = document.getElementById("list");
const searchInput = document.getElementById("searchInput");
const statsText = document.getElementById("statsText");
const totalCounter = document.getElementById("totalCounter");
const addForm = document.getElementById("addForm");
const formMessage = document.getElementById("formMessage");
const phonesContainer = document.getElementById("phonesContainer");
const submitBtn = document.getElementById("submitBtn");
const addFormContainer = document.getElementById("addFormContainer");

// عناصر التعديل (مودال)
const editModal = document.getElementById("editModal");
const closeModal = document.getElementById("closeModal");
const editForm = document.getElementById("editForm");
const editName = document.getElementById("editName");
const editWorkplace = document.getElementById("editWorkplace");
const editCity = document.getElementById("editCity");
const editCountry = document.getElementById("editCountry");
const editNotes = document.getElementById("editNotes");
const editPhonesContainer = document.getElementById("editPhonesContainer");
const editAddPhoneBtn = document.getElementById("editAddPhoneBtn");
const editMessage = document.getElementById("editMessage");

let allContacts = []; // { key, ...data }
let currentUser = null;
let isGuest = false;
let editingKey = null;

// ----- 5. دوال المصادقة -----

// تسجيل الدخول بالبريد وكلمة المرور
async function loginWithEmail(email, password) {
    try {
        loginMessage.style.color = "#0f6b3a";
        loginMessage.textContent = "جاري تسجيل الدخول...";
        await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
        console.error("خطأ في تسجيل الدخول:", error);
        loginMessage.style.color = "#b91c1c";
        loginMessage.textContent = "❌ " + (error.message || "فشل تسجيل الدخول");
    }
}

// إنشاء حساب جديد
async function registerWithEmail(email, password) {
    try {
        loginMessage.style.color = "#0f6b3a";
        loginMessage.textContent = "جاري إنشاء الحساب...";
        await createUserWithEmailAndPassword(auth, email, password);
    } catch (error) {
        console.error("خطأ في إنشاء الحساب:", error);
        loginMessage.style.color = "#b91c1c";
        loginMessage.textContent = "❌ " + (error.message || "فشل إنشاء الحساب");
    }
}

// تسجيل الدخول بـ Google
async function signInWithGoogle() {
    try {
        loginMessage.style.color = "#0f6b3a";
        loginMessage.textContent = "جاري تسجيل الدخول...";
        await signInWithPopup(auth, provider);
    } catch (error) {
        console.error("خطأ في Google:", error);
        loginMessage.style.color = "#b91c1c";
        loginMessage.textContent = "❌ " + (error.message || "فشل تسجيل الدخول بـ Google");
    }
}

// تسجيل الخروج
async function signOutUser() {
    try {
        await signOut(auth);
        isGuest = false;
    } catch (error) {
        console.error("خطأ في تسجيل الخروج:", error);
        alert("حدث خطأ أثناء تسجيل الخروج.");
    }
}

// ----- 6. مراقبة حالة المصادقة -----
onAuthStateChanged(auth, (user) => {
    if (user) {
        // مستخدم مسجل
        currentUser = user;
        isGuest = false;
        loginScreen.style.display = "none";
        mainContent.style.display = "block";
        userAvatar.src = user.photoURL || "https://ui-avatars.com/api/?name=" + encodeURIComponent(user.displayName || "مستخدم");
        userAvatar.alt = user.displayName || "مستخدم";
        userName.textContent = user.displayName || user.email || "مستخدم";
        userRole.textContent = "(عضو)";
        submitBtn.disabled = false;
        addFormContainer.style.display = "block";
        loadContacts();
    } else if (!isGuest) {
        // غير مسجل وليس زائر
        currentUser = null;
        loginScreen.style.display = "flex";
        mainContent.style.display = "none";
        submitBtn.disabled = true;
        addFormContainer.style.display = "block";
        listEl.innerHTML = "";
        allContacts = [];
        updateStats();
    }
});

// ----- 7. أحداث المصادقة -----
loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = loginEmail.value.trim();
    const password = loginPassword.value.trim();
    if (email && password) {
        loginWithEmail(email, password);
    } else {
        loginMessage.style.color = "#b91c1c";
        loginMessage.textContent = "⚠️ يرجى ملء جميع الحقول";
    }
});

registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = registerEmail.value.trim();
    const password = registerPassword.value.trim();
    if (email && password && password.length >= 6) {
        registerWithEmail(email, password);
    } else {
        loginMessage.style.color = "#b91c1c";
        loginMessage.textContent = "⚠️ تأكد من البريد وكلمة المرور (6 أحرف على الأقل)";
    }
});

googleLoginBtn.addEventListener("click", signInWithGoogle);

guestLoginBtn.addEventListener("click", () => {
    isGuest = true;
    currentUser = null;
    loginScreen.style.display = "none";
    mainContent.style.display = "block";
    userAvatar.src = "https://ui-avatars.com/api/?name=زائر";
    userName.textContent = "زائر";
    userRole.textContent = "(مشاهدة)";
    submitBtn.disabled = true;
    addFormContainer.style.display = "none";
    loadContacts();
});

logoutBtn.addEventListener("click", signOutUser);

// التبديل بين تسجيل الدخول وإنشاء حساب
showRegister.addEventListener("click", () => {
    loginForm.style.display = "none";
    registerForm.style.display = "block";
    loginMessage.textContent = "";
});
showLogin.addEventListener("click", () => {
    loginForm.style.display = "block";
    registerForm.style.display = "none";
    loginMessage.textContent = "";
});

// ----- 8. دوال إدارة الهواتف (الإضافة) -----
document.getElementById("addPhoneBtn").addEventListener("click", () => {
    addPhoneField(phonesContainer, "phone-input");
});

function addPhoneField(container, className) {
    const row = document.createElement("div");
    row.className = "phone-input-row";
    const input = document.createElement("input");
    input.type = "tel";
    input.className = className;
    input.placeholder = "+218 91 234 5678";
    input.required = true;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-phone";
    removeBtn.textContent = "✕";
    removeBtn.style.visibility = "visible";
    removeBtn.onclick = function () {
        if (container.children.length > 1) {
            row.remove();
        } else {
            alert("⚠️ يجب أن يبقى رقم هاتف واحد على الأقل.");
        }
    };

    row.appendChild(input);
    row.appendChild(removeBtn);
    container.appendChild(row);
}

// ----- 9. دوال إدارة الهواتف (التعديل) -----
editAddPhoneBtn.addEventListener("click", () => {
    addPhoneField(editPhonesContainer, "edit-phone-input");
});

function getPhonesFromContainer(container) {
    const inputs = container.querySelectorAll(".phone-input, .edit-phone-input");
    const phones = [];
    inputs.forEach(inp => {
        const val = inp.value.trim();
        if (val) phones.push(val);
    });
    return phones;
}

// ----- 10. دوال العرض والإحصائيات -----
function updateStats(total = allContacts.length, filtered = allContacts.length, keyword = "") {
    totalCounter.innerHTML = `<i class="fas fa-user"></i> ${total} مهندس`;
    if (total === 0) {
        statsText.textContent = "📭 لا يوجد مهندسون مسجلون بعد";
    } else if (filtered === 0) {
        statsText.textContent = `🔍 لا توجد نتائج من أصل ${total}`;
    } else {
        statsText.textContent = keyword === ""
            ? `📇 عرض جميع المهندسين (${filtered})`
            : `🔍 نتيجة البحث: ${filtered} من أصل ${total}`;
    }
}

function renderContacts(filterText = "") {
    const keyword = filterText.trim().toLowerCase();

    const filtered = allContacts.filter(item => {
        const c = item;
        const name = (c.name || "").toLowerCase();
        const workplace = (c.workplace || "").toLowerCase();
        const city = (c.city || "").toLowerCase();
        const country = (c.country || "").toLowerCase();
        const notes = (c.notes || "").toLowerCase();
        return name.includes(keyword) ||
            workplace.includes(keyword) ||
            city.includes(keyword) ||
            country.includes(keyword) ||
            notes.includes(keyword);
    });

    const total = allContacts.length;
    updateStats(total, filtered.length, keyword);

    if (total === 0) {
        listEl.innerHTML = `
            <div class="no-result">
                <i class="fas fa-database"></i>
                <h3>قاعدة البيانات فارغة</h3>
                <p>أضف أول مهندس الآن!</p>
            </div>
        `;
        return;
    }

    if (filtered.length === 0) {
        listEl.innerHTML = `
            <div class="no-result">
                <i class="fas fa-user-slash"></i>
                <h3>لا توجد نتائج</h3>
                <p>جرب كلمة بحث مختلفة</p>
            </div>
        `;
        return;
    }

    let html = "";
    filtered.forEach(item => {
        const c = item;
        const key = c.key;
        const phones = Array.isArray(c.phones) ? c.phones : [];
        let phonesHtml = phones.length === 0
            ? "<span style='color:#999;'>لا يوجد رقم</span>"
            : phones.map(p =>
                `<a href="tel:${String(p).replace(/\s/g, '')}"><i class="fas fa-phone-alt"></i> ${p}</a>`
            ).join("");

        let locationText = "";
        if (c.city && c.country) locationText = `${c.city} - ${c.country}`;
        else if (c.city) locationText = c.city;
        else if (c.country) locationText = c.country;

        const workplaceHtml = c.workplace
            ? `<div class="workplace"><i class="fas fa-briefcase"></i> ${c.workplace}</div>`
            : "";

        // زر التعديل: يظهر فقط للمستخدم المسجل الذي أضاف هذا المهندس (أو للمطور)
        let actionsHtml = "";
        if (currentUser && !isGuest && c.addedBy === currentUser.uid) {
            actionsHtml = `
                <div class="card-actions">
                    <button class="btn-edit" data-key="${key}"><i class="fas fa-edit"></i> تعديل</button>
                    <button class="btn-delete" data-key="${key}"><i class="fas fa-trash"></i> حذف</button>
                </div>
            `;
        } else if (currentUser && !isGuest) {
            actionsHtml = `
                <div class="card-actions">
                    <span style="color:#7a94ab; font-size:12px;"><i class="fas fa-lock"></i> أضافه مستخدم آخر</span>
                </div>
            `;
        }

        html += `
            <div class="card-item">
                <div class="card-info">
                    <div class="name"><i class="fas fa-user-circle"></i> ${c.name || "غير معروف"}</div>
                    ${workplaceHtml}
                    ${locationText ? `<div class="location"><i class="fas fa-map-pin"></i> ${locationText}</div>` : ""}
                    ${c.notes ? `<span class="notes"><i class="fas fa-pen"></i> ${c.notes}</span>` : ""}
                </div>
                <div style="display:flex; flex-direction:column; align-items:flex-end; gap:8px;">
                    <div class="card-phones">${phonesHtml}</div>
                    ${actionsHtml}
                </div>
            </div>
        `;
    });

    listEl.innerHTML = html;

    // ربط أحداث أزرار التعديل والحذف
    document.querySelectorAll(".btn-edit").forEach(btn => {
        btn.addEventListener("click", () => {
            const key = btn.dataset.key;
            openEditModal(key);
        });
    });
    document.querySelectorAll(".btn-delete").forEach(btn => {
        btn.addEventListener("click", () => {
            const key = btn.dataset.key;
            if (confirm("هل أنت متأكد من حذف هذا المهندس؟")) {
                deleteContact(key);
            }
        });
    });
}

// ----- 11. تحميل البيانات من Firebase -----
function loadContacts() {
    onValue(contactsRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            allContacts = Object.keys(data).map(key => ({
                key: key,
                ...data[key]
            }));
        } else {
            allContacts = [];
        }
        renderContacts(searchInput.value);
    });
}

// ----- 12. البحث الفوري -----
searchInput.addEventListener("input", (e) => {
    renderContacts(e.target.value);
});

// ----- 13. إضافة مهندس جديد -----
addForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!currentUser || isGuest) {
        formMessage.style.color = "#b91c1c";
        formMessage.textContent = "⚠️ يجب تسجيل الدخول لإضافة مهندس!";
        return;
    }

    const name = document.getElementById("inputName").value.trim();
    const workplace = document.getElementById("inputWorkplace").value.trim();
    const city = document.getElementById("inputCity").value.trim();
    const country = document.getElementById("inputCountry").value.trim();
    const notes = document.getElementById("inputNotes").value.trim();
    const phones = getPhonesFromContainer(phonesContainer);

    if (!name) {
        formMessage.style.color = "#b91c1c";
        formMessage.textContent = "⚠️ الاسم مطلوب!";
        return;
    }
    if (!workplace) {
        formMessage.style.color = "#b91c1c";
        formMessage.textContent = "⚠️ مكان العمل مطلوب!";
        return;
    }
    if (phones.length === 0) {
        formMessage.style.color = "#b91c1c";
        formMessage.textContent = "⚠️ يجب إدخال رقم هاتف واحد على الأقل!";
        return;
    }

    const newContact = {
        name,
        workplace,
        city,
        country,
        phones,
        notes,
        createdAt: Date.now(),
        addedBy: currentUser.uid
    };

    try {
        await push(contactsRef, newContact);
        // تنظيف النموذج
        document.getElementById("inputName").value = "";
        document.getElementById("inputWorkplace").value = "";
        document.getElementById("inputCity").value = "";
        document.getElementById("inputCountry").value = "";
        document.getElementById("inputNotes").value = "";
        while (phonesContainer.children.length > 1) {
            phonesContainer.lastChild.remove();
        }
        const firstInput = phonesContainer.querySelector(".phone-input");
        if (firstInput) firstInput.value = "";
        formMessage.style.color = "#0f6b3a";
        formMessage.textContent = "✅ تمت إضافة المهندس بنجاح!";
        setTimeout(() => formMessage.textContent = "", 4000);
    } catch (error) {
        console.error(error);
        formMessage.style.color = "#b91c1c";
        formMessage.textContent = "❌ فشل الحفظ: " + (error.message || "خطأ غير معروف");
    }
});

// ----- 14. فتح مودال التعديل -----
function openEditModal(key) {
    const item = allContacts.find(c => c.key === key);
    if (!item) return;
    if (currentUser && item.addedBy !== currentUser.uid) {
        alert("لا يمكنك تعديل هذا المهندس لأنك لم تقم بإضافته.");
        return;
    }

    editingKey = key;
    editName.value = item.name || "";
    editWorkplace.value = item.workplace || "";
    editCity.value = item.city || "";
    editCountry.value = item.country || "";
    editNotes.value = item.notes || "";

    // تنظيف حاويات الهواتف
    while (editPhonesContainer.children.length > 1) {
        editPhonesContainer.lastChild.remove();
    }
    const firstInput = editPhonesContainer.querySelector(".edit-phone-input");
    if (firstInput) firstInput.value = "";
    // إضافة الهواتف الموجودة
    const phones = Array.isArray(item.phones) ? item.phones : [];
    if (phones.length > 0) {
        firstInput.value = phones[0];
        for (let i = 1; i < phones.length; i++) {
            addPhoneField(editPhonesContainer, "edit-phone-input");
            const inputs = editPhonesContainer.querySelectorAll(".edit-phone-input");
            inputs[inputs.length - 1].value = phones[i];
        }
    }

    editMessage.textContent = "";
    editModal.classList.add("active");
}

// ----- 15. إغلاق المودال -----
closeModal.addEventListener("click", () => {
    editModal.classList.remove("active");
});
editModal.addEventListener("click", (e) => {
    if (e.target === editModal) editModal.classList.remove("active");
});

// ----- 16. تعديل البيانات (حفظ التحديث) -----
editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!editingKey) return;

    const name = editName.value.trim();
    const workplace = editWorkplace.value.trim();
    const city = editCity.value.trim();
    const country = editCountry.value.trim();
    const notes = editNotes.value.trim();
    const phones = getPhonesFromContainer(editPhonesContainer);

    if (!name || !workplace || phones.length === 0) {
        editMessage.style.color = "#b91c1c";
        editMessage.textContent = "⚠️ الاسم، مكان العمل، ورقم هاتف واحد على الأقل مطلوبة!";
        return;
    }

    try {
        const itemRef = ref(db, `contacts/${editingKey}`);
        await set(itemRef, {
            name,
            workplace,
            city,
            country,
            phones,
            notes,
            createdAt: Date.now(),
            addedBy: currentUser ? currentUser.uid : "unknown"
        });
        editMessage.style.color = "#0f6b3a";
        editMessage.textContent = "✅ تم تحديث البيانات بنجاح!";
        setTimeout(() => {
            editModal.classList.remove("active");
        }, 1500);
    } catch (error) {
        console.error(error);
        editMessage.style.color = "#b91c1c";
        editMessage.textContent = "❌ فشل التحديث: " + (error.message || "خطأ غير معروف");
    }
});

// ----- 17. حذف مهندس -----
async function deleteContact(key) {
    try {
        await remove(ref(db, `contacts/${key}`));
    } catch (error) {
        console.error(error);
        alert("فشل الحذف: " + error.message);
    }
}

// ----- 18. رسالة تأكيد -----
console.log("✅ مهندسين ليبيا - تم التحميل مع المصادقة والتعديل");