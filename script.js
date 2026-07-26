// ============================================================
// الملف: script.js (محدث لمشروع engineers-libya)
// ============================================================

// ----- 1. استيراد مكتبات Firebase (نفس الإصدار المستخدم في الإعدادات) -----
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import { getDatabase, ref, onValue, push } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-database.js";

// ----- 2. إعدادات Firebase - مشروع engineers-libya (جديدة) -----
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

// ----- 3. تهيئة التطبيق وقاعدة البيانات -----
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const contactsRef = ref(db, "contacts"); // مسار تخزين البيانات (عقدة "contacts")

// ----- 4. عناصر DOM (من ملف index.html) -----
const listEl = document.getElementById("list");
const searchInput = document.getElementById("searchInput");
const statsText = document.getElementById("statsText");
const totalCounter = document.getElementById("totalCounter");
const addForm = document.getElementById("addForm");
const formMessage = document.getElementById("formMessage");
const phonesContainer = document.getElementById("phonesContainer");

let allContacts = []; // مصفوفة لحفظ جميع المهندسين (تحديث لحظي)

// ----- 5. دوال إدارة الهواتف (إضافة / حذف) -----
// زر إضافة رقم هاتف جديد
document.getElementById("addPhoneBtn").addEventListener("click", () => {
    const row = document.createElement("div");
    row.className = "phone-input-row";

    const input = document.createElement("input");
    input.type = "tel";
    input.className = "phone-input";
    input.placeholder = "+218 91 234 5678";
    input.required = true;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-phone";
    removeBtn.textContent = "✕";
    removeBtn.style.visibility = "visible";
    removeBtn.onclick = function () {
        if (phonesContainer.children.length > 1) {
            row.remove();
        } else {
            alert("⚠️ يجب أن يبقى رقم هاتف واحد على الأقل.");
        }
    };

    row.appendChild(input);
    row.appendChild(removeBtn);
    phonesContainer.appendChild(row);
});

// ----- 6. دالة عرض البيانات مع البحث الفوري (Filter) -----
function renderContacts(filterText = "") {
    const keyword = filterText.trim().toLowerCase();

    // تصفية المصفوفة حسب النص المدخل (اسم، مكان عمل، مدينة، دولة، ملاحظات)
    const filtered = allContacts.filter(c => {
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

    // تحديث العداد الكلي
    const total = allContacts.length;
    totalCounter.innerHTML = `<i class="fas fa-user"></i> ${total} مهندس`;

    // حالات خاصة (قاعدة بيانات فارغة / لا نتائج)
    if (total === 0) {
        statsText.textContent = "📭 لا يوجد مهندسون مسجلون بعد";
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
        statsText.textContent = `🔍 لا توجد نتائج من أصل ${total}`;
        listEl.innerHTML = `
            <div class="no-result">
                <i class="fas fa-user-slash"></i>
                <h3>لا توجد نتائج</h3>
                <p>جرب كلمة بحث مختلفة</p>
            </div>
        `;
        return;
    }

    // عرض الإحصائيات
    statsText.textContent = keyword === ""
        ? `📇 عرض جميع المهندسين (${filtered.length})`
        : `🔍 نتيجة البحث: ${filtered.length} من أصل ${total}`;

    // بناء بطاقات المهندسين (HTML)
    let html = "";
    filtered.forEach(c => {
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

        html += `
            <div class="card-item">
                <div class="card-info">
                    <div class="name"><i class="fas fa-user-circle"></i> ${c.name || "غير معروف"}</div>
                    ${workplaceHtml}
                    ${locationText ? `<div class="location"><i class="fas fa-map-pin"></i> ${locationText}</div>` : ""}
                    ${c.notes ? `<span class="notes"><i class="fas fa-pen"></i> ${c.notes}</span>` : ""}
                </div>
                <div class="card-phones">${phonesHtml}</div>
            </div>
        `;
    });

    listEl.innerHTML = html;
}

// ----- 7. الاستماع لقاعدة البيانات (تحديث فوري عند أي تغيير) -----
onValue(contactsRef, (snapshot) => {
    const data = snapshot.val();
    // تحويل الكائن إلى مصفوفة
    allContacts = data ? Object.values(data) : [];
    // إعادة العرض مع تطبيق البحث الحالي
    renderContacts(searchInput.value);
});

// ----- 8. البحث الفوري (أثناء الكتابة) -----
searchInput.addEventListener("input", (e) => {
    renderContacts(e.target.value);
});

// ----- 9. إرسال نموذج الإضافة (حفظ البيانات في Firebase) -----
addForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // قراءة المدخلات
    const name = document.getElementById("inputName").value.trim();
    const workplace = document.getElementById("inputWorkplace").value.trim();
    const city = document.getElementById("inputCity").value.trim();
    const country = document.getElementById("inputCountry").value.trim();
    const notes = document.getElementById("inputNotes").value.trim();

    // جمع أرقام الهواتف من الحقول الديناميكية
    const phoneInputs = document.querySelectorAll(".phone-input");
    const phones = [];
    let valid = true;

    phoneInputs.forEach(inp => {
        const val = inp.value.trim();
        if (val === "") {
            valid = false;
            inp.style.borderColor = "red";   // تنبيه بصري
        } else {
            inp.style.borderColor = "#e2edf7"; // إعادة اللون الطبيعي
            phones.push(val);
        }
    });

    // التحقق من الحقول المطلوبة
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

    // تجهيز الكائن الجديد
    const newContact = {
        name,
        workplace,
        city,
        country,
        phones,
        notes,
        createdAt: Date.now() // إضافة طابع زمني (اختياري)
    };

    try {
        // 💾 حفظ البيانات في Firebase (push ينشئ معرفاً فريداً)
        await push(contactsRef, newContact);

        // ✅ تنظيف النموذج بعد النجاح
        document.getElementById("inputName").value = "";
        document.getElementById("inputWorkplace").value = "";
        document.getElementById("inputCity").value = "";
        document.getElementById("inputCountry").value = "";
        document.getElementById("inputNotes").value = "";

        // إعادة ضبط الهواتف إلى حقل واحد فقط
        while (phonesContainer.children.length > 1) {
            phonesContainer.lastChild.remove();
        }
        const firstInput = phonesContainer.querySelector(".phone-input");
        if (firstInput) firstInput.value = "";

        // رسالة نجاح
        formMessage.style.color = "#0f6b3a";
        formMessage.textContent = "✅ تمت إضافة المهندس بنجاح!";
        setTimeout(() => formMessage.textContent = "", 4000);

    } catch (error) {
        // ❌ معالجة الأخطاء (عرض رسالة واضحة)
        console.error("تفاصيل الخطأ من Firebase:", error);
        formMessage.style.color = "#b91c1c";

        if (error.code === "PERMISSION_DENIED") {
            formMessage.textContent = "❌ خطأ في الصلاحيات: تأكد من ضبط قواعد Firebase على .write: true";
        } else {
            formMessage.textContent = "❌ فشل الحفظ: " + (error.message || "خطأ غير معروف");
        }
    }
});

// ----- 10. رسالة تأكيد في وحدة التحكم (للمطور) -----
console.log("✅ مهندسين ليبيا - تم تحميل script.js (محدث لمشروع engineers-libya)");