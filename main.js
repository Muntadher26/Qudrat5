
// ========== إعدادات عامة ==========
const APP_BRAND = 'قدرات';

// مفاتيح التخزين (موحّدة)
const STORAGE_KEYS = {
    USERS: 'qudrat_users',
    COMPANIES: 'qudrat_companies',
    JOBS: 'qudrat_jobs',
    APPLICATIONS: 'qudrat_applications',
    CONVERSATIONS: 'qudrat_conversations',
    SESSION: 'qudrat_session'
};

// رمز الأدمن (لـ MVP على static). غيّره قبل الإطلاق.
const ADMIN_PIN = '2468';

// طبقة بيانات بسيطة (حالياً localStorage، لاحقاً يمكن استبدالها بـ API بدون كسر الواجهة)
const db = {
    get(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
            console.warn('DB get error', key, e);
            return fallback;
        }
    },
    set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    },
    remove(key) {
        localStorage.removeItem(key);
    }
};

// ترحيل مفاتيح قديمة إن وجدت (wathafni -> qudrat)
function migrateLegacyStorage() {
    const legacyCompanies = localStorage.getItem(STORAGE_KEYS.COMPANIES);
    if (legacyCompanies && !localStorage.getItem(STORAGE_KEYS.COMPANIES)) {
        localStorage.setItem(STORAGE_KEYS.COMPANIES, legacyCompanies);
    }
    const legacyUsers = localStorage.getItem(STORAGE_KEYS.USERS);
    if (legacyUsers && !localStorage.getItem(STORAGE_KEYS.USERS)) {
        localStorage.setItem(STORAGE_KEYS.USERS, legacyUsers);
    }
}

// جلسة بسيطة (لا تعتبر Auth حقيقي)
function getSession() {
    return db.get(STORAGE_KEYS.SESSION, null);
}
function setSession(session) {
    db.set(STORAGE_KEYS.SESSION, session);
}
function clearSession() {
    db.remove(STORAGE_KEYS.SESSION);
}

// أدوات بيانات
function getCompanies() { return db.get(STORAGE_KEYS.COMPANIES, []); }
function saveCompanies(list) { db.set(STORAGE_KEYS.COMPANIES, list); }

function getJobs() { return db.get(STORAGE_KEYS.JOBS, []); }
function saveJobs(list) { db.set(STORAGE_KEYS.JOBS, list); }

function getApplications() { return db.get(STORAGE_KEYS.APPLICATIONS, []); }
function saveApplications(list) { db.set(STORAGE_KEYS.APPLICATIONS, list); }

function getConversations() { return db.get(STORAGE_KEYS.CONVERSATIONS, []); }
function saveConversations(list) { db.set(STORAGE_KEYS.CONVERSATIONS, list); }

// توليد ID بسيط
function uid(prefix='id') {
    return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

// ========== تهيئة النظام ==========
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 قدرات - تم تحميل الصفحة بنجاح');

    // ترحيل بيانات قديمة إن وجدت
    migrateLegacyStorage();
    
    // تهيئة الهيدر الذكي
    initSmartHeader();
    
        
    // تهيئة قائمة الجوال
    setupMobileNav();
// تهيئة البيانات
    initializeData();
    
    // تحميل الشركات إذا كانت الصفحة تحتوي على العنصر
    if (document.getElementById('companiesList')) {
        console.log('🏢 تحميل قائمة الشركات...');
        loadCompanies();
        setupFilterTags();
    }


    // تحميل الوظائف إذا كانت الصفحة تحتوي على العنصر
    if (document.getElementById('jobsList')) {
        console.log('💼 تحميل قائمة الوظائف...');
        loadJobs();
        setupJobFilters();
        setupJobsForms();
    }

    // تهيئة صفحة الأدمن إذا كانت موجودة
    if (document.getElementById('adminPanel') || document.getElementById('pendingJobsList')) {
        initAdminPage();
    }
    
    // إعداد المستمعين للأحداث
    setupEventListeners();
    
    // فحص حالة النظام
    checkSystemStatus();
});

// ========== الهيدر الذكي ==========
function initSmartHeader() {
    const header = document.querySelector('.header');
    if (!header) return;
    
    // جعل الهيدر يتقلص بشكل أكثر وضوحاً
    window.addEventListener('scroll', function() {
        if (window.scrollY > 30) { // قلل من 50 إلى 30
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
    
    // إضافة تأثير للشعار
    const logo = document.querySelector('.logo');
    if (logo) {
        logo.addEventListener('click', function(e) {
            e.preventDefault();
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
}

// ========== إعداد event listeners ==========
function setupEventListeners() {
    // البحث في صفحة الشركات
    const searchInput = document.getElementById('companySearch');
    if (searchInput) {
        searchInput.addEventListener('keyup', function(e) {
            if (e.key === 'Enter') {
                searchCompanies();
            }
        });
    }
    
    // البحث في الصفحة الرئيسية
    document.querySelector('.hero-section .search-box button')?.addEventListener('click', searchCompanies);
    
    // إغلاق النافذة المنبثقة عند النقر خارجها
    const modal = document.getElementById('registerModal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeModal();
            }
        });
        
        // إغلاق النافذة عند الضغط على زر الهروب
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                closeModal();
            }
        });
    }

    // إغلاق نوافذ الوظائف عند النقر خارجها
    ['applyModal','postJobModal','chatModal'].forEach(id => {
        const m = document.getElementById(id);
        if (m) {
            m.addEventListener('click', function(e){
                if (e.target === this) {
                    this.style.display = 'none';
                    document.body.style.overflow = '';
                }
            });
        }
    });

    // إغلاق نوافذ الوظائف عند الضغط على Escape
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const ids = ['applyModal','postJobModal','chatModal'];
            ids.forEach(id => {
                const m = document.getElementById(id);
                if (m && m.style.display === 'flex') {
                    m.style.display = 'none';
                    document.body.style.overflow = '';
                }
            });
        }
    });

    // أزرار التسجيل
    document.querySelectorAll('.btn-primary').forEach(btn => {
        if (btn.textContent.includes('تسجيل كشركة')) {
            btn.addEventListener('click', function() {
                showRegisterModal('company');
            });
        }
    });
    
    document.querySelectorAll('.btn-outline').forEach(btn => {
        if (btn.textContent.includes('تسجيل كمرشح')) {
            btn.addEventListener('click', function() {
                showRegisterModal('candidate');
            });
        }
    });
}

// ========== تهيئة البيانات ==========
function initializeData() {
    // بيانات الشركات الافتراضية
    const defaultCompanies = [
        {
            id: 1,
            name: "تكنو سوفت العراق",
            category: "tech",
            description: "شركة رائدة في مجال تطوير البرمجيات والحلول التقنية في العراق",
            logo: "💻",
            jobs: 12,
            rating: 4.8,
            location: "بغداد",
            established: 2010
        },
        {
            id: 2,
            name: "بنك الرافدين",
            category: "finance",
            description: "أحد أكبر البنوك العراقية يقدم خدمات مصرفية متكاملة",
            logo: "🏦",
            jobs: 24,
            rating: 4.6,
            location: "كافة المحافظات",
            established: 1941
        },
        {
            id: 3,
            name: "شركة نفط الجنوب",
            category: "energy",
            description: "الشركة الرائدة في مجال استخراج وتصنيع النفط والغاز",
            logo: "⛽",
            jobs: 45,
            rating: 4.9,
            location: "البصرة",
            established: 1972
        },
        {
            id: 4,
            name: "مستشفى الكفيل التخصصي",
            category: "health",
            description: "مستشفى متخصص يقدم خدمات طبية متطورة في كافة التخصصات",
            logo: "🏥",
            jobs: 18,
            rating: 4.7,
            location: "كربلاء",
            established: 2003
        },
        {
            id: 5,
            name: "زين العراق",
            category: "tech",
            description: "شركة اتصالات رائدة في العراق تقدم خدمات الجيل الرابع",
            logo: "📱",
            jobs: 32,
            rating: 4.5,
            location: "كافة المحافظات",
            established: 2003
        },
        {
            id: 6,
            name: "مجموعة الناصر",
            category: "finance",
            description: "مجموعة استثمارية متنوعة الأنشطة في القطاع المالي والتجاري",
            logo: "📊",
            jobs: 15,
            rating: 4.4,
            location: "بغداد",
            established: 1998
        },
        {
            id: 7,
            name: "أسياد للإنشاءات",
            category: "construction",
            description: "شركة متخصصة في الإنشاءات والبنية التحتية",
            logo: "🏗️",
            jobs: 22,
            rating: 4.3,
            location: "أربيل",
            established: 2005
        },
        {
            id: 8,
            name: "أكاديمية العراق الرقمية",
            category: "education",
            description: "مؤسسة تعليمية رائدة في مجال التدريب التقني",
            logo: "🎓",
            jobs: 8,
            rating: 4.8,
            location: "بغداد",
            established: 2015
        }
    ];
    
    // حفظ البيانات في localStorage إذا لم تكن موجودة
    if (!localStorage.getItem(STORAGE_KEYS.COMPANIES)) {
        localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify(defaultCompanies));
    }

    // بيانات وظائف افتراضية (MVP)
    const defaultJobs = [
        {
            id: 101,
            companyId: 1,
            companyName: "تكنو سوفت العراق",
            title: "مطور واجهات (React)",
            city: "بغداد",
            jobType: "دوام كامل",
            seniority: "متوسط",
            description: "مطلوب مطور واجهات لديه خبرة في React وNext.js وبناء واجهات حديثة.",
            moderation: "published",
            createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
        },
        {
            id: 102,
            companyId: 2,
            companyName: "بنك الرافدين",
            title: "محاسب",
            city: "بغداد",
            jobType: "دوام كامل",
            seniority: "مبتدئ",
            description: "مطلوب محاسب للعمل ضمن فريق المالية. يفضل معرفة أساسية ببرنامج Excel.",
            moderation: "published",
            createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
        },
        {
            id: 103,
            companyId: 3,
            companyName: "شركة نفط الجنوب",
            title: "مهندس سلامة مهنية (HSE)",
            city: "البصرة",
            jobType: "عقد",
            seniority: "متقدم",
            description: "خبرة في أنظمة السلامة المهنية وإعداد التقارير وإدارة المخاطر في المواقع.",
            moderation: "published",
            createdAt: new Date(Date.now() - 86400000 * 8).toISOString()
        },
        {
            id: 104,
            companyId: 4,
            companyName: "مستشفى الكفيل التخصصي",
            title: "ممرض/ة",
            city: "كربلاء",
            jobType: "دوام كامل",
            seniority: "متوسط",
            description: "مطلوب ممرض/ة بخبرة مناسبة للعمل ضمن فريق التمريض.",
            moderation: "published",
            createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
        },
        {
            id: 105,
            companyId: 1,
            companyName: "تكنو سوفت العراق",
            title: "مصمم UI/UX",
            city: "عن بُعد",
            jobType: "عن بُعد",
            seniority: "متوسط",
            description: "تصميم واجهات وتجربة مستخدم لمنتجات ويب وتطبيقات، مع Portfolio.",
            moderation: "published",
            createdAt: new Date(Date.now() - 86400000 * 1).toISOString()
        }
    ];

    if (!localStorage.getItem(STORAGE_KEYS.JOBS)) {
        localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(defaultJobs));
    }

    if (!localStorage.getItem(STORAGE_KEYS.APPLICATIONS)) {
        localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify([]));
    }

    if (!localStorage.getItem(STORAGE_KEYS.CONVERSATIONS)) {
        localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify([]));
    }
}

// ========== تحميل الشركات ==========
function loadCompanies() {
    const container = document.getElementById('companiesList');
    if (!container) return;
    
    // جلب البيانات من localStorage
    const companies = getCompanies();
    
    // مسح المحتوى القديم
    container.innerHTML = '';
    
    // التحقق من وجود شركات
    if (companies.length === 0) {
        container.innerHTML = `
            <div class="no-results">
                <i class="fas fa-building" style="font-size: 60px; color: #9ca3af; margin-bottom: 20px;"></i>
                <h3 style="color: #6b7280;">لا توجد شركات مسجلة حالياً</h3>
                <p style="color: #9ca3af;">كن أول من يسجل شركته في منصتنا</p>
                <button class="btn btn-primary" onclick="showRegisterModal('company')">
                    <i class="fas fa-building"></i> سجل شركتك الآن
                </button>
            </div>
        `;
        return;
    }
    
    // إنشاء بطاقات الشركات
    companies.forEach(company => {
        const card = document.createElement('div');
        card.className = 'company-card';
        card.dataset.category = company.category;
        
        card.innerHTML = `
            <div class="company-logo">${company.logo}</div>
            <div class="company-info">
                <h3>${company.name}</h3>
                <span class="company-category">${getCategoryName(company.category)}</span>
                <p class="company-description">${company.description}</p>
                <div class="company-stats">
                    <span><i class="fas fa-briefcase"></i> ${company.jobs} وظيفة</span>
                    <span><i class="fas fa-star"></i> ${company.rating}/5</span>
                    <span><i class="fas fa-map-marker-alt"></i> ${company.location}</span>
                </div>
            </div>
            <button class="btn btn-outline btn-block" onclick="viewCompany(${company.id})">
                <i class="fas fa-eye"></i> عرض التفاصيل
            </button>
        `;
        
        container.appendChild(card);
    });
    
    // إضافة تأثيرات عند التمرير
    animateOnScroll();
}

// ========== الحصول على اسم القطاع ==========
function getCategoryName(category) {
    const categories = {
        'tech': 'تقنية المعلومات',
        'finance': 'خدمات مالية',
        'energy': 'طاقة ونفط',
        'health': 'رعاية صحية',
        'construction': 'إنشاءات',
        'education': 'تعليم وتدريب'
    };
    return categories[category] || category;
}

// ========== إعداد أزرار التصفية ==========
function setupFilterTags() {
    const tags = document.querySelectorAll('.filter-tag');
    if (!tags.length) return;
    
    tags.forEach(tag => {
        tag.addEventListener('click', function() {
            // إزالة active من جميع الأزرار
            tags.forEach(t => t.classList.remove('active'));
            
            // إضافة active للزر المضغوط
            this.classList.add('active');
            
            // تصفية الشركات
            const category = this.dataset.category;
            filterCompanies(category);
        });
    });
}

// ========== تصفية الشركات ==========
function filterCompanies(category) {
    const cards = document.querySelectorAll('.company-card');
    
    cards.forEach(card => {
        if (category === 'all' || card.dataset.category === category) {
            card.style.display = 'flex';
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            
            // إضافة تأثير الظهور
            setTimeout(() => {
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, 100);
        } else {
            card.style.display = 'none';
        }
    });
}

// ========== بحث الشركات ==========
function searchCompanies() {
    const searchInput = document.getElementById('companySearch');
    const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';
    
    const cards = document.querySelectorAll('.company-card');
    let resultsFound = 0;
    
    cards.forEach(card => {
        const companyName = card.querySelector('h3').textContent.toLowerCase();
        const companyDesc = card.querySelector('.company-description').textContent.toLowerCase();
        const companyCategory = card.querySelector('.company-category').textContent.toLowerCase();
        
        if (companyName.includes(searchTerm) || 
            companyDesc.includes(searchTerm) || 
            companyCategory.includes(searchTerm)) {
            card.style.display = 'flex';
            card.style.animation = 'fadeIn 0.5s ease';
            resultsFound++;
        } else {
            card.style.display = 'none';
        }
    });
    
    // إظهار رسالة إذا لم توجد نتائج
    if (searchTerm && resultsFound === 0) {
        showNotification('لم يتم العثور على شركات تطابق بحثك', 'info');
    }
}

// ========== عرض تفاصيل الشركة ==========
function viewCompany(id) {
    const companies = getCompanies();
    const company = companies.find(c => c.id === id);
    
    if (company) {
        // إنشاء نافذة تفاصيل الشركة
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.id = 'companyModal';
        modal.style.display = 'flex';
        
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin: 0;"><i class="fas fa-building"></i> ${company.name}</h3>
                    <button onclick="closeCompanyModal()" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #6b7280;">×</button>
                </div>
                
                <div style="text-align: center; margin-bottom: 30px;">
                    <div style="font-size: 70px; margin-bottom: 20px;">${company.logo}</div>
                    <span class="company-category" style="font-size: 16px;">${getCategoryName(company.category)}</span>
                </div>
                
                <div style="background: #f8fafc; padding: 20px; border-radius: 12px; margin-bottom: 20px;">
                    <p style="color: #4b5563; line-height: 1.8; font-size: 16px;">${company.description}</p>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 30px;">
                    <div style="text-align: center; padding: 15px; background: white; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                        <div style="font-size: 24px; color: #3b82f6; margin-bottom: 5px;"><i class="fas fa-briefcase"></i></div>
                        <div style="font-weight: 600; color: #1f2937;">${company.jobs} وظيفة</div>
                    </div>
                    <div style="text-align: center; padding: 15px; background: white; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                        <div style="font-size: 24px; color: #10b981; margin-bottom: 5px;"><i class="fas fa-star"></i></div>
                        <div style="font-weight: 600; color: #1f2937;">${company.rating}/5 تقييم</div>
                    </div>
                    <div style="text-align: center; padding: 15px; background: white; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                        <div style="font-size: 24px; color: #f59e0b; margin-bottom: 5px;"><i class="fas fa-map-marker-alt"></i></div>
                        <div style="font-weight: 600; color: #1f2937;">${company.location}</div>
                    </div>
                </div>
                
                <button class="btn btn-primary btn-block" onclick="applyToCompany(${company.id})">
                    <i class="fas fa-paper-plane"></i> التقدم للوظائف
                </button>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // إغلاق النافذة عند النقر خارجها
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeCompanyModal();
            }
        });
    }
}

function closeCompanyModal() {
    const modal = document.getElementById('companyModal');
    if (modal) {
        modal.remove();
    }
}

function applyToCompany(companyId) {
    showNotification('تم إرسال طلبك بنجاح! ستتصل بك الشركة قريباً', 'success');
    closeCompanyModal();
}

// ========== النافذة المنبثقة للتسجيل ==========
function showRegisterModal(type) {
    const modal = document.getElementById('registerModal');
    if (!modal) return;
    
    modal.style.display = 'flex';
    
    // تبديل التبويب للنوع المحدد
    if (type === 'company') {
        switchTab('company');
    } else {
        switchTab('candidate');
    }
    
    // إضافة تأثير التركيز على أول حقل
    setTimeout(() => {
        const firstInput = modal.querySelector('input');
        if (firstInput) {
            firstInput.focus();
        }
    }, 300);
}

function closeModal() {
    const modal = document.getElementById('registerModal');
    if (modal) {
        modal.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => {
            modal.style.display = 'none';
            modal.style.animation = '';
        }, 300);
    }
}

function switchTab(type) {
    const candidateForm = document.getElementById('candidateForm');
    const companyForm = document.getElementById('companyForm');
    const tabs = document.querySelectorAll('.tab-btn');
    
    if (!candidateForm || !companyForm) return;
    
    // إخفاء جميع النماذج
    candidateForm.style.display = 'none';
    companyForm.style.display = 'none';
    
    // إزالة active من جميع الأزرار
    tabs.forEach(tab => {
        tab.classList.remove('active');
    });
    
    // إظهار النموذج المختار وإضافة active للزر
    if (type === 'candidate') {
        candidateForm.style.display = 'flex';
        tabs[0].classList.add('active');
    } else {
        companyForm.style.display = 'flex';
        tabs[1].classList.add('active');
    }
}

function registerUser(type) {
    let name, email, password;
    
    if (type === 'candidate') {
        name = document.getElementById('candidateName').value.trim();
        email = document.getElementById('candidateEmail').value.trim();
        password = document.getElementById('candidatePassword').value.trim();
    } else {
        name = document.getElementById('companyName').value.trim();
        email = document.getElementById('companyEmail').value.trim();
        password = document.getElementById('companyPassword').value.trim();
    }
    
    // التحقق من المدخلات
    if (!name || !email || !password) {
        showNotification('يرجى ملء جميع الحقول المطلوبة', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'error');
        return;
    }
    
    // محاكاة إرسال البيانات
    const userData = {
        type: type,
        name: name,
        email: email,
        timestamp: new Date().toISOString()
    };
    
    // حفظ في localStorage
    let users = db.get(STORAGE_KEYS.USERS, []);
    users.push(userData);
    db.set(STORAGE_KEYS.USERS, users);

    // حفظ جلسة بسيطة (للاستخدام داخل النماذج)
    setSession({ role: type === 'company' ? 'employer' : 'candidate', name, email });
    
    // عرض رسالة النجاح
    const message = type === 'candidate' 
        ? `تم إنشاء حساب المرشح بنجاح! مرحباً ${name}`
        : `تم إرسال طلب حساب الشركة بنجاح! سنتواصل مع ${name} قريباً`;
    
    showNotification(message, 'success');
    
    // إغلاق النافذة وتنظيف الحقول
    closeModal();
    clearFormFields();
    
    // إذا كانت شركة جديدة، أضفها للقائمة
    if (type === 'company') {
        addNewCompany(name);
    }
}

function clearFormFields() {
    // مسح جميع حقول النماذج
    const inputs = document.querySelectorAll('#candidateForm input, #companyForm input');
    inputs.forEach(input => input.value = '');
}

function addNewCompany(companyName) {
    const companies = getCompanies();
    
    const newCompany = {
        id: companies.length + 1,
        name: companyName,
        category: "tech",
        description: "شركة جديدة مسجلة في منصة قدرات",
        logo: "🏢",
        jobs: Math.floor(Math.random() * 20) + 1,
        rating: (Math.random() * 1 + 4).toFixed(1),
        location: "بغداد",
        established: new Date().getFullYear()
    };
    
    companies.push(newCompany);
    localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify(companies));
    
    // إعادة تحميل القائمة إذا كنا في صفحة الشركات
    if (document.getElementById('companiesList')) {
        loadCompanies();
    }
}

// ========== إشعارات ==========
function showNotification(message, type = 'info') {
    // إزالة أي إشعارات سابقة
    const oldNotification = document.querySelector('.notification');
    if (oldNotification) {
        oldNotification.remove();
    }
    
    // إنشاء الإشعار
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    const icons = {
        'success': 'check-circle',
        'error': 'exclamation-circle',
        'info': 'info-circle',
        'warning': 'exclamation-triangle'
    };
    
    notification.innerHTML = `
        <i class="fas fa-${icons[type] || 'info-circle'}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()" style="background: none; border: none; cursor: pointer; color: inherit;">×</button>
    `;
    
    // إضافة أنماط للإشعار
    const style = document.createElement('style');
    style.textContent = `
        .notification {
            position: fixed;
            top: 100px;
            left: 50%;
            transform: translateX(-50%);
            background: white;
            padding: 16px 24px;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
            display: flex;
            align-items: center;
            gap: 12px;
            z-index: 3000;
            animation: slideDown 0.3s ease;
            max-width: 500px;
            width: 90%;
        }
        
        .notification-success {
            border-right: 4px solid #10b981;
            color: #065f46;
        }
        
        .notification-error {
            border-right: 4px solid #ef4444;
            color: #7f1d1d;
        }
        
        .notification-info {
            border-right: 4px solid #3b82f6;
            color: #1e3a8a;
        }
        
        .notification-warning {
            border-right: 4px solid #f59e0b;
            color: #92400e;
        }
        
        .notification i {
            font-size: 20px;
        }
        
        .notification button {
            margin-right: auto;
            font-size: 20px;
            padding: 0 8px;
        }
        
        @keyframes slideDown {
            from {
                opacity: 0;
                transform: translateX(-50%) translateY(-20px);
            }
            to {
                opacity: 1;
                transform: translateX(-50%) translateY(0);
            }
        }
    `;
    
    document.head.appendChild(style);
    document.body.appendChild(notification);
    
    // إزالة الإشعار تلقائياً بعد 5 ثواني
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// ========== تأثيرات التمرير ==========
function animateOnScroll() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    // تطبيق على جميع البطاقات
    document.querySelectorAll('.company-card').forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });
}

// ========== فحص حالة النظام ==========
function checkSystemStatus() {
    console.log('🔍 فحص حالة النظام:');
    console.log('- المتصفح:', navigator.userAgent);
    console.log('- الشاشة:', window.innerWidth, 'x', window.innerHeight);
    console.log('- اللغة:', navigator.language);
    console.log('- الاتصال:', navigator.onLine ? 'متصل' : 'غير متصل');
    
    // التحقق من دعم localStorage
    if (typeof Storage !== 'undefined') {
        console.log('- localStorage: مدعوم');
    } else {
        console.error('- localStorage: غير مدعوم');
        showNotification('المتصفح لا يدعم حفظ البيانات محلياً', 'warning');
    }
}

// ========== دالات مساعدة ==========
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function getCurrentYear() {
    return new Date().getFullYear();
}

// تحديث السنة في الفوتر
document.addEventListener('DOMContentLoaded', function() {
    const yearElement = document.querySelector('.copyright p');
    if (yearElement) {
        yearElement.innerHTML = yearElement.innerHTML.replace('2024', getCurrentYear());
    }
});


// ========== قائمة الجوال ==========
function setupMobileNav() {
    const toggle = document.getElementById('mobileNavToggle');
    const menu = document.getElementById('mobileNav');
    // تأكد أن قائمة الجوال ليست داخل الهيدر (لتجنب تداخل طبقات z-index)
    if (menu && menu.parentElement && menu.parentElement !== document.body) {
        document.body.appendChild(menu);
    }
    const closeBtn = document.getElementById('closeMenu');
    if (!toggle || !menu) return;

    // إنشاء/جلب الخلفية
    let backdrop = document.querySelector('.mobile-nav-backdrop');
    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'mobile-nav-backdrop';
        document.body.appendChild(backdrop);
    }

    const openMenu = () => {
        menu.classList.add('open');
        backdrop.classList.add('show');
        document.body.style.overflow = 'hidden';
    };

    const closeMenu = () => {
        menu.classList.remove('open');
        backdrop.classList.remove('show');
        document.body.style.overflow = '';
    };

    toggle.addEventListener('click', openMenu);
    closeBtn?.addEventListener('click', closeMenu);
    backdrop.addEventListener('click', closeMenu);

    // إغلاق عند الضغط على Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMenu();
    });

    // إغلاق عند الضغط على أي رابط داخل القائمة
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
}


// ========== وظائف (Jobs) ==========
let currentJobType = 'all';

function loadJobs() {
    const container = document.getElementById('jobsList');
    if (!container) return;

    const jobs = getJobs().filter(j => j.moderation === 'published');

    // تطبيق الفلاتر
    const q = (document.getElementById('jobSearch')?.value || '').trim().toLowerCase();
    const city = document.getElementById('cityFilter')?.value || 'all';
    const seniority = document.getElementById('seniorityFilter')?.value || 'all';

    const filtered = jobs.filter(job => {
        const hay = `${job.title} ${job.companyName} ${job.description}`.toLowerCase();
        const okQ = !q || hay.includes(q);
        const okCity = (city === 'all') || (job.city === city) || (city === 'عن بُعد' && job.city === 'عن بُعد');
        const okSen = (seniority === 'all') || (job.seniority === seniority);
        const okType = (currentJobType === 'all') || (job.jobType === currentJobType);
        return okQ && okCity && okSen && okType;
    });

    container.innerHTML = '';

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="company-card" style="grid-column: 1 / -1; text-align:center;">
                <div style="font-size: 60px; color: #9ca3af; margin-bottom: 16px;">
                    <i class="fas fa-briefcase"></i>
                </div>
                <h3 style="color:#6b7280;">لا توجد وظائف مطابقة حالياً</h3>
                <p style="color:#9ca3af;">جرّب تغيير كلمات البحث أو الفلاتر</p>
            </div>
        `;
        return;
    }

    filtered.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    filtered.forEach(job => {
        container.appendChild(renderJobCard(job));
    });
}

function renderJobCard(job) {
    const card = document.createElement('div');
    card.className = 'company-card';

    const dateLabel = formatRelativeDate(job.createdAt);

    card.innerHTML = `
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px;">
            <div>
                <h3 style="margin-bottom:8px; color:#1e3a8a;">${escapeHtml(job.title)}</h3>
                <div style="color:#6b7280; margin-bottom:8px;">
                    <i class="fas fa-building" style="margin-left:6px;"></i>
                    ${escapeHtml(job.companyName)}
                </div>
            </div>
            <div style="text-align:left; color:#9ca3af; font-size:13px; white-space:nowrap;">
                <i class="fas fa-clock" style="margin-left:6px;"></i>${dateLabel}
            </div>
        </div>

        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:12px;">
            <span class="filter-tag" style="cursor:default;" title="المدينة">
                <i class="fas fa-map-marker-alt" style="margin-left:6px;"></i>${escapeHtml(job.city)}
            </span>
            <span class="filter-tag" style="cursor:default;" title="نوع الدوام">
                <i class="fas fa-briefcase" style="margin-left:6px;"></i>${escapeHtml(job.jobType)}
            </span>
            <span class="filter-tag" style="cursor:default;" title="المستوى">
                <i class="fas fa-signal" style="margin-left:6px;"></i>${escapeHtml(job.seniority)}
            </span>
        </div>

        <p style="color:#374151; margin-top:14px; line-height:1.9;">
            ${escapeHtml(job.description).slice(0, 180)}${job.description.length > 180 ? '...' : ''}
        </p>

        <div style="display:flex; gap:12px; margin-top:18px; flex-wrap:wrap;">
            <button class="btn btn-primary" style="flex:1; min-width: 180px;" onclick="openApplyModal(${job.id})">
                <i class="fas fa-paper-plane"></i>
                قدّم الآن
            </button>
            <button class="btn btn-outline" style="flex:1; min-width: 180px;" onclick="openChatFromJob(${job.id})">
                <i class="fas fa-comments"></i>
                الدردشة
            </button>
        </div>
    `;
    return card;
}

function setupJobFilters() {
    // filter tags for job type
    document.querySelectorAll('.filter-tag[data-jobtype]').forEach(tag => {
        tag.addEventListener('click', () => {
            document.querySelectorAll('.filter-tag[data-jobtype]').forEach(t => t.classList.remove('active'));
            tag.classList.add('active');
            currentJobType = tag.getAttribute('data-jobtype') || 'all';
            loadJobs();
        });
    });

    const citySel = document.getElementById('cityFilter');
    const senSel = document.getElementById('seniorityFilter');
    citySel?.addEventListener('change', loadJobs);
    senSel?.addEventListener('change', loadJobs);
}

function searchJobs() {
    loadJobs();
}

// ========== نماذج الوظائف (نشر/تقديم) ==========
let activeJobIdForApply = null;

function setupJobsForms() {
    const applyForm = document.getElementById('applyForm');
    applyForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        submitApplication();
    });

    const postForm = document.getElementById('postJobForm');
    postForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        submitJobForReview();
    });

    const chatForm = document.getElementById('chatForm');
    chatForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        sendChatMessage();
    });

    // Autofill from session if exists
    const s = getSession();
    if (s?.role === 'candidate') {
        const name = document.getElementById('applyName');
        const email = document.getElementById('applyEmail');
        if (name && !name.value) name.value = s.name || '';
        if (email && !email.value) email.value = s.email || '';
    }
}

function openApplyModal(jobId) {
    activeJobIdForApply = jobId;
    const modal = document.getElementById('applyModal');
    if (!modal) return;

    // Autofill
    const s = getSession();
    if (s?.role === 'candidate') {
        document.getElementById('applyName').value = s.name || '';
        document.getElementById('applyEmail').value = s.email || '';
    }

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeApplyModal() {
    const modal = document.getElementById('applyModal');
    if(modal){modal.style.display='none';}
    document.body.style.overflow = '';
}

function showPostJobModal() {
    const modal = document.getElementById('postJobModal');
    if (!modal) return;

    const s = getSession();
    if (s?.role === 'employer') {
        const cn = document.getElementById('postCompanyName');
        const ce = document.getElementById('postCompanyEmail');
        if (cn && !cn.value) cn.value = s.name || '';
        if (ce && !ce.value) ce.value = s.email || '';
    }

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closePostJobModal() {
    const modal = document.getElementById('postJobModal');
    if(modal){modal.style.display='none';}
    document.body.style.overflow = '';
}

function submitJobForReview() {
    const companyName = document.getElementById('postCompanyName').value.trim();
    const companyEmail = document.getElementById('postCompanyEmail').value.trim().toLowerCase();
    const title = document.getElementById('postJobTitle').value.trim();
    const city = document.getElementById('postJobCity').value;
    const jobType = document.getElementById('postJobType').value;
    const seniority = document.getElementById('postJobSeniority').value;
    const description = document.getElementById('postJobDesc').value.trim();

    if (!companyName || !companyEmail || !title || !city || !jobType || !seniority || !description) {
        showNotification('يرجى ملء جميع الحقول المطلوبة', 'error');
        return;
    }

    // upsert company by email
    const companies = getCompanies();
    let company = companies.find(c => (c.email || '').toLowerCase() === companyEmail);
    if (!company) {
        const nextId = companies.length ? Math.max(...companies.map(c => c.id || 0)) + 1 : 1;
        company = {
            id: nextId,
            name: companyName,
            category: "other",
            description: "شركة مسجلة حديثاً على منصة قدرات",
            logo: "🏢",
            jobs: 0,
            rating: 4.5,
            location: city,
            established: new Date().getFullYear(),
            email: companyEmail
        };
        companies.push(company);
        saveCompanies(companies);
    }

    const jobs = getJobs();
    const nextJobId = jobs.length ? Math.max(...jobs.map(j => j.id || 0)) + 1 : 1000;

    const job = {
        id: nextJobId,
        companyId: company.id,
        companyName: company.name,
        title,
        city,
        jobType,
        seniority,
        description,
        moderation: 'pending_review',
        createdAt: new Date().toISOString()
    };

    jobs.push(job);
    saveJobs(jobs);

    // تحديث عدّاد الوظائف للشركة (للعرض فقط)
    company.jobs = (company.jobs || 0) + 1;
    saveCompanies(companies);

    showNotification('تم إرسال الوظيفة للمراجعة بنجاح ✅', 'success');
    closePostJobModal();

    // تنظيف النموذج
    document.getElementById('postJobForm')?.reset();
}

function submitApplication() {
    if (!activeJobIdForApply) return;

    const name = document.getElementById('applyName').value.trim();
    const email = document.getElementById('applyEmail').value.trim().toLowerCase();
    const phone = document.getElementById('applyPhone').value.trim();
    const note = document.getElementById('applyNote').value.trim();

    if (!name || !email || !phone) {
        showNotification('يرجى ملء جميع الحقول المطلوبة', 'error');
        return;
    }

    const jobs = getJobs();
    const job = jobs.find(j => j.id === activeJobIdForApply && j.moderation === 'published');
    if (!job) {
        showNotification('عذراً، هذه الوظيفة غير متاحة حالياً', 'error');
        closeApplyModal();
        return;
    }

    const apps = getApplications();
    const exists = apps.some(a => a.jobId === job.id && a.email === email);
    if (exists) {
        showNotification('لقد قمت بالتقديم على هذه الوظيفة مسبقاً', 'error');
        closeApplyModal();
        return;
    }

    const application = {
        id: uid('app'),
        jobId: job.id,
        jobTitle: job.title,
        companyName: job.companyName,
        name,
        email,
        phone,
        note,
        status: 'new',
        createdAt: new Date().toISOString()
    };
    apps.push(application);
    saveApplications(apps);

    // حفظ جلسة مرشح للاستخدام لاحقاً
    setSession({ role: 'candidate', name, email });

    showNotification('تم إرسال طلبك بنجاح ✅', 'success');
    closeApplyModal();

    // افتح الدردشة مباشرة
    openChat(job.id, email, name);
}

// ========== الدردشة ==========
let activeConversationId = null;

function openChatFromJob(jobId) {
    // إذا المستخدم قدّم سابقاً نفتح محادثته، وإلا نطلب منه التقديم أولاً (لتقليل السبام)
    const s = getSession();
    const email = (s?.email || '').toLowerCase();
    if (!email) {
        showNotification('للبدء بالدردشة، يرجى التقديم أولاً أو تسجيل كمرشح', 'error');
        return;
    }

    const apps = getApplications();
    const applied = apps.some(a => a.jobId === jobId && a.email === email);
    if (!applied) {
        showNotification('للبدء بالدردشة، يرجى التقديم على الوظيفة أولاً', 'error');
        return;
    }

    openChat(jobId, email, s?.name || '');
}

function openChat(jobId, candidateEmail, candidateName) {
    const modal = document.getElementById('chatModal');
    if (!modal) return;

    const jobs = getJobs();
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;

    const convs = getConversations();
    let conv = convs.find(c => c.jobId === jobId && c.candidateEmail === candidateEmail);

    if (!conv) {
        conv = {
            id: uid('conv'),
            jobId,
            jobTitle: job.title,
            companyName: job.companyName,
            candidateEmail,
            candidateName,
            messages: [],
            createdAt: new Date().toISOString()
        };
        convs.push(conv);
        saveConversations(convs);
    }

    activeConversationId = conv.id;

    const meta = document.getElementById('chatMeta');
    if (meta) {
        meta.textContent = `الوظيفة: ${conv.jobTitle} — الشركة: ${conv.companyName}`;
    }

    renderChatMessages(conv);
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function renderChatMessages(conv) {
    const box = document.getElementById('chatMessages');
    if (!box) return;

    box.innerHTML = '';
    const msgs = conv.messages || [];

    if (msgs.length === 0) {
        box.innerHTML = `<div style="text-align:center;color:#9ca3af;padding:30px 10px;">
            ابدأ المحادثة بكتابة رسالة 👇
        </div>`;
        return;
    }

    msgs.forEach(m => {
        const isMe = m.sender === 'candidate';
        const wrap = document.createElement('div');
        wrap.style.display = 'flex';
        wrap.style.justifyContent = isMe ? 'flex-start' : 'flex-end';
        wrap.style.marginBottom = '10px';

        const bubble = document.createElement('div');
        bubble.style.maxWidth = '80%';
        bubble.style.padding = '10px 12px';
        bubble.style.borderRadius = '14px';
        bubble.style.border = '1px solid #e5e7eb';
        bubble.style.background = '#f8fafc';
        bubble.style.color = '#111827';
        bubble.innerHTML = `<div style="font-size:13px;color:#6b7280;margin-bottom:4px;">${isMe ? 'أنت' : 'الشركة'}</div>
                            <div style="line-height:1.8;">${escapeHtml(m.body)}</div>`;
        wrap.appendChild(bubble);
        box.appendChild(wrap);
    });

    box.scrollTop = box.scrollHeight;
}

function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const text = input?.value.trim();
    if (!text || !activeConversationId) return;

    const convs = getConversations();
    const conv = convs.find(c => c.id === activeConversationId);
    if (!conv) return;

    conv.messages = conv.messages || [];
    conv.messages.push({
        id: uid('msg'),
        sender: 'candidate', // MVP: المرشح فقط يرسل. لاحقاً صاحب الشركة أيضاً.
        body: text,
        createdAt: new Date().toISOString()
    });

    saveConversations(convs);
    input.value = '';
    renderChatMessages(conv);
}

function closeChatModal() {
    const modal = document.getElementById('chatModal');
    if(modal){modal.style.display='none';}
    document.body.style.overflow = '';
}

// ========== الأدمن (مراجعة الوظائف) ==========
function initAdminPage() {
    const panel = document.getElementById('adminPanel');
    const loginCard = document.getElementById('adminLoginCard');
    if (!panel || !loginCard) return;

    const s = getSession();
    const isAdmin = !!(s && s.role === 'admin' && s.isAdmin);

    if (isAdmin) {
        loginCard.style.display = 'none';
        panel.style.display = 'block';
        refreshAdminQueues();
    } else {
        loginCard.style.display = 'block';
        panel.style.display = 'none';
    }
}

function adminLogin() {
    const pin = document.getElementById('adminPin')?.value || '';
    if (pin !== ADMIN_PIN) {
        showNotification('رمز الإدارة غير صحيح', 'error');
        return;
    }
    setSession({ role: 'admin', isAdmin: true, at: new Date().toISOString() });
    showNotification('تم تسجيل الدخول كأدمن ✅', 'success');
    initAdminPage();
}

function adminLogout() {
    clearSession();
    showNotification('تم تسجيل الخروج', 'success');
    initAdminPage();
}

function refreshAdminQueues() {
    renderPendingJobs();
    renderPublishedJobs();
}

function renderPendingJobs() {
    const container = document.getElementById('pendingJobsList');
    if (!container) return;

    const jobs = getJobs().filter(j => j.moderation === 'pending_review');
    container.innerHTML = '';

    if (jobs.length === 0) {
        container.innerHTML = `
            <div class="company-card" style="grid-column: 1 / -1; text-align:center;">
                <div style="font-size: 56px; color:#9ca3af; margin-bottom: 14px;">
                    <i class="fas fa-check-circle"></i>
                </div>
                <h3 style="color:#6b7280;">لا توجد وظائف بانتظار المراجعة</h3>
                <p style="color:#9ca3af;">كل شيء تحت السيطرة ✅</p>
            </div>
        `;
        return;
    }

    jobs.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    jobs.forEach(job => {
        const card = document.createElement('div');
        card.className = 'company-card';
        card.innerHTML = `
            <h3 style="margin-bottom:6px;color:#1e3a8a;">${escapeHtml(job.title)}</h3>
            <div style="color:#6b7280;margin-bottom:10px;">
                <i class="fas fa-building" style="margin-left:6px;"></i>${escapeHtml(job.companyName)}
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
                <span class="filter-tag" style="cursor:default;">
                    <i class="fas fa-map-marker-alt" style="margin-left:6px;"></i>${escapeHtml(job.city)}
                </span>
                <span class="filter-tag" style="cursor:default;">
                    <i class="fas fa-briefcase" style="margin-left:6px;"></i>${escapeHtml(job.jobType)}
                </span>
                <span class="filter-tag" style="cursor:default;">
                    <i class="fas fa-signal" style="margin-left:6px;"></i>${escapeHtml(job.seniority)}
                </span>
            </div>
            <p style="color:#374151; line-height:1.9;">${escapeHtml(job.description).slice(0,200)}${job.description.length>200?'...':''}</p>

            <div style="display:flex;gap:12px;margin-top:16px;flex-wrap:wrap;">
                <button class="btn btn-primary" style="flex:1;min-width:170px;" onclick="approveJob(${job.id})">
                    <i class="fas fa-check"></i>
                    موافقة
                </button>
                <button class="btn btn-outline" style="flex:1;min-width:170px;" onclick="rejectJob(${job.id})">
                    <i class="fas fa-times"></i>
                    رفض
                </button>
            </div>
        `;
        container.appendChild(card);
    });
}

function renderPublishedJobs() {
    const container = document.getElementById('publishedJobsList');
    if (!container) return;

    const jobs = getJobs().filter(j => j.moderation === 'published');
    container.innerHTML = '';

    jobs.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const recent = jobs.slice(0, 12);

    if (recent.length === 0) {
        container.innerHTML = `
            <div class="company-card" style="grid-column: 1 / -1; text-align:center;">
                <h3 style="color:#6b7280;">لا توجد وظائف منشورة بعد</h3>
            </div>
        `;
        return;
    }

    recent.forEach(job => {
        const card = document.createElement('div');
        card.className = 'company-card';
        card.innerHTML = `
            <h3 style="margin-bottom:6px;color:#1e3a8a;">${escapeHtml(job.title)}</h3>
            <div style="color:#6b7280;margin-bottom:10px;">
                <i class="fas fa-building" style="margin-left:6px;"></i>${escapeHtml(job.companyName)}
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
                <span class="filter-tag" style="cursor:default;">
                    <i class="fas fa-map-marker-alt" style="margin-left:6px;"></i>${escapeHtml(job.city)}
                </span>
                <span class="filter-tag" style="cursor:default;">
                    <i class="fas fa-briefcase" style="margin-left:6px;"></i>${escapeHtml(job.jobType)}
                </span>
            </div>
            <div style="color:#9ca3af;font-size:13px;">
                <i class="fas fa-clock" style="margin-left:6px;"></i>${formatRelativeDate(job.createdAt)}
            </div>
        `;
        container.appendChild(card);
    });
}

function approveJob(jobId) {
    const jobs = getJobs();
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;

    job.moderation = 'published';
    job.publishedAt = new Date().toISOString();

    saveJobs(jobs);
    showNotification('تم نشر الوظيفة ✅', 'success');

    refreshAdminQueues();

    // إذا نحن على صفحة الوظائف، حدّثها
    if (document.getElementById('jobsList')) loadJobs();
}

function rejectJob(jobId) {
    const reason = prompt('سبب الرفض (اختياري):') || '';
    const jobs = getJobs();
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;

    job.moderation = 'rejected';
    job.adminNotes = reason;

    saveJobs(jobs);
    showNotification('تم رفض الوظيفة', 'success');
    refreshAdminQueues();
}

// ========== أدوات مساعدة ==========
function escapeHtml(str) {
    return (str || '').replace(/[&<>"']/g, (m) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

function formatRelativeDate(iso) {
    try {
        const d = new Date(iso);
        const diff = Date.now() - d.getTime();
        const days = Math.floor(diff / 86400000);
        if (days <= 0) return 'اليوم';
        if (days === 1) return 'قبل يوم';
        if (days === 2) return 'قبل يومين';
        if (days <= 10) return `قبل ${days} أيام`;
        return d.toLocaleDateString('ar-IQ');
    } catch {
        return '';
    }
}
