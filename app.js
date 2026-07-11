/* =====================================================
   CHINESE LEARNING — APP LOGIC
   ===================================================== */

// =====================================================
// ACCOUNT MANAGER
// =====================================================
let currentUser = null; // { username, displayName }

async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function getAccounts() {
  return JSON.parse(localStorage.getItem('chinese_accounts') || '[]');
}

function saveAccounts(accounts) {
  localStorage.setItem('chinese_accounts', JSON.stringify(accounts));
}

function getUserDataKey(username) {
  return `chinese_data_${username}`;
}

function getUserData(username) {
  const key = getUserDataKey(username);
  const defaultData = {
    notes: [],
    quizCorrect: 0,
    quizTotal: 0,
    geminiApiKey: ''
  };
  return JSON.parse(localStorage.getItem(key) || JSON.stringify(defaultData));
}

function saveUserData(username, data) {
  localStorage.setItem(getUserDataKey(username), JSON.stringify(data));
}

function showAuthError(cardId, message) {
  const card = document.getElementById(cardId);
  // Remove existing error
  const existing = card.querySelector('.auth-error');
  if (existing) existing.remove();

  const errorDiv = document.createElement('div');
  errorDiv.className = 'auth-error';
  errorDiv.textContent = message;
  card.querySelector('.auth-form').prepend(errorDiv);

  setTimeout(() => {
    if (errorDiv.parentNode) errorDiv.remove();
  }, 4000);
}

function switchAuthCard(target) {
  const loginCard = document.getElementById('loginCard');
  const registerCard = document.getElementById('registerCard');

  if (target === 'register') {
    loginCard.style.display = 'none';
    registerCard.style.display = 'block';
    registerCard.style.animation = 'authCardSlide 0.4s ease-out';
  } else {
    registerCard.style.display = 'none';
    loginCard.style.display = 'block';
    loginCard.style.animation = 'authCardSlide 0.4s ease-out';
  }
}

async function handleRegister() {
  const displayName = document.getElementById('registerDisplayName').value.trim();
  const username = document.getElementById('registerUsername').value.trim().toLowerCase();
  const password = document.getElementById('registerPassword').value;
  const passwordConfirm = document.getElementById('registerPasswordConfirm').value;

  if (!displayName || !username || !password) {
    showAuthError('registerCard', 'Vui lòng điền đầy đủ thông tin.');
    return;
  }

  if (username.length < 3) {
    showAuthError('registerCard', 'Tên đăng nhập cần ít nhất 3 ký tự.');
    return;
  }

  if (password.length < 4) {
    showAuthError('registerCard', 'Mật khẩu cần ít nhất 4 ký tự.');
    return;
  }

  if (password !== passwordConfirm) {
    showAuthError('registerCard', 'Mật khẩu xác nhận không khớp.');
    return;
  }

  const accounts = getAccounts();
  if (accounts.find(acc => acc.username === username)) {
    showAuthError('registerCard', 'Tên đăng nhập đã tồn tại. Vui lòng chọn tên khác.');
    return;
  }

  const hashedPassword = await hashPassword(password);

  accounts.push({
    username,
    displayName,
    passwordHash: hashedPassword,
    createdAt: new Date().toISOString()
  });

  saveAccounts(accounts);

  // Create default user data
  saveUserData(username, {
    notes: [],
    quizCorrect: 0,
    quizTotal: 0,
    geminiApiKey: ''
  });

  // Auto-login after registration
  loginUser(username, displayName);
}

async function handleLogin() {
  const username = document.getElementById('loginUsername').value.trim().toLowerCase();
  const password = document.getElementById('loginPassword').value;

  if (!username || !password) {
    showAuthError('loginCard', 'Vui lòng nhập tên đăng nhập và mật khẩu.');
    return;
  }

  const accounts = getAccounts();
  const account = accounts.find(acc => acc.username === username);

  if (!account) {
    showAuthError('loginCard', 'Tài khoản không tồn tại.');
    return;
  }

  const hashedPassword = await hashPassword(password);
  if (account.passwordHash !== hashedPassword) {
    showAuthError('loginCard', 'Mật khẩu không đúng.');
    return;
  }

  loginUser(username, account.displayName);
}

function loginUser(username, displayName) {
  currentUser = { username, displayName };
  localStorage.setItem('chinese_current_user', JSON.stringify(currentUser));

  // Load user-specific data
  const userData = getUserData(username);
  notes = userData.notes || [];
  quizCorrect = userData.quizCorrect || 0;
  quizTotal = userData.quizTotal || 0;
  geminiApiKey = userData.geminiApiKey || '';

  // Update UI
  updateUserMenuUI();

  // Hide auth modal
  document.getElementById('authScreen').style.display = 'none';

  // Show avatar, hide login button
  document.getElementById('userLoginBtn').style.display = 'none';
  document.getElementById('userAvatarBtn').style.display = 'flex';

  // Refresh app views with user data
  renderNotes();
  updateStats();
  checkApiKeySetup();

  // Update quiz display
  document.getElementById('quizCorrectCount').textContent = quizCorrect;
  document.getElementById('quizTotalCount').textContent = quizTotal;
  document.getElementById('quizScore').textContent = quizCorrect;

  showToast(`🎉 Chào mừng ${displayName}!`, 'success');
}

function handleLogout() {
  // Save current data before logout
  if (currentUser) {
    saveCurrentUserData();
  }

  currentUser = null;
  localStorage.removeItem('chinese_current_user');

  // Reset state
  notes = [];
  quizCorrect = 0;
  quizTotal = 0;
  geminiApiKey = '';

  // Close dropdown
  document.getElementById('userDropdown').classList.remove('show');

  // Show login button, hide avatar
  document.getElementById('userLoginBtn').style.display = 'flex';
  document.getElementById('userAvatarBtn').style.display = 'none';

  // Refresh views
  renderNotes();
  updateStats();

  showToast('👋 Đã đăng xuất.', 'success');
}

function saveCurrentUserData() {
  if (!currentUser) return;
  saveUserData(currentUser.username, {
    notes,
    quizCorrect,
    quizTotal,
    geminiApiKey
  });
}

function updateUserMenuUI() {
  if (!currentUser) return;
  const letter = currentUser.displayName.charAt(0).toUpperCase();
  document.getElementById('userAvatarLetter').textContent = letter;
  document.getElementById('dropdownAvatarLetter').textContent = letter;
  document.getElementById('dropdownDisplayName').textContent = currentUser.displayName;
  document.getElementById('dropdownUsername').textContent = '@' + currentUser.username;
}

function toggleUserMenu() {
  const dropdown = document.getElementById('userDropdown');
  dropdown.classList.toggle('show');
}

function openAuthModal() {
  const authScreen = document.getElementById('authScreen');
  authScreen.style.display = 'flex';
  // Reset to login card
  switchAuthCard('login');
  document.getElementById('loginUsername').value = '';
  document.getElementById('loginPassword').value = '';
  document.getElementById('loginUsername').focus();
}

function closeAuthModal() {
  document.getElementById('authScreen').style.display = 'none';
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
  const userMenu = document.getElementById('userMenu');
  if (userMenu && !userMenu.contains(e.target)) {
    document.getElementById('userDropdown').classList.remove('show');
  }
});

function tryAutoLogin() {
  const savedUser = localStorage.getItem('chinese_current_user');
  if (savedUser) {
    try {
      const user = JSON.parse(savedUser);
      // Verify account still exists
      const accounts = getAccounts();
      const account = accounts.find(acc => acc.username === user.username);
      if (account) {
        loginUser(user.username, account.displayName);
        return true;
      }
    } catch (e) {
      console.error('Auto-login failed:', e);
    }
  }
  return false;
}

// =====================================================
// DATA
// =====================================================
const lessons = [
  {
    id: 1,
    title: "Bài 1: Chào hỏi",
    description: "Học các câu chào hỏi cơ bản trong tiếng Trung.",
    grammar: "你 + 好 = Xin chào. Cấu trúc này dùng để chào người khác.",
    words: [
      { hanzi: "你好", pinyin: "nǐ hǎo", meaning: "Xin chào" },
      { hanzi: "您好", pinyin: "nín hǎo", meaning: "Xin chào (trang trọng)" },
      { hanzi: "再见", pinyin: "zài jiàn", meaning: "Tạm biệt" },
      { hanzi: "谢谢", pinyin: "xiè xie", meaning: "Cảm ơn" },
      { hanzi: "不客气", pinyin: "bú kè qi", meaning: "Không có gì" },
      { hanzi: "对不起", pinyin: "duì bu qǐ", meaning: "Xin lỗi" },
      { hanzi: "没关系", pinyin: "méi guān xi", meaning: "Không sao" },
      { hanzi: "请", pinyin: "qǐng", meaning: "Mời, xin hãy" },
      { hanzi: "早上好", pinyin: "zǎo shang hǎo", meaning: "Chào buổi sáng" },
      { hanzi: "晚上好", pinyin: "wǎn shang hǎo", meaning: "Chào buổi tối" },
      { hanzi: "晚安", pinyin: "wǎn ān", meaning: "Chúc ngủ ngon" },
      { hanzi: "你好吗", pinyin: "nǐ hǎo ma", meaning: "Bạn khỏe không?" },
      { hanzi: "很好", pinyin: "hěn hǎo", meaning: "Rất khỏe / rất tốt" },
      { hanzi: "欢迎", pinyin: "huān yíng", meaning: "Chào mừng" },
      { hanzi: "拜拜", pinyin: "bái bái", meaning: "Bye bye" }
    ]
  },
  {
    id: 2,
    title: "Bài 2: Giới thiệu bản thân",
    description: "Học cách nói tên, quốc tịch và nghề nghiệp.",
    grammar: "我叫... = Tôi tên là... / 我是... = Tôi là...",
    words: [
      { hanzi: "我", pinyin: "wǒ", meaning: "Tôi" },
      { hanzi: "你", pinyin: "nǐ", meaning: "Bạn" },
      { hanzi: "他", pinyin: "tā", meaning: "Anh ấy" },
      { hanzi: "她", pinyin: "tā", meaning: "Cô ấy" },
      { hanzi: "我们", pinyin: "wǒ men", meaning: "Chúng tôi" },
      { hanzi: "你们", pinyin: "nǐ men", meaning: "Các bạn" },
      { hanzi: "他们", pinyin: "tā men", meaning: "Họ" },
      { hanzi: "叫", pinyin: "jiào", meaning: "Tên là, gọi là" },
      { hanzi: "是", pinyin: "shì", meaning: "Là" },
      { hanzi: "不是", pinyin: "bú shì", meaning: "Không phải" },
      { hanzi: "学生", pinyin: "xué sheng", meaning: "Học sinh / sinh viên" },
      { hanzi: "老师", pinyin: "lǎo shī", meaning: "Giáo viên" },
      { hanzi: "医生", pinyin: "yī shēng", meaning: "Bác sĩ" },
      { hanzi: "中国人", pinyin: "zhōng guó rén", meaning: "Người Trung Quốc" },
      { hanzi: "越南人", pinyin: "yuè nán rén", meaning: "Người Việt Nam" },
      { hanzi: "名字", pinyin: "míng zi", meaning: "Tên" },
      { hanzi: "什么", pinyin: "shén me", meaning: "Cái gì" },
      { hanzi: "哪", pinyin: "nǎ", meaning: "Nào, ở đâu" }
    ]
  },
  {
    id: 3,
    title: "Bài 3: Số đếm",
    description: "Học số từ 0 đến 10.000 trong tiếng Trung.",
    grammar: "Số đếm dùng trong tuổi, số điện thoại, giá tiền và ngày tháng.",
    words: [
      { hanzi: "零", pinyin: "líng", meaning: "Không (0)" },
      { hanzi: "一", pinyin: "yī", meaning: "Một (1)" },
      { hanzi: "二", pinyin: "èr", meaning: "Hai (2)" },
      { hanzi: "三", pinyin: "sān", meaning: "Ba (3)" },
      { hanzi: "四", pinyin: "sì", meaning: "Bốn (4)" },
      { hanzi: "五", pinyin: "wǔ", meaning: "Năm (5)" },
      { hanzi: "六", pinyin: "liù", meaning: "Sáu (6)" },
      { hanzi: "七", pinyin: "qī", meaning: "Bảy (7)" },
      { hanzi: "八", pinyin: "bā", meaning: "Tám (8)" },
      { hanzi: "九", pinyin: "jiǔ", meaning: "Chín (9)" },
      { hanzi: "十", pinyin: "shí", meaning: "Mười (10)" },
      { hanzi: "百", pinyin: "bǎi", meaning: "Trăm (100)" },
      { hanzi: "千", pinyin: "qiān", meaning: "Nghìn (1.000)" },
      { hanzi: "万", pinyin: "wàn", meaning: "Vạn (10.000)" },
      { hanzi: "两", pinyin: "liǎng", meaning: "Hai (dùng trước lượng từ)" },
      { hanzi: "第一", pinyin: "dì yī", meaning: "Thứ nhất" },
      { hanzi: "多少", pinyin: "duō shao", meaning: "Bao nhiêu" },
      { hanzi: "几", pinyin: "jǐ", meaning: "Mấy" }
    ]
  },
  {
    id: 4,
    title: "Bài 4: Mua sắm",
    description: "Học câu hỏi giá tiền và mẫu câu khi đi mua hàng.",
    grammar: "多少钱？= Bao nhiêu tiền? / 我要... = Tôi muốn...",
    words: [
      { hanzi: "多少钱", pinyin: "duō shao qián", meaning: "Bao nhiêu tiền" },
      { hanzi: "我要", pinyin: "wǒ yào", meaning: "Tôi muốn" },
      { hanzi: "这个", pinyin: "zhè ge", meaning: "Cái này" },
      { hanzi: "那个", pinyin: "nà ge", meaning: "Cái kia" },
      { hanzi: "便宜", pinyin: "pián yi", meaning: "Rẻ" },
      { hanzi: "贵", pinyin: "guì", meaning: "Đắt" },
      { hanzi: "买", pinyin: "mǎi", meaning: "Mua" },
      { hanzi: "卖", pinyin: "mài", meaning: "Bán" },
      { hanzi: "钱", pinyin: "qián", meaning: "Tiền" },
      { hanzi: "块", pinyin: "kuài", meaning: "Đồng (đơn vị tiền)" },
      { hanzi: "太贵了", pinyin: "tài guì le", meaning: "Đắt quá" },
      { hanzi: "打折", pinyin: "dǎ zhé", meaning: "Giảm giá" },
      { hanzi: "试试", pinyin: "shì shi", meaning: "Thử" },
      { hanzi: "大", pinyin: "dà", meaning: "To, lớn" },
      { hanzi: "小", pinyin: "xiǎo", meaning: "Nhỏ, bé" },
      { hanzi: "商店", pinyin: "shāng diàn", meaning: "Cửa hàng" },
      { hanzi: "超市", pinyin: "chāo shì", meaning: "Siêu thị" }
    ]
  },
  {
    id: 5,
    title: "Bài 5: Gia đình",
    description: "Học từ vựng về các thành viên trong gia đình.",
    grammar: "你家有几口人？= Gia đình bạn có mấy người? / 我家有...口人 = Gia đình tôi có...người.",
    words: [
      { hanzi: "家", pinyin: "jiā", meaning: "Nhà, gia đình" },
      { hanzi: "爸爸", pinyin: "bà ba", meaning: "Bố" },
      { hanzi: "妈妈", pinyin: "mā ma", meaning: "Mẹ" },
      { hanzi: "哥哥", pinyin: "gē ge", meaning: "Anh trai" },
      { hanzi: "姐姐", pinyin: "jiě jie", meaning: "Chị gái" },
      { hanzi: "弟弟", pinyin: "dì di", meaning: "Em trai" },
      { hanzi: "妹妹", pinyin: "mèi mei", meaning: "Em gái" },
      { hanzi: "爷爷", pinyin: "yé ye", meaning: "Ông nội" },
      { hanzi: "奶奶", pinyin: "nǎi nai", meaning: "Bà nội" },
      { hanzi: "外公", pinyin: "wài gōng", meaning: "Ông ngoại" },
      { hanzi: "外婆", pinyin: "wài pó", meaning: "Bà ngoại" },
      { hanzi: "丈夫", pinyin: "zhàng fu", meaning: "Chồng" },
      { hanzi: "妻子", pinyin: "qī zi", meaning: "Vợ" },
      { hanzi: "儿子", pinyin: "ér zi", meaning: "Con trai" },
      { hanzi: "女儿", pinyin: "nǚ ér", meaning: "Con gái" },
      { hanzi: "孩子", pinyin: "hái zi", meaning: "Con, đứa trẻ" },
      { hanzi: "父母", pinyin: "fù mǔ", meaning: "Bố mẹ" }
    ]
  },
  {
    id: 6,
    title: "Bài 6: Thời gian & Ngày tháng",
    description: "Học cách nói giờ, ngày, tháng, năm trong tiếng Trung.",
    grammar: "现在几点？= Mấy giờ rồi? / 今天几号？= Hôm nay ngày mấy?",
    words: [
      { hanzi: "今天", pinyin: "jīn tiān", meaning: "Hôm nay" },
      { hanzi: "明天", pinyin: "míng tiān", meaning: "Ngày mai" },
      { hanzi: "昨天", pinyin: "zuó tiān", meaning: "Hôm qua" },
      { hanzi: "现在", pinyin: "xiàn zài", meaning: "Bây giờ" },
      { hanzi: "时间", pinyin: "shí jiān", meaning: "Thời gian" },
      { hanzi: "点", pinyin: "diǎn", meaning: "Giờ (đơn vị)" },
      { hanzi: "分", pinyin: "fēn", meaning: "Phút" },
      { hanzi: "半", pinyin: "bàn", meaning: "Nửa, rưỡi" },
      { hanzi: "早上", pinyin: "zǎo shang", meaning: "Buổi sáng" },
      { hanzi: "中午", pinyin: "zhōng wǔ", meaning: "Buổi trưa" },
      { hanzi: "下午", pinyin: "xià wǔ", meaning: "Buổi chiều" },
      { hanzi: "晚上", pinyin: "wǎn shang", meaning: "Buổi tối" },
      { hanzi: "星期一", pinyin: "xīng qī yī", meaning: "Thứ Hai" },
      { hanzi: "星期二", pinyin: "xīng qī èr", meaning: "Thứ Ba" },
      { hanzi: "星期三", pinyin: "xīng qī sān", meaning: "Thứ Tư" },
      { hanzi: "星期四", pinyin: "xīng qī sì", meaning: "Thứ Năm" },
      { hanzi: "星期五", pinyin: "xīng qī wǔ", meaning: "Thứ Sáu" },
      { hanzi: "星期六", pinyin: "xīng qī liù", meaning: "Thứ Bảy" },
      { hanzi: "星期天", pinyin: "xīng qī tiān", meaning: "Chủ nhật" },
      { hanzi: "月", pinyin: "yuè", meaning: "Tháng" },
      { hanzi: "年", pinyin: "nián", meaning: "Năm" },
      { hanzi: "号", pinyin: "hào", meaning: "Ngày (trong tháng)" }
    ]
  },
  {
    id: 7,
    title: "Bài 7: Đồ ăn & Thức uống",
    description: "Học tên các món ăn và đồ uống phổ biến.",
    grammar: "你想吃什么？= Bạn muốn ăn gì? / 我想喝... = Tôi muốn uống...",
    words: [
      { hanzi: "吃", pinyin: "chī", meaning: "Ăn" },
      { hanzi: "喝", pinyin: "hē", meaning: "Uống" },
      { hanzi: "饭", pinyin: "fàn", meaning: "Cơm" },
      { hanzi: "米饭", pinyin: "mǐ fàn", meaning: "Cơm trắng" },
      { hanzi: "面条", pinyin: "miàn tiáo", meaning: "Mì" },
      { hanzi: "包子", pinyin: "bāo zi", meaning: "Bánh bao" },
      { hanzi: "饺子", pinyin: "jiǎo zi", meaning: "Sủi cảo" },
      { hanzi: "鸡蛋", pinyin: "jī dàn", meaning: "Trứng gà" },
      { hanzi: "肉", pinyin: "ròu", meaning: "Thịt" },
      { hanzi: "猪肉", pinyin: "zhū ròu", meaning: "Thịt lợn" },
      { hanzi: "牛肉", pinyin: "niú ròu", meaning: "Thịt bò" },
      { hanzi: "鸡肉", pinyin: "jī ròu", meaning: "Thịt gà" },
      { hanzi: "鱼", pinyin: "yú", meaning: "Cá" },
      { hanzi: "蔬菜", pinyin: "shū cài", meaning: "Rau" },
      { hanzi: "水果", pinyin: "shuǐ guǒ", meaning: "Trái cây" },
      { hanzi: "苹果", pinyin: "píng guǒ", meaning: "Táo" },
      { hanzi: "香蕉", pinyin: "xiāng jiāo", meaning: "Chuối" },
      { hanzi: "西瓜", pinyin: "xī guā", meaning: "Dưa hấu" },
      { hanzi: "水", pinyin: "shuǐ", meaning: "Nước" },
      { hanzi: "茶", pinyin: "chá", meaning: "Trà" },
      { hanzi: "咖啡", pinyin: "kā fēi", meaning: "Cà phê" },
      { hanzi: "牛奶", pinyin: "niú nǎi", meaning: "Sữa bò" },
      { hanzi: "啤酒", pinyin: "pí jiǔ", meaning: "Bia" },
      { hanzi: "好吃", pinyin: "hǎo chī", meaning: "Ngon (đồ ăn)" },
      { hanzi: "好喝", pinyin: "hǎo hē", meaning: "Ngon (đồ uống)" }
    ]
  },
  {
    id: 8,
    title: "Bài 8: Phương tiện giao thông",
    description: "Học từ vựng về các phương tiện đi lại.",
    grammar: "你怎么去？= Bạn đi bằng gì? / 我坐...去 = Tôi đi bằng...",
    words: [
      { hanzi: "去", pinyin: "qù", meaning: "Đi (đến)" },
      { hanzi: "来", pinyin: "lái", meaning: "Đến, lại" },
      { hanzi: "走", pinyin: "zǒu", meaning: "Đi bộ" },
      { hanzi: "坐", pinyin: "zuò", meaning: "Ngồi, đi (bằng phương tiện)" },
      { hanzi: "开车", pinyin: "kāi chē", meaning: "Lái xe" },
      { hanzi: "汽车", pinyin: "qì chē", meaning: "Ô tô" },
      { hanzi: "公共汽车", pinyin: "gōng gòng qì chē", meaning: "Xe buýt" },
      { hanzi: "出租车", pinyin: "chū zū chē", meaning: "Taxi" },
      { hanzi: "地铁", pinyin: "dì tiě", meaning: "Tàu điện ngầm" },
      { hanzi: "火车", pinyin: "huǒ chē", meaning: "Tàu hỏa" },
      { hanzi: "飞机", pinyin: "fēi jī", meaning: "Máy bay" },
      { hanzi: "自行车", pinyin: "zì xíng chē", meaning: "Xe đạp" },
      { hanzi: "摩托车", pinyin: "mó tuō chē", meaning: "Xe máy" },
      { hanzi: "船", pinyin: "chuán", meaning: "Thuyền, tàu thủy" },
      { hanzi: "机场", pinyin: "jī chǎng", meaning: "Sân bay" },
      { hanzi: "车站", pinyin: "chē zhàn", meaning: "Bến xe / nhà ga" },
      { hanzi: "路", pinyin: "lù", meaning: "Đường" },
      { hanzi: "远", pinyin: "yuǎn", meaning: "Xa" },
      { hanzi: "近", pinyin: "jìn", meaning: "Gần" }
    ]
  },
  {
    id: 9,
    title: "Bài 9: Thời tiết",
    description: "Học cách nói về thời tiết và các mùa trong năm.",
    grammar: "今天天气怎么样？= Thời tiết hôm nay thế nào? / 今天很热 = Hôm nay rất nóng.",
    words: [
      { hanzi: "天气", pinyin: "tiān qì", meaning: "Thời tiết" },
      { hanzi: "热", pinyin: "rè", meaning: "Nóng" },
      { hanzi: "冷", pinyin: "lěng", meaning: "Lạnh" },
      { hanzi: "暖和", pinyin: "nuǎn huo", meaning: "Ấm áp" },
      { hanzi: "凉快", pinyin: "liáng kuai", meaning: "Mát mẻ" },
      { hanzi: "下雨", pinyin: "xià yǔ", meaning: "Mưa" },
      { hanzi: "下雪", pinyin: "xià xuě", meaning: "Tuyết rơi" },
      { hanzi: "刮风", pinyin: "guā fēng", meaning: "Gió thổi" },
      { hanzi: "晴天", pinyin: "qíng tiān", meaning: "Trời nắng" },
      { hanzi: "阴天", pinyin: "yīn tiān", meaning: "Trời u ám" },
      { hanzi: "多云", pinyin: "duō yún", meaning: "Nhiều mây" },
      { hanzi: "春天", pinyin: "chūn tiān", meaning: "Mùa xuân" },
      { hanzi: "夏天", pinyin: "xià tiān", meaning: "Mùa hè" },
      { hanzi: "秋天", pinyin: "qiū tiān", meaning: "Mùa thu" },
      { hanzi: "冬天", pinyin: "dōng tiān", meaning: "Mùa đông" },
      { hanzi: "温度", pinyin: "wēn dù", meaning: "Nhiệt độ" },
      { hanzi: "度", pinyin: "dù", meaning: "Độ" }
    ]
  },
  {
    id: 10,
    title: "Bài 10: Hỏi đường",
    description: "Học cách hỏi và chỉ đường bằng tiếng Trung.",
    grammar: "请问...在哪里？= Xin hỏi...ở đâu? / 往左/右拐 = Rẽ trái/phải.",
    words: [
      { hanzi: "在哪里", pinyin: "zài nǎ lǐ", meaning: "Ở đâu" },
      { hanzi: "请问", pinyin: "qǐng wèn", meaning: "Xin hỏi" },
      { hanzi: "左", pinyin: "zuǒ", meaning: "Trái" },
      { hanzi: "右", pinyin: "yòu", meaning: "Phải" },
      { hanzi: "前面", pinyin: "qián miàn", meaning: "Phía trước" },
      { hanzi: "后面", pinyin: "hòu miàn", meaning: "Phía sau" },
      { hanzi: "上面", pinyin: "shàng miàn", meaning: "Phía trên" },
      { hanzi: "下面", pinyin: "xià miàn", meaning: "Phía dưới" },
      { hanzi: "旁边", pinyin: "páng biān", meaning: "Bên cạnh" },
      { hanzi: "对面", pinyin: "duì miàn", meaning: "Đối diện" },
      { hanzi: "里面", pinyin: "lǐ miàn", meaning: "Bên trong" },
      { hanzi: "外面", pinyin: "wài miàn", meaning: "Bên ngoài" },
      { hanzi: "东", pinyin: "dōng", meaning: "Đông" },
      { hanzi: "西", pinyin: "xī", meaning: "Tây" },
      { hanzi: "南", pinyin: "nán", meaning: "Nam" },
      { hanzi: "北", pinyin: "běi", meaning: "Bắc" },
      { hanzi: "地图", pinyin: "dì tú", meaning: "Bản đồ" },
      { hanzi: "拐", pinyin: "guǎi", meaning: "Rẽ, quẹo" }
    ]
  },
  {
    id: 11,
    title: "Bài 11: Màu sắc",
    description: "Học tên các màu sắc thường gặp.",
    grammar: "这个是什么颜色的？= Cái này màu gì? / 红色的 = Màu đỏ.",
    words: [
      { hanzi: "颜色", pinyin: "yán sè", meaning: "Màu sắc" },
      { hanzi: "红色", pinyin: "hóng sè", meaning: "Màu đỏ" },
      { hanzi: "蓝色", pinyin: "lán sè", meaning: "Màu xanh dương" },
      { hanzi: "绿色", pinyin: "lǜ sè", meaning: "Màu xanh lá" },
      { hanzi: "黄色", pinyin: "huáng sè", meaning: "Màu vàng" },
      { hanzi: "白色", pinyin: "bái sè", meaning: "Màu trắng" },
      { hanzi: "黑色", pinyin: "hēi sè", meaning: "Màu đen" },
      { hanzi: "橙色", pinyin: "chéng sè", meaning: "Màu cam" },
      { hanzi: "紫色", pinyin: "zǐ sè", meaning: "Màu tím" },
      { hanzi: "粉色", pinyin: "fěn sè", meaning: "Màu hồng" },
      { hanzi: "灰色", pinyin: "huī sè", meaning: "Màu xám" },
      { hanzi: "棕色", pinyin: "zōng sè", meaning: "Màu nâu" },
      { hanzi: "金色", pinyin: "jīn sè", meaning: "Màu vàng kim" },
      { hanzi: "银色", pinyin: "yín sè", meaning: "Màu bạc" }
    ]
  },
  {
    id: 12,
    title: "Bài 12: Cơ thể & Sức khỏe",
    description: "Học từ vựng về bộ phận cơ thể và sức khỏe.",
    grammar: "我头疼 = Tôi đau đầu / 你哪里不舒服？= Bạn không khỏe ở đâu?",
    words: [
      { hanzi: "头", pinyin: "tóu", meaning: "Đầu" },
      { hanzi: "眼睛", pinyin: "yǎn jing", meaning: "Mắt" },
      { hanzi: "耳朵", pinyin: "ěr duo", meaning: "Tai" },
      { hanzi: "鼻子", pinyin: "bí zi", meaning: "Mũi" },
      { hanzi: "嘴巴", pinyin: "zuǐ ba", meaning: "Miệng" },
      { hanzi: "牙齿", pinyin: "yá chǐ", meaning: "Răng" },
      { hanzi: "手", pinyin: "shǒu", meaning: "Tay" },
      { hanzi: "脚", pinyin: "jiǎo", meaning: "Chân" },
      { hanzi: "肚子", pinyin: "dù zi", meaning: "Bụng" },
      { hanzi: "心脏", pinyin: "xīn zàng", meaning: "Tim" },
      { hanzi: "疼", pinyin: "téng", meaning: "Đau" },
      { hanzi: "生病", pinyin: "shēng bìng", meaning: "Bị bệnh" },
      { hanzi: "感冒", pinyin: "gǎn mào", meaning: "Cảm cúm" },
      { hanzi: "发烧", pinyin: "fā shāo", meaning: "Sốt" },
      { hanzi: "咳嗽", pinyin: "ké sou", meaning: "Ho" },
      { hanzi: "药", pinyin: "yào", meaning: "Thuốc" },
      { hanzi: "医院", pinyin: "yī yuàn", meaning: "Bệnh viện" },
      { hanzi: "舒服", pinyin: "shū fu", meaning: "Thoải mái, dễ chịu" },
      { hanzi: "不舒服", pinyin: "bù shū fu", meaning: "Không khỏe" },
      { hanzi: "健康", pinyin: "jiàn kāng", meaning: "Sức khỏe, khỏe mạnh" }
    ]
  },
  {
    id: 13,
    title: "Bài 13: Trường học",
    description: "Học từ vựng liên quan đến trường lớp và học tập.",
    grammar: "你学什么？= Bạn học gì? / 我学中文 = Tôi học tiếng Trung.",
    words: [
      { hanzi: "学校", pinyin: "xué xiào", meaning: "Trường học" },
      { hanzi: "大学", pinyin: "dà xué", meaning: "Đại học" },
      { hanzi: "中学", pinyin: "zhōng xué", meaning: "Trung học" },
      { hanzi: "教室", pinyin: "jiào shì", meaning: "Phòng học" },
      { hanzi: "图书馆", pinyin: "tú shū guǎn", meaning: "Thư viện" },
      { hanzi: "学习", pinyin: "xué xí", meaning: "Học tập" },
      { hanzi: "上课", pinyin: "shàng kè", meaning: "Lên lớp, vào học" },
      { hanzi: "下课", pinyin: "xià kè", meaning: "Tan học" },
      { hanzi: "考试", pinyin: "kǎo shì", meaning: "Thi" },
      { hanzi: "作业", pinyin: "zuò yè", meaning: "Bài tập" },
      { hanzi: "书", pinyin: "shū", meaning: "Sách" },
      { hanzi: "笔", pinyin: "bǐ", meaning: "Bút" },
      { hanzi: "本子", pinyin: "běn zi", meaning: "Vở" },
      { hanzi: "中文", pinyin: "zhōng wén", meaning: "Tiếng Trung" },
      { hanzi: "英文", pinyin: "yīng wén", meaning: "Tiếng Anh" },
      { hanzi: "数学", pinyin: "shù xué", meaning: "Toán học" },
      { hanzi: "同学", pinyin: "tóng xué", meaning: "Bạn cùng lớp" },
      { hanzi: "问题", pinyin: "wèn tí", meaning: "Câu hỏi, vấn đề" },
      { hanzi: "答案", pinyin: "dá àn", meaning: "Đáp án" },
      { hanzi: "懂", pinyin: "dǒng", meaning: "Hiểu" }
    ]
  },
  {
    id: 14,
    title: "Bài 14: Công việc",
    description: "Học từ vựng về các nghề nghiệp và nơi làm việc.",
    grammar: "你做什么工作？= Bạn làm nghề gì? / 我在...工作 = Tôi làm việc ở...",
    words: [
      { hanzi: "工作", pinyin: "gōng zuò", meaning: "Công việc, làm việc" },
      { hanzi: "公司", pinyin: "gōng sī", meaning: "Công ty" },
      { hanzi: "办公室", pinyin: "bàn gōng shì", meaning: "Văn phòng" },
      { hanzi: "经理", pinyin: "jīng lǐ", meaning: "Giám đốc, quản lý" },
      { hanzi: "工程师", pinyin: "gōng chéng shī", meaning: "Kỹ sư" },
      { hanzi: "律师", pinyin: "lǜ shī", meaning: "Luật sư" },
      { hanzi: "护士", pinyin: "hù shi", meaning: "Y tá" },
      { hanzi: "厨师", pinyin: "chú shī", meaning: "Đầu bếp" },
      { hanzi: "警察", pinyin: "jǐng chá", meaning: "Cảnh sát" },
      { hanzi: "司机", pinyin: "sī jī", meaning: "Tài xế" },
      { hanzi: "服务员", pinyin: "fú wù yuán", meaning: "Nhân viên phục vụ" },
      { hanzi: "会计", pinyin: "kuài jì", meaning: "Kế toán" },
      { hanzi: "记者", pinyin: "jì zhě", meaning: "Nhà báo" },
      { hanzi: "画家", pinyin: "huà jiā", meaning: "Họa sĩ" },
      { hanzi: "歌手", pinyin: "gē shǒu", meaning: "Ca sĩ" },
      { hanzi: "演员", pinyin: "yǎn yuán", meaning: "Diễn viên" },
      { hanzi: "忙", pinyin: "máng", meaning: "Bận" },
      { hanzi: "工资", pinyin: "gōng zī", meaning: "Lương" }
    ]
  },
  {
    id: 15,
    title: "Bài 15: Cảm xúc & Tính cách",
    description: "Học cách diễn đạt cảm xúc và mô tả tính cách.",
    grammar: "我很高兴 = Tôi rất vui / 他很聪明 = Anh ấy rất thông minh.",
    words: [
      { hanzi: "高兴", pinyin: "gāo xìng", meaning: "Vui vẻ" },
      { hanzi: "快乐", pinyin: "kuài lè", meaning: "Hạnh phúc" },
      { hanzi: "难过", pinyin: "nán guò", meaning: "Buồn" },
      { hanzi: "生气", pinyin: "shēng qì", meaning: "Tức giận" },
      { hanzi: "害怕", pinyin: "hài pà", meaning: "Sợ hãi" },
      { hanzi: "紧张", pinyin: "jǐn zhāng", meaning: "Lo lắng, căng thẳng" },
      { hanzi: "累", pinyin: "lèi", meaning: "Mệt" },
      { hanzi: "饿", pinyin: "è", meaning: "Đói" },
      { hanzi: "渴", pinyin: "kě", meaning: "Khát" },
      { hanzi: "无聊", pinyin: "wú liáo", meaning: "Chán" },
      { hanzi: "聪明", pinyin: "cōng ming", meaning: "Thông minh" },
      { hanzi: "漂亮", pinyin: "piào liang", meaning: "Xinh đẹp" },
      { hanzi: "帅", pinyin: "shuài", meaning: "Đẹp trai" },
      { hanzi: "可爱", pinyin: "kě ài", meaning: "Dễ thương" },
      { hanzi: "认真", pinyin: "rèn zhēn", meaning: "Nghiêm túc, chăm chỉ" },
      { hanzi: "善良", pinyin: "shàn liáng", meaning: "Tốt bụng" },
      { hanzi: "热情", pinyin: "rè qíng", meaning: "Nhiệt tình" },
      { hanzi: "安静", pinyin: "ān jìng", meaning: "Yên tĩnh" }
    ]
  },
  {
    id: 16,
    title: "Bài 16: Sở thích & Giải trí",
    description: "Học từ vựng về sở thích và hoạt động giải trí.",
    grammar: "你喜欢什么？= Bạn thích gì? / 我的爱好是... = Sở thích của tôi là...",
    words: [
      { hanzi: "喜欢", pinyin: "xǐ huan", meaning: "Thích" },
      { hanzi: "爱好", pinyin: "ài hào", meaning: "Sở thích" },
      { hanzi: "看书", pinyin: "kàn shū", meaning: "Đọc sách" },
      { hanzi: "看电影", pinyin: "kàn diàn yǐng", meaning: "Xem phim" },
      { hanzi: "听音乐", pinyin: "tīng yīn yuè", meaning: "Nghe nhạc" },
      { hanzi: "唱歌", pinyin: "chàng gē", meaning: "Hát" },
      { hanzi: "跳舞", pinyin: "tiào wǔ", meaning: "Nhảy múa" },
      { hanzi: "画画", pinyin: "huà huà", meaning: "Vẽ tranh" },
      { hanzi: "运动", pinyin: "yùn dòng", meaning: "Thể thao" },
      { hanzi: "跑步", pinyin: "pǎo bù", meaning: "Chạy bộ" },
      { hanzi: "游泳", pinyin: "yóu yǒng", meaning: "Bơi" },
      { hanzi: "打篮球", pinyin: "dǎ lán qiú", meaning: "Chơi bóng rổ" },
      { hanzi: "踢足球", pinyin: "tī zú qiú", meaning: "Đá bóng" },
      { hanzi: "打乒乓球", pinyin: "dǎ pīng pāng qiú", meaning: "Chơi bóng bàn" },
      { hanzi: "旅游", pinyin: "lǚ yóu", meaning: "Du lịch" },
      { hanzi: "做饭", pinyin: "zuò fàn", meaning: "Nấu ăn" },
      { hanzi: "拍照", pinyin: "pāi zhào", meaning: "Chụp ảnh" },
      { hanzi: "玩游戏", pinyin: "wán yóu xì", meaning: "Chơi game" },
      { hanzi: "上网", pinyin: "shàng wǎng", meaning: "Lên mạng" },
      { hanzi: "睡觉", pinyin: "shuì jiào", meaning: "Ngủ" }
    ]
  },
  {
    id: 17,
    title: "Bài 17: Du lịch",
    description: "Học từ vựng cần thiết khi đi du lịch.",
    grammar: "你去过中国吗？= Bạn đã đi Trung Quốc chưa? / 我想去... = Tôi muốn đi...",
    words: [
      { hanzi: "旅行", pinyin: "lǚ xíng", meaning: "Du lịch, chuyến đi" },
      { hanzi: "护照", pinyin: "hù zhào", meaning: "Hộ chiếu" },
      { hanzi: "签证", pinyin: "qiān zhèng", meaning: "Visa" },
      { hanzi: "行李", pinyin: "xíng li", meaning: "Hành lý" },
      { hanzi: "酒店", pinyin: "jiǔ diàn", meaning: "Khách sạn" },
      { hanzi: "房间", pinyin: "fáng jiān", meaning: "Phòng" },
      { hanzi: "预订", pinyin: "yù dìng", meaning: "Đặt trước" },
      { hanzi: "票", pinyin: "piào", meaning: "Vé" },
      { hanzi: "地方", pinyin: "dì fang", meaning: "Địa điểm, nơi" },
      { hanzi: "景点", pinyin: "jǐng diǎn", meaning: "Điểm tham quan" },
      { hanzi: "长城", pinyin: "cháng chéng", meaning: "Vạn Lý Trường Thành" },
      { hanzi: "天安门", pinyin: "tiān ān mén", meaning: "Thiên An Môn" },
      { hanzi: "北京", pinyin: "běi jīng", meaning: "Bắc Kinh" },
      { hanzi: "上海", pinyin: "shàng hǎi", meaning: "Thượng Hải" },
      { hanzi: "广州", pinyin: "guǎng zhōu", meaning: "Quảng Châu" },
      { hanzi: "河内", pinyin: "hé nèi", meaning: "Hà Nội" },
      { hanzi: "胡志明市", pinyin: "hú zhì míng shì", meaning: "TP Hồ Chí Minh" },
      { hanzi: "照相", pinyin: "zhào xiàng", meaning: "Chụp ảnh" },
      { hanzi: "纪念品", pinyin: "jì niàn pǐn", meaning: "Quà lưu niệm" },
      { hanzi: "导游", pinyin: "dǎo yóu", meaning: "Hướng dẫn viên" }
    ]
  },
  {
    id: 18,
    title: "Bài 18: Nhà hàng",
    description: "Học mẫu câu giao tiếp khi ăn tại nhà hàng.",
    grammar: "服务员，点菜！= Phục vụ ơi, gọi món! / 买单 = Tính tiền.",
    words: [
      { hanzi: "饭馆", pinyin: "fàn guǎn", meaning: "Nhà hàng, quán ăn" },
      { hanzi: "菜单", pinyin: "cài dān", meaning: "Thực đơn" },
      { hanzi: "点菜", pinyin: "diǎn cài", meaning: "Gọi món" },
      { hanzi: "买单", pinyin: "mǎi dān", meaning: "Tính tiền" },
      { hanzi: "筷子", pinyin: "kuài zi", meaning: "Đũa" },
      { hanzi: "碗", pinyin: "wǎn", meaning: "Bát, chén" },
      { hanzi: "盘子", pinyin: "pán zi", meaning: "Đĩa" },
      { hanzi: "杯子", pinyin: "bēi zi", meaning: "Cốc, ly" },
      { hanzi: "勺子", pinyin: "sháo zi", meaning: "Thìa" },
      { hanzi: "甜", pinyin: "tián", meaning: "Ngọt" },
      { hanzi: "酸", pinyin: "suān", meaning: "Chua" },
      { hanzi: "辣", pinyin: "là", meaning: "Cay" },
      { hanzi: "咸", pinyin: "xián", meaning: "Mặn" },
      { hanzi: "苦", pinyin: "kǔ", meaning: "Đắng" },
      { hanzi: "清淡", pinyin: "qīng dàn", meaning: "Nhạt, thanh đạm" },
      { hanzi: "饱", pinyin: "bǎo", meaning: "No" },
      { hanzi: "服务员", pinyin: "fú wù yuán", meaning: "Phục vụ" },
      { hanzi: "打包", pinyin: "dǎ bāo", meaning: "Đóng gói mang về" }
    ]
  },
  {
    id: 19,
    title: "Bài 19: Điện thoại & Internet",
    description: "Học từ vựng về công nghệ, điện thoại và mạng Internet.",
    grammar: "你的手机号码是多少？= Số điện thoại của bạn là bao nhiêu?",
    words: [
      { hanzi: "手机", pinyin: "shǒu jī", meaning: "Điện thoại di động" },
      { hanzi: "电话", pinyin: "diàn huà", meaning: "Điện thoại" },
      { hanzi: "电脑", pinyin: "diàn nǎo", meaning: "Máy tính" },
      { hanzi: "网络", pinyin: "wǎng luò", meaning: "Mạng Internet" },
      { hanzi: "WiFi", pinyin: "wú xiàn wǎng", meaning: "WiFi" },
      { hanzi: "密码", pinyin: "mì mǎ", meaning: "Mật khẩu" },
      { hanzi: "微信", pinyin: "wēi xìn", meaning: "WeChat" },
      { hanzi: "短信", pinyin: "duǎn xìn", meaning: "Tin nhắn" },
      { hanzi: "打电话", pinyin: "dǎ diàn huà", meaning: "Gọi điện" },
      { hanzi: "发短信", pinyin: "fā duǎn xìn", meaning: "Gửi tin nhắn" },
      { hanzi: "拍照片", pinyin: "pāi zhào piàn", meaning: "Chụp ảnh" },
      { hanzi: "视频", pinyin: "shì pín", meaning: "Video" },
      { hanzi: "下载", pinyin: "xià zǎi", meaning: "Tải xuống" },
      { hanzi: "充电", pinyin: "chōng diàn", meaning: "Sạc pin" },
      { hanzi: "软件", pinyin: "ruǎn jiàn", meaning: "Phần mềm" },
      { hanzi: "网站", pinyin: "wǎng zhàn", meaning: "Trang web" },
      { hanzi: "搜索", pinyin: "sōu suǒ", meaning: "Tìm kiếm" },
      { hanzi: "支付", pinyin: "zhī fù", meaning: "Thanh toán" }
    ]
  },
  {
    id: 20,
    title: "Bài 20: Thành ngữ & Câu thường dùng",
    description: "Học các câu nói phổ biến và thành ngữ thông dụng.",
    grammar: "加油！= Cố lên! / 没问题 = Không vấn đề gì.",
    words: [
      { hanzi: "加油", pinyin: "jiā yóu", meaning: "Cố lên!" },
      { hanzi: "没问题", pinyin: "méi wèn tí", meaning: "Không vấn đề gì" },
      { hanzi: "没有", pinyin: "méi yǒu", meaning: "Không có" },
      { hanzi: "可以", pinyin: "kě yǐ", meaning: "Có thể, được" },
      { hanzi: "不可以", pinyin: "bù kě yǐ", meaning: "Không được" },
      { hanzi: "应该", pinyin: "yīng gāi", meaning: "Nên" },
      { hanzi: "一定", pinyin: "yí dìng", meaning: "Nhất định, chắc chắn" },
      { hanzi: "当然", pinyin: "dāng rán", meaning: "Đương nhiên" },
      { hanzi: "马马虎虎", pinyin: "mǎ ma hū hū", meaning: "Bình thường, tàm tạm" },
      { hanzi: "一路平安", pinyin: "yí lù píng ān", meaning: "Thượng lộ bình an" },
      { hanzi: "恭喜发财", pinyin: "gōng xǐ fā cái", meaning: "Chúc mừng phát tài" },
      { hanzi: "新年快乐", pinyin: "xīn nián kuài lè", meaning: "Chúc mừng năm mới" },
      { hanzi: "生日快乐", pinyin: "shēng rì kuài lè", meaning: "Sinh nhật vui vẻ" },
      { hanzi: "好久不见", pinyin: "hǎo jiǔ bú jiàn", meaning: "Lâu rồi không gặp" },
      { hanzi: "慢慢来", pinyin: "màn màn lái", meaning: "Từ từ thôi" },
      { hanzi: "别担心", pinyin: "bié dān xīn", meaning: "Đừng lo lắng" },
      { hanzi: "辛苦了", pinyin: "xīn kǔ le", meaning: "Bạn vất vả rồi" },
      { hanzi: "随便", pinyin: "suí biàn", meaning: "Tùy ý, thoải mái" },
      { hanzi: "差不多", pinyin: "chà bù duō", meaning: "Gần giống, tương tự" },
      { hanzi: "算了", pinyin: "suàn le", meaning: "Thôi bỏ đi" }
    ]
  }
];

let notes = [];
let quizCorrect = 0;
let quizTotal = 0;

// =====================================================
// PARTICLE BACKGROUND
// =====================================================
function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  const PARTICLE_COUNT = 50;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  resize();
  window.addEventListener('resize', resize);

  class Particle {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.size = Math.random() * 2 + 0.5;
      this.speedX = (Math.random() - 0.5) * 0.4;
      this.speedY = (Math.random() - 0.5) * 0.4;
      this.opacity = Math.random() * 0.4 + 0.1;
    }
    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
      if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 77, 109, ${this.opacity})`;
      ctx.fill();
    }
  }

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push(new Particle());
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.update();
      p.draw();
    });

    // Draw connecting lines
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(255, 77, 109, ${0.06 * (1 - dist / 150)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(animate);
  }

  animate();
}

// =====================================================
// NAVIGATION & SECTIONS
// =====================================================
function showSection(sectionId, button) {
  document.querySelectorAll(".section").forEach(section => {
    section.classList.remove("active");
  });
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.remove("active");
  });

  document.getElementById(sectionId).classList.add("active");
  button.classList.add("active");

  if (sectionId === "quiz") {
    loadQuiz();
  }

  // Scroll to top of content
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Nav scroll effect
window.addEventListener('scroll', () => {
  const nav = document.getElementById('mainNav');
  if (window.scrollY > 100) {
    nav.classList.add('scrolled');
  } else {
    nav.classList.remove('scrolled');
  }
});

// =====================================================
// LESSONS
// =====================================================
function renderLessons() {
  const lessonList = document.getElementById("lessonList");
  lessonList.innerHTML = "";

  lessons.forEach((lesson, index) => {
    const div = document.createElement("div");
    div.className = "lesson-card fade-up";
    div.style.setProperty('--delay', `${index * 0.08}s`);

    div.innerHTML = `
      <div class="lesson-card-number">${lesson.id}</div>
      <h3>${lesson.title}</h3>
      <p class="lesson-desc">${lesson.description}</p>
      <div class="lesson-grammar">
        <strong>📝 Ngữ pháp:</strong> ${lesson.grammar}
      </div>
      <div class="lesson-card-footer">
        <span class="lesson-word-count">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
          ${lesson.words.length} từ vựng
        </span>
        <button class="btn btn-primary" onclick="goToLesson(${lesson.id})">
          Học ngay
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    `;

    lessonList.appendChild(div);
  });
}

// =====================================================
// LESSON FILTER
// =====================================================
function renderLessonFilter() {
  const lessonFilter = document.getElementById("lessonFilter");

  lessons.forEach(lesson => {
    const option = document.createElement("option");
    option.value = lesson.id;
    option.textContent = `📖 ${lesson.title}`;
    lessonFilter.appendChild(option);
  });
}

function goToLesson(id) {
  document.getElementById("lessonFilter").value = id;
  renderVocab();

  document.querySelectorAll(".section").forEach(section => {
    section.classList.remove("active");
  });
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.remove("active");
  });

  document.getElementById("vocab").classList.add("active");
  document.querySelector('[data-section="vocab"]').classList.add("active");

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// =====================================================
// VOCABULARY
// =====================================================
function renderVocab() {
  const vocabList = document.getElementById("vocabList");
  const filterValue = document.getElementById("lessonFilter").value;
  vocabList.innerHTML = "";

  let selectedLessons = lessons;
  if (filterValue !== "all") {
    selectedLessons = lessons.filter(lesson => lesson.id == filterValue);
  }

  selectedLessons.forEach(lesson => {
    const lessonTitle = document.createElement("h3");
    lessonTitle.className = "vocab-lesson-title";
    lessonTitle.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
      ${lesson.title}
    `;
    vocabList.appendChild(lessonTitle);

    lesson.words.forEach(word => {
      const div = document.createElement("div");
      div.className = "word-card";

      div.innerHTML = `
        <div class="word-info">
          <div class="word-hanzi">${word.hanzi}</div>
          <div class="word-pinyin">${word.pinyin}</div>
          <div class="word-meaning">${word.meaning}</div>
        </div>
        <button class="btn btn-speak" onclick="speakChinese('${word.hanzi}')" title="Nghe phát âm">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        </button>
      `;

      vocabList.appendChild(div);
    });
  });
}

// =====================================================
// TEXT TO SPEECH
// =====================================================
function speakChinese(text) {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.rate = 0.8;
  speechSynthesis.speak(utterance);
}

// =====================================================
// QUIZ
// =====================================================
function getAllWords() {
  return lessons.flatMap(lesson => lesson.words);
}

function loadQuiz() {
  const words = getAllWords();
  const randomWord = words[Math.floor(Math.random() * words.length)];

  const wrongOptions = words
    .filter(word => word.meaning !== randomWord.meaning)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  const options = [...wrongOptions, randomWord].sort(() => Math.random() - 0.5);

  document.getElementById("quizQuestion").innerHTML = `
    Nghĩa của từ này là gì?
    <span class="q-hanzi">${randomWord.hanzi}</span>
    <span class="q-pinyin">${randomWord.pinyin}</span>
  `;

  const quizOptions = document.getElementById("quizOptions");
  quizOptions.innerHTML = "";
  document.getElementById("quizResult").textContent = "";
  document.getElementById("quizResult").className = "quiz-result";

  options.forEach((option, index) => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.style.animationDelay = `${index * 0.05}s`;
    button.textContent = option.meaning;
    button.onclick = function () {
      checkAnswer(button, option.meaning, randomWord.meaning);
    };
    quizOptions.appendChild(button);
  });
}

function checkAnswer(button, selected, correct) {
  const buttons = document.querySelectorAll(".quiz-option");
  quizTotal++;

  buttons.forEach(btn => {
    btn.disabled = true;
    btn.style.cursor = 'default';
    if (btn.textContent === correct) {
      btn.classList.add("correct");
    }
  });

  const resultEl = document.getElementById("quizResult");

  if (selected === correct) {
    button.classList.add("correct");
    resultEl.textContent = "🎉 Chính xác! Tuyệt vời!";
    resultEl.className = "quiz-result correct-text";
    quizCorrect++;
  } else {
    button.classList.add("wrong");
    resultEl.textContent = `❌ Sai rồi! Đáp án đúng là: ${correct}`;
    resultEl.className = "quiz-result wrong-text";
  }

  // Update score display
  document.getElementById("quizCorrectCount").textContent = quizCorrect;
  document.getElementById("quizTotalCount").textContent = quizTotal;

  // Update progress bar
  const progressPercent = quizTotal > 0 ? (quizCorrect / quizTotal) * 100 : 0;
  document.getElementById("quizProgressFill").style.width = progressPercent + "%";

  // Update home stat
  document.getElementById("quizScore").textContent = quizCorrect;
  saveCurrentUserData();
}

// =====================================================
// NOTES
// =====================================================
function saveNote() {
  const title = document.getElementById("noteTitle").value.trim();
  const tag = document.getElementById("noteTag").value;
  const content = document.getElementById("noteContent").value.trim();

  if (!title || !content) {
    showToast("Vui lòng nhập tiêu đề và nội dung ghi chú.", "error");
    return;
  }

  const note = {
    id: Date.now(),
    title,
    tag,
    content,
    date: new Date().toLocaleString("vi-VN")
  };

  notes.unshift(note);
  saveCurrentUserData();

  document.getElementById("noteTitle").value = "";
  document.getElementById("noteContent").value = "";

  renderNotes();
  updateStats();
  showToast("✅ Ghi chú đã được lưu thành công!", "success");
}

function renderNotes() {
  const noteList = document.getElementById("noteList");
  const searchValue = document.getElementById("searchNote").value.toLowerCase();
  noteList.innerHTML = "";

  const filteredNotes = notes.filter(note => {
    return (
      note.title.toLowerCase().includes(searchValue) ||
      note.content.toLowerCase().includes(searchValue) ||
      note.tag.toLowerCase().includes(searchValue)
    );
  });

  if (filteredNotes.length === 0) {
    noteList.innerHTML = `
      <div class="note-empty">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        <p>Chưa có ghi chú nào. Hãy tạo ghi chú đầu tiên!</p>
      </div>
    `;
    return;
  }

  filteredNotes.forEach((note, index) => {
    const div = document.createElement("div");
    div.className = "note-item fade-up";
    div.style.setProperty('--delay', `${index * 0.05}s`);

    div.innerHTML = `
      <h3>${note.title}</h3>
      <div class="note-meta">
        <span class="note-tag">${note.tag}</span>
        <span>${note.date}</span>
      </div>
      <div class="note-content">${note.content.replace(/\n/g, "<br>")}</div>
      <div class="note-actions">
        <button class="btn btn-danger" onclick="deleteNote(${note.id})">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          Xóa
        </button>
      </div>
    `;

    noteList.appendChild(div);
  });
}

function deleteNote(id) {
  if (!confirm("Bạn có chắc muốn xóa ghi chú này không?")) return;

  notes = notes.filter(note => note.id !== id);
  saveCurrentUserData();

  renderNotes();
  updateStats();
  showToast("🗑️ Ghi chú đã được xóa.", "success");
}

function exportNotes() {
  if (notes.length === 0) {
    showToast("Bạn chưa có ghi chú để xuất.", "error");
    return;
  }

  let text = "═══════════════════════════════════════\n";
  text += "     GHI CHÚ HỌC TIẾNG TRUNG\n";
  text += "═══════════════════════════════════════\n\n";

  notes.forEach((note, index) => {
    text += `[${index + 1}] ${note.title}\n`;
    text += `    Phân loại: ${note.tag}\n`;
    text += `    Ngày tạo: ${note.date}\n`;
    text += `    Nội dung:\n`;
    text += `    ${note.content.replace(/\n/g, "\n    ")}\n`;
    text += "───────────────────────────────────────\n\n";
  });

  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "ghi-chu-hoc-tieng-trung.txt";
  a.click();

  URL.revokeObjectURL(url);
  showToast("📥 Ghi chú đã được xuất thành công!", "success");
}

// =====================================================
// STATS & DAILY WORD
// =====================================================
function updateStats() {
  const totalLessons = lessons.length;
  const totalWords = getAllWords().length;
  const totalNotes = notes.length;

  // Animate counter
  animateCounter("totalLessons", totalLessons);
  animateCounter("totalWords", totalWords);
  animateCounter("totalNotes", totalNotes);

  // Header stats
  animateCounter("animLessons", totalLessons);
  animateCounter("animWords", totalWords);
}

function animateCounter(elementId, target) {
  const el = document.getElementById(elementId);
  if (!el) return;

  const duration = 1000;
  const start = parseInt(el.textContent) || 0;
  const increment = (target - start) / (duration / 16);
  let current = start;

  const timer = setInterval(() => {
    current += increment;
    if ((increment > 0 && current >= target) || (increment < 0 && current <= target)) {
      current = target;
      clearInterval(timer);
    }
    el.textContent = Math.round(current);
  }, 16);
}

function randomDailyWord() {
  const words = getAllWords();
  const word = words[Math.floor(Math.random() * words.length)];

  const hanziEl = document.getElementById("dailyHanzi");
  const pinyinEl = document.getElementById("dailyPinyin");
  const meaningEl = document.getElementById("dailyMeaning");

  // Animation
  const content = document.getElementById("dailyWordContent");
  content.style.opacity = "0";
  content.style.transform = "translateY(10px)";

  setTimeout(() => {
    hanziEl.textContent = word.hanzi;
    pinyinEl.textContent = word.pinyin;
    meaningEl.textContent = word.meaning;
    content.style.opacity = "1";
    content.style.transform = "translateY(0)";
  }, 200);
}

// =====================================================
// TOAST NOTIFICATIONS
// =====================================================
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast show ${type}`;

  setTimeout(() => {
    toast.className = "toast";
  }, 3000);
}

// =====================================================
// AI VOICE CHAT & PRONUNCIATION LOGIC
// =====================================================
let geminiApiKey = "";
let isRecording = false;
let recognition = null;

function initSpeechRecognition() {
  if (recognition) return;

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    showToast("Trình duyệt không hỗ trợ Web Speech API. Hãy dùng Chrome hoặc Edge.", "error");
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "zh-CN"; // Chinese (Simplified)
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onstart = () => {
    isRecording = true;
    document.getElementById("voiceRecordArea").querySelector(".voice-mic-container").classList.add("recording");
    document.getElementById("micIconDefault").style.display = "none";
    document.getElementById("micIconStop").style.display = "block";
    document.getElementById("voiceMicLabel").textContent = "Đang nghe... Nói tiếng Trung ngay";
    document.getElementById("voiceLiveTranscript").textContent = "";
  };

  recognition.onresult = (event) => {
    let interimTranscript = "";
    let finalTranscript = "";

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript;
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }

    document.getElementById("voiceLiveTranscript").textContent = interimTranscript || finalTranscript;
  };

  recognition.onerror = (event) => {
    console.error("Speech recognition error:", event.error);
    stopRecordingUI();
    showToast("Có lỗi xảy ra khi nhận diện giọng nói: " + event.error, "error");
  };

  recognition.onend = () => {
    if (isRecording) {
      const transcript = document.getElementById("voiceLiveTranscript").textContent.trim();
      stopRecordingUI();
      if (transcript) {
        sendVoiceMessage(transcript);
      } else {
        showToast("Không nghe thấy bạn nói gì. Hãy thử lại!", "error");
      }
    }
  };
}

function stopRecordingUI() {
  isRecording = false;
  document.getElementById("voiceRecordArea").querySelector(".voice-mic-container").classList.remove("recording");
  document.getElementById("micIconDefault").style.display = "block";
  document.getElementById("micIconStop").style.display = "none";
  document.getElementById("voiceMicLabel").textContent = "Nhấn để nói tiếng Trung";
}

function toggleVoiceRecording() {
  if (!geminiApiKey) {
    showToast("Vui lòng kết nối Gemini API Key trước!", "error");
    showSection("aichat", document.querySelector('[data-section="aichat"]'));
    document.getElementById("geminiApiKey").focus();
    return;
  }

  initSpeechRecognition();
  if (!recognition) return;

  if (isRecording) {
    recognition.stop();
  } else {
    try {
      recognition.start();
    } catch (e) {
      console.error(e);
      recognition.stop();
    }
  }
}

// Gemini API Key Management
function maskApiKey(key) {
  if (!key) return '****';
  if (key.length <= 8) return '****' + key.slice(-4);
  return key.slice(0, 4) + '····' + key.slice(-4);
}

function showApiKeyFormView() {
  document.getElementById("apiKeyFormView").style.display = "block";
  document.getElementById("apiKeyConnectedView").style.display = "none";
}

function showApiKeyConnectedView() {
  document.getElementById("apiKeyFormView").style.display = "none";
  document.getElementById("apiKeyConnectedView").style.display = "block";
  document.getElementById("apiKeyMasked").textContent = "API Key: " + maskApiKey(geminiApiKey);
}

function saveApiKey() {
  const keyInput = document.getElementById("geminiApiKey").value.trim();
  if (!keyInput) {
    showToast("Vui lòng điền API Key!", "error");
    return;
  }

  geminiApiKey = keyInput;
  saveCurrentUserData();
  showApiKeyConnectedView();
  showToast("✅ Kết nối Gemini AI thành công!", "success");
}

function disconnectApiKey() {
  if (!confirm("Bạn có chắc muốn ngắt kết nối API Key không?")) return;
  geminiApiKey = "";
  document.getElementById("geminiApiKey").value = "";
  saveCurrentUserData();
  showApiKeyFormView();
  showToast("🔌 Đã ngắt kết nối Gemini AI.", "success");
}

function showChangeApiKey() {
  showApiKeyFormView();
  document.getElementById("geminiApiKey").value = geminiApiKey;
  document.getElementById("geminiApiKey").focus();
  document.getElementById("geminiApiKey").select();
}

async function testApiKey() {
  if (!geminiApiKey) {
    showToast("Chưa có API Key để kiểm tra!", "error");
    return;
  }

  const btn = document.getElementById("testApiKeyBtn");
  const originalHTML = btn.innerHTML;
  btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> Đang kiểm tra...';
  btn.disabled = true;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Say hello in one word" }] }]
      })
    });

    if (response.ok) {
      showToast("✅ API Key hoạt động tốt! Kết nối thành công.", "success");
    } else if (response.status === 400) {
      showToast("❌ API Key không hợp lệ. Vui lòng kiểm tra lại.", "error");
    } else if (response.status === 403) {
      showToast("🚫 API Key bị từ chối. Kiểm tra quyền truy cập.", "error");
    } else if (response.status === 429) {
      showToast("⏳ Vượt quá giới hạn request. Hãy thử lại sau.", "error");
    } else {
      showToast(`⚠️ Lỗi ${response.status}: ${response.statusText}`, "error");
    }
  } catch (error) {
    showToast("🌐 Không thể kết nối mạng. Kiểm tra kết nối Internet.", "error");
  } finally {
    btn.innerHTML = originalHTML;
    btn.disabled = false;
  }
}

function toggleApiKeyVisibility() {
  const input = document.getElementById("geminiApiKey");
  const icon = document.getElementById("eyeIcon");
  if (input.type === "password") {
    input.type = "text";
    icon.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
  } else {
    input.type = "password";
    icon.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  }
}

function checkApiKeySetup() {
  if (geminiApiKey) {
    showApiKeyConnectedView();
  } else {
    showApiKeyFormView();
  }
}

// Message handling
function appendChatMessage(sender, text, feedback = null) {
  const messagesContainer = document.getElementById("chatMessages");
  
  // Remove welcome guide if message is added
  const welcome = messagesContainer.querySelector(".chat-welcome");
  if (welcome) welcome.remove();

  const msgDiv = document.createElement("div");
  msgDiv.className = `chat-msg ${sender}`;

  let bubbleHTML = `<div class="msg-bubble">${text}`;
  
  if (feedback) {
    let scoreClass = "score-improve";
    if (feedback.score >= 85) scoreClass = "score-excellent";
    else if (feedback.score >= 60) scoreClass = "score-good";

    bubbleHTML += `
      <div class="pronunciation-feedback">
        <span class="pronunciation-score ${scoreClass}">Phát âm: ${feedback.score}/100</span>
        <div><strong>💡 Nhận xét:</strong> ${feedback.comment}</div>
        ${feedback.details ? `<div class="feedback-details">${feedback.details}</div>` : ""}
      </div>
    `;
  }

  bubbleHTML += `</div>`;
  msgDiv.innerHTML = bubbleHTML;
  messagesContainer.appendChild(msgDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Call Gemini API
async function askGemini(promptText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`;

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });
  } catch (networkError) {
    throw new Error("Không thể kết nối mạng. Hãy kiểm tra kết nối Internet của bạn.");
  }

  if (!response.ok) {
    if (response.status === 400) {
      throw new Error("API Key không hợp lệ. Hãy vào phần quản lý API Key để kiểm tra hoặc đổi key mới.");
    } else if (response.status === 403) {
      throw new Error("API Key bị từ chối quyền truy cập. Hãy tạo key mới tại Google AI Studio.");
    } else if (response.status === 429) {
      throw new Error("Vượt quá giới hạn request miễn phí. Hãy đợi 1 phút rồi thử lại.");
    } else {
      throw new Error(`Lỗi máy chủ (${response.status}). Hãy thử lại sau hoặc kiểm tra API Key.`);
    }
  }

  const data = await response.json();

  if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
    throw new Error("AI không trả về kết quả hợp lệ. Hãy thử lại.");
  }

  const textResponse = data.candidates[0].content.parts[0].text;
  try {
    return JSON.parse(textResponse);
  } catch (parseError) {
    throw new Error("Không thể xử lý phản hồi từ AI. Hãy thử lại.");
  }
}

async function sendVoiceMessage(spokenText) {
  appendChatMessage("user", spokenText);

  // Add temporary loading indicator
  const loadingId = "loading-" + Date.now();
  appendChatMessage("ai", "正在 analyze Phát âm của bạn...", null);
  const loadingMsg = document.getElementById("chatMessages").lastChild;
  loadingMsg.id = loadingId;

  // AI analysis prompt for checking pronunciation
  const systemPrompt = `
  You are an expert Chinese teacher evaluating the user's spoken Chinese: "${spokenText}".
  Compare it to correct standard Mandarin and provide feedback in Vietnamese.
  Return a JSON object matching this structure EXACTLY:
  {
    "correct_mandarin": "The standard Chinese representation of what they probably meant",
    "pinyin": "pinyin of the standard Chinese",
    "translation": "Vietnamese translation",
    "score": 85, // out of 100
    "comment": "Một nhận xét ngắn gọn và động viên bằng tiếng Việt về phát âm/thanh điệu của họ",
    "details": "Chi tiết sửa lỗi phát âm hoặc gợi ý bằng tiếng Việt nếu có"
  }
  Make sure it is clean JSON.
  `;

  try {
    const aiFeedback = await askGemini(systemPrompt);
    
    // Remove loading indicator
    document.getElementById(loadingId).remove();

    // Prepare response
    const textResp = `Hệ thống nhận diện bạn vừa nói: <strong>${spokenText}</strong><br>
    Câu chuẩn: <strong>${aiFeedback.correct_mandarin}</strong> (${aiFeedback.pinyin})<br>
    Nghĩa: ${aiFeedback.translation}`;

    appendChatMessage("ai", textResp, {
      score: aiFeedback.score,
      comment: aiFeedback.comment,
      details: aiFeedback.details
    });

    // Speak correct pronunciation
    speakChinese(aiFeedback.correct_mandarin);

  } catch (error) {
    document.getElementById(loadingId).remove();
    appendChatMessage("ai", "Lỗi: " + error.message);
  }
}

async function sendMessage() {
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text) return;

  if (!geminiApiKey) {
    showToast("Vui lòng kết nối Gemini API Key trước!", "error");
    return;
  }

  input.value = "";
  autoResizeChatInput();
  appendChatMessage("user", text);

  const loadingId = "loading-" + Date.now();
  appendChatMessage("ai", "Đang suy nghĩ...", null);
  const loadingMsg = document.getElementById("chatMessages").lastChild;
  loadingMsg.id = loadingId;

  const systemPrompt = `
  You are a Chinese pronunciation and grammar corrector. The user input: "${text}".
  If the text is Vietnamese or requesting learning help, act as a tutor and reply in Vietnamese.
  If it contains Chinese, correct any grammar or tone issues, translate to Vietnamese, provide pinyin.
  Return a JSON object matching this structure:
  {
    "correct_mandarin": "Corrected standard Chinese text",
    "pinyin": "pinyin of corrected text",
    "translation": "Vietnamese translation",
    "score": 100, // score their sentence out of 100
    "comment": "Lời khuyên ngắn bằng tiếng Việt",
    "details": "Giải thích ngữ pháp/từ vựng chi tiết"
  }
  `;

  try {
    const aiFeedback = await askGemini(systemPrompt);
    document.getElementById(loadingId).remove();

    const textResp = `Câu chuẩn: <strong>${aiFeedback.correct_mandarin}</strong> (${aiFeedback.pinyin})<br>
    Nghĩa: ${aiFeedback.translation}`;

    appendChatMessage("ai", textResp, {
      score: aiFeedback.score,
      comment: aiFeedback.comment,
      details: aiFeedback.details
    });

    speakChinese(aiFeedback.correct_mandarin);

  } catch (error) {
    document.getElementById(loadingId).remove();
    appendChatMessage("ai", "Lỗi: " + error.message);
  }
}

function handleChatKeydown(event) {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
}

function autoResizeChatInput() {
  const input = document.getElementById("chatInput");
  input.style.height = "auto";
  input.style.height = (input.scrollHeight) + "px";
}

function sendSuggestion(text) {
  document.getElementById("chatInput").value = text;
  autoResizeChatInput();
  sendMessage();
}

// =====================================================
// INITIALIZATION
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  initParticles();
  renderLessons();
  renderLessonFilter();
  renderVocab();
  renderNotes();
  updateStats();
  randomDailyWord();
  checkApiKeySetup();

  // Add smooth transition to daily word content
  const dailyContent = document.getElementById("dailyWordContent");
  if (dailyContent) {
    dailyContent.style.transition = "opacity 0.3s ease, transform 0.3s ease";
  }

  // Try auto-login silently (app content is always visible)
  tryAutoLogin();

  // Enter key support for auth forms
  document.getElementById('loginPassword').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleLogin();
  });
  document.getElementById('loginUsername').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleLogin();
  });
  document.getElementById('registerPasswordConfirm').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleRegister();
  });
});

