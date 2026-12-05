import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  BarChart3,
  Utensils,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  FileSpreadsheet,
  Store,
  RefreshCw,
  Search,
  Smartphone,
  Edit3,
  Calendar,
  TrendingUp,
  Clock,
  X,
  Phone,
  Users,
  Lock,
  LogOut,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';

// ==========================================
// 0. Firebase Initialization
// ==========================================
let app = null;
let auth = null;
let db = null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

try {
  const firebaseConfig = {
    apiKey: 'AIzaSyB2kb306QBNzn0t2803VIdnUXZwKLaq8Yo',
    authDomain: 'krua-khun-por-pos.firebaseapp.com',
    projectId: 'krua-khun-por-pos',
    storageBucket: 'krua-khun-por-pos.firebasestorage.app',
    messagingSenderId: '1066713886275',
    appId: '1:1066713886275:web:e3750beb39771a19a7eef6',
    measurementId: 'G-BY2L15HDW7',
  };

  if (firebaseConfig && Object.keys(firebaseConfig).length > 0) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (err) {
  console.warn('Firebase init skipped or failed:', err);
}

// ==========================================
// 1. Constants & Menu Data
// ==========================================
const DAYS_OF_WEEK = [
  'อาทิตย์',
  'จันทร์',
  'อังคาร',
  'พุธ',
  'พฤหัสบดี',
  'ศุกร์',
  'เสาร์',
];

const MENU_ITEMS = [
  // ข้าวหน้าต่างๆ
  {
    id: 'r1',
    name: 'ข้าวหมูแดง',
    category: 'rice',
    prices: { M: 50, L: 65 },
    canChangeToKhaoMan: true,
    toppingGroup: 'red_pork',
  },
  {
    id: 'r2',
    name: 'ข้าวหมูกรอบ',
    category: 'rice',
    prices: { M: 60, L: 75 },
    canChangeToKhaoMan: true,
    toppingGroup: 'red_pork',
  },
  {
    id: 'r3',
    name: 'ข้าวหมูแดงหมูกรอบ',
    category: 'rice',
    prices: { M: 70, L: 85 },
    canChangeToKhaoMan: true,
    toppingGroup: 'red_pork',
  },
  {
    id: 'r4',
    name: 'ข้าวมันไก่',
    category: 'rice',
    prices: { M: 50, L: 65 },
    canChangeToKhaoMan: false,
    toppingGroup: 'chicken_rice',
  },
  {
    id: 'r5',
    name: 'ข้าวมันไก่สิงคโปร์',
    category: 'rice',
    prices: { M: 65, L: 80 },
    canChangeToKhaoMan: false,
    noBoxTakeaway: true,
    toppingGroup: 'chicken_rice',
  },
  {
    id: 'r6',
    name: 'ข้าว 3 กษัตริย์',
    category: 'rice',
    prices: { STD: 99 },
    canChangeToKhaoMan: false,
    toppingGroup: 'red_pork',
  },

  // จานสับ
  {
    id: 's1',
    name: 'หมูแดงสับ',
    category: 'sidedish',
    prices: { M: 70, L: 140 },
    canChangeToKhaoMan: false,
  },
  {
    id: 's2',
    name: 'หมูกรอบสับ',
    category: 'sidedish',
    prices: { M: 80, L: 160 },
    canChangeToKhaoMan: false,
  },
  {
    id: 's3',
    name: 'หมูแดงหมูกรอบสับ',
    category: 'sidedish',
    prices: { M: 90, L: 180 },
    canChangeToKhaoMan: false,
  },
  {
    id: 's4',
    name: 'ไก่สับ',
    category: 'sidedish',
    prices: { M: 60, L: 120 },
    canChangeToKhaoMan: false,
  },

  // สุกี้
  {
    id: 'k1',
    name: 'สุกี้หมูหมัก',
    category: 'suki',
    prices: { M: 50, L: 65 },
    hasSoupOption: true,
    toppingGroup: 'suki',
  },
  {
    id: 'k2',
    name: 'สุกี้ไก่',
    category: 'suki',
    prices: { M: 50, L: 65 },
    hasSoupOption: true,
    toppingGroup: 'suki',
  },
  {
    id: 'k3',
    name: 'สุกี้ทะเล',
    category: 'suki',
    prices: { M: 60, L: 75 },
    hasSoupOption: true,
    toppingGroup: 'suki',
  },

  // เครื่องดื่ม
  {
    id: 'd1',
    name: 'น้ำเปล่าขวด',
    category: 'drink',
    prices: { STD: 10 },
    isDrink: true,
  },
  {
    id: 'd2',
    name: 'น้ำอัดลม / น้ำสมุนไพร',
    category: 'drink',
    prices: { STD: 15 },
    isDrink: true,
  },

  // เมนูเสริม
  {
    id: 'e1',
    name: 'ข้าวขาวเปล่า',
    category: 'extra',
    prices: { STD: 10 },
    canChangeToKhaoMan: false,
  },
  {
    id: 'e2',
    name: 'ข้าวมันเปล่า',
    category: 'extra',
    prices: { STD: 15 },
    canChangeToKhaoMan: false,
  },
  {
    id: 'e3',
    name: 'ไข่ต้มเต็มฟอง (Topping)',
    category: 'extra',
    prices: { STD: 10 },
    canChangeToKhaoMan: false,
  },
  {
    id: 'e4',
    name: 'เพิ่มข้าว 30 กรัม (Topping)',
    category: 'extra',
    prices: { STD: 5 },
    canChangeToKhaoMan: false,
  },
  {
    id: 'e5',
    name: 'Topping ไก่',
    category: 'extra',
    prices: { STD: 20 },
    canChangeToKhaoMan: false,
  },
  {
    id: 'e6',
    name: 'Topping หมูกรอบ',
    category: 'extra',
    prices: { STD: 25 },
    canChangeToKhaoMan: false,
  },
  {
    id: 'e7',
    name: 'Topping พริกขิง',
    category: 'extra',
    prices: { STD: 3 },
    canChangeToKhaoMan: false,
  },
  {
    id: 'e8',
    name: 'Topping น้ำจิ้มเต้าเจี้ยว',
    category: 'extra',
    prices: { STD: 3 },
    canChangeToKhaoMan: false,
  },
];

const TOPPING_GROUPS = {
  red_pork: [
    { id: 't_egg', name: 'ไข่ต้มเต็มฟอง', price: 10 },
    { id: 't_rice', name: 'เพิ่มข้าว 30 กรัม', price: 5 },
    { id: 't_red', name: 'Topping หมูแดง', price: 20 },
    { id: 't_crispy', name: 'Topping หมูกรอบ', price: 25 },
    { id: 't_onsen', name: 'ไข่ออนเซ็น', price: 15 },
  ],
  chicken_rice: [
    { id: 't_egg', name: 'ไข่ต้มเต็มฟอง', price: 10 },
    { id: 't_rice', name: 'เพิ่มข้าว 30 กรัม', price: 5 },
    { id: 't_chk', name: 'Topping ไก่', price: 20 },
    { id: 't_crispy', name: 'Topping หมูกรอบ', price: 25 },
    { id: 't_ginger', name: 'พริกขิง', price: 3 },
    { id: 't_sauce', name: 'น้ำจิ้มเต้าเจี้ยว', price: 3 },
  ],
  suki: [{ id: 't_egg', name: 'ไข่ต้มเต็มฟอง', price: 10 }],
};

const CATEGORIES = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'rice', label: 'ข้าวหน้าต่างๆ' },
  { id: 'sidedish', label: 'เมนูจานสับ' },
  { id: 'suki', label: 'สุกี้' },
  { id: 'extra', label: 'เมนูเสริม' },
  { id: 'drink', label: 'เครื่องดื่ม' },
];

// ==========================================
// 2. Helper Functions
// ==========================================
function parseOrderDate(dateStr) {
  try {
    if (!dateStr || typeof dateStr !== 'string') return new Date();
    const parts = dateStr.trim().split(/[\/\-]/);
    if (parts.length === 3) {
      let d, m, y;
      if (parts[0].length === 4) {
        y = parseInt(parts[0], 10);
        m = parseInt(parts[1], 10) - 1;
        d = parseInt(parts[2], 10);
      } else {
        d = parseInt(parts[0], 10);
        m = parseInt(parts[1], 10) - 1;
        y = parseInt(parts[2], 10);
      }
      if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
        if (y > 2400) y -= 543;
        const dt = new Date(y, m, d);
        if (!isNaN(dt.getTime())) return dt;
      }
    }
  } catch (e) {
    // fallback
  }
  return new Date();
}

function generateBillNumber({
  date,
  time,
  channel,
  tableOrCustomer,
  shopeeOrderId,
}) {
  const dt = parseOrderDate(date);
  const yy = String(dt.getFullYear()).slice(-2).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');

  const timeMatch = (time || '12:00').match(/(\d{1,2}):(\d{1,2})/);
  const hh = timeMatch
    ? String(Math.min(23, parseInt(timeMatch[1], 10))).padStart(2, '0')
    : '12';
  const min = timeMatch
    ? String(Math.min(59, parseInt(timeMatch[2], 10))).padStart(2, '0')
    : '00';

  let chCode = 'W';
  if (channel === 'โทรศัพท์สั่ง') chCode = 'C';
  else if (channel === 'ShopeeFood') chCode = 'S';

  let ref4 = '0000';
  if (chCode === 'W') {
    const numMatch = (tableOrCustomer || '').match(/\d+/);
    if (numMatch) ref4 = numMatch[0].slice(-4).padStart(4, '0');
  } else if (chCode === 'S') {
    const numMatch = (shopeeOrderId || '').match(/\d+/g);
    if (numMatch) ref4 = numMatch.join('').slice(-4).padStart(4, '0');
  }

  return `${yy}${mm}${dd}${hh}${min}${chCode}${ref4}`;
}

const DEFAULT_STAFF = [
  { id: 'admin-1', name: 'เจ้าของร้าน (Admin)', role: 'admin', pin: '1234' },
  { id: 'staff-1', name: 'พนักงาน 1', role: 'staff', pin: '0000' },
];

const MOCK_ORDERS = [
  {
    id: 'mock-1',
    billNumber: '2612040912W0001',
    dayOfWeek: 'ศุกร์',
    date: '04/12/2026',
    time: '09:12',
    channel: 'Walk-in',
    tableOrCustomer: 'โต๊ะ 1',
    shopeeOrderId: '',
    appDiscount: 0,
    items: [
      {
        name: 'ข้าวมันไก่',
        size: 'M',
        price: 50,
        quantity: 1,
        packaging: 'ทานที่ร้าน',
        category: 'rice',
      },
      {
        name: 'น้ำเปล่าขวด',
        size: 'STD',
        price: 10,
        quantity: 1,
        packaging: 'ทานที่ร้าน',
        category: 'drink',
      },
    ],
    totalAmount: 60,
    payments: {
      cash: 60,
      transfer: 0,
      thaiplus: 0,
      omsin: 0,
      kbank: 0,
      shopee: 0,
    },
    note: 'ไม่หนัง ไม่เลือด',
  },
  {
    id: 'mock-2',
    billNumber: '2612041230S4821',
    dayOfWeek: 'ศุกร์',
    date: '04/12/2026',
    time: '12:30',
    channel: 'ShopeeFood',
    tableOrCustomer: 'คุณสมชาย',
    shopeeOrderId: '4821',
    appDiscount: 20,
    items: [
      {
        name: 'ข้าวหมูแดงหมูกรอบ',
        size: 'L',
        price: 90,
        quantity: 2,
        packaging: 'กล่อง PP',
        category: 'rice',
      },
    ],
    totalAmount: 160,
    payments: {
      cash: 0,
      transfer: 160,
      thaiplus: 0,
      omsin: 0,
      kbank: 0,
      shopee: 160,
    },
    note: '',
  },
];

// ==========================================
// 3. Main App Component
// ==========================================
export default function App() {
  const [activeTab, setActiveTab] = useState('pos');
  const [editingOrder, setEditingOrder] = useState(null);
  const [toast, setToast] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [user, setUser] = useState(null);

  const [staffList, setStaffList] = useState(DEFAULT_STAFF);
  const [orders, setOrders] = useState([]);

  // 1. Authenticate first
  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        if (
          typeof __initial_auth_token !== 'undefined' &&
          __initial_auth_token
        ) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth error:', err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // 2. Sync Staff & Orders from Cloud Database
  useEffect(() => {
    if (!user || !db) return;

    const staffRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'pos_staff'
    );
    const unsubStaff = onSnapshot(
      staffRef,
      async (snapshot) => {
        if (snapshot.empty) {
          for (const st of DEFAULT_STAFF) {
            await setDoc(
              doc(db, 'artifacts', appId, 'public', 'data', 'pos_staff', st.id),
              st
            );
          }
        } else {
          const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          setStaffList(list);
        }
      },
      (error) => console.error('Staff sync error:', error)
    );

    const ordersRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'pos_orders'
    );
    const unsubOrders = onSnapshot(
      ordersRef,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setOrders(list);
      },
      (error) => console.error('Orders sync error:', error)
    );

    return () => {
      unsubStaff();
      unsubOrders();
    };
  }, [user]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveOrderToDB = async (orderData) => {
    if (!user) return false;
    try {
      if (editingOrder) {
        const orderRef = doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'pos_orders',
          editingOrder.id
        );
        await updateDoc(orderRef, orderData);
        setEditingOrder(null);
        showToast('แก้ไขบิลเรียบร้อยแล้ว!', 'success');
        return true;
      }

      const newOrder = {
        ...orderData,
        createdAt: Date.now(),
        recordedBy: currentUser ? currentUser.name : 'ไม่ระบุ',
      };
      await addDoc(
        collection(db, 'artifacts', appId, 'public', 'data', 'pos_orders'),
        newOrder
      );
      showToast('บันทึกออเดอร์ขึ้นระบบออนไลน์เรียบร้อยแล้ว!', 'success');
      return true;
    } catch (err) {
      console.error('Save order error:', err);
      showToast('เกิดข้อผิดพลาดในการบันทึกบิล', 'error');
      return false;
    }
  };

  const handleStartEditOrder = (order) => {
    if (currentUser?.role !== 'admin') {
      showToast('เฉพาะ Admin เท่านั้นที่แก้ไขบิลได้', 'error');
      return;
    }
    if (String(order.id).startsWith('mock-')) {
      showToast(
        'ไม่สามารถแก้ไขข้อมูลตัวอย่างได้ กรุณาบันทึกบิลจริงก่อน',
        'error'
      );
      return;
    }
    setEditingOrder(order);
    setActiveTab('pos');
  };

  const handleDeleteOrder = async (orderId) => {
    if (currentUser?.role !== 'admin') {
      showToast('เฉพาะ Admin เท่านั้นที่ลบบิลได้', 'error');
      return;
    }
    if (String(orderId).startsWith('mock-')) {
      showToast('ไม่สามารถลบข้อมูลตัวอย่างได้', 'error');
      return;
    }
    if (!user) return;
    try {
      await deleteDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'pos_orders', orderId)
      );
      showToast('ลบบิลเรียบร้อยแล้ว', 'success');
    } catch (err) {
      console.error('Delete order error:', err);
      showToast('เกิดข้อผิดพลาดในการลบบิล', 'error');
    }
  };

  const displayOrders = orders.length > 0 ? orders : MOCK_ORDERS;

  if (!currentUser) {
    return (
      <LoginScreen
        staffList={staffList}
        onLogin={(user) => {
          setCurrentUser(user);
          setActiveTab('pos');
          showToast(`ยินดีต้อนรับ ${user.name}`, 'success');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#006400] text-slate-800 font-sans">
      {/* Top Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-sm sm:text-lg text-slate-800 leading-tight">
                ครัวคุณปอNBLP
              </h1>
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <span>
                  ผู้ใช้งาน:{' '}
                  <strong className="text-slate-700">{currentUser.name}</strong>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                    currentUser.role === 'admin'
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {currentUser.role}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('pos')}
                className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
                  activeTab === 'pos'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">คีย์ออเดอร์</span>
              </button>
              {currentUser.role === 'admin' && (
                <>
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
                      activeTab === 'dashboard'
                        ? 'bg-white text-orange-600 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span className="hidden sm:inline">Dashboard</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('staff')}
                    className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
                      activeTab === 'staff'
                        ? 'bg-white text-orange-600 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span className="hidden sm:inline">จัดการพนักงาน</span>
                  </button>
                </>
              )}
            </div>
            <button
              onClick={() => {
                setCurrentUser(null);
                setEditingOrder(null);
              }}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
              title="ออกจากระบบ"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-bold text-white flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {toast.message}
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-5">
        {activeTab === 'pos' && (
          <QuickPOSScreen
            onSaveOrder={handleSaveOrderToDB}
            editingOrder={editingOrder}
            onCancelEdit={() => setEditingOrder(null)}
          />
        )}
        {activeTab === 'dashboard' && currentUser.role === 'admin' && (
          <AnalyticsDashboard
            orders={displayOrders}
            isMock={orders.length === 0}
            onDeleteOrder={handleDeleteOrder}
            onEditOrder={handleStartEditOrder}
          />
        )}
        {activeTab === 'staff' && currentUser.role === 'admin' && (
          <StaffManagementScreen
            staffList={staffList}
            user={user}
            currentUser={currentUser}
            showToast={showToast}
          />
        )}
      </main>
    </div>
  );
}

function LoginScreen({ staffList, onLogin }) {
  const [selectedId, setSelectedId] = useState(staffList[0]?.id || 'admin-1');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (staffList.length > 0 && !staffList.some((s) => s.id === selectedId)) {
      setSelectedId(staffList[0].id);
    }
  }, [staffList, selectedId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = staffList.find((s) => s.id === selectedId);
    if (!found) {
      setError('ไม่พบข้อมูลผู้ใช้งาน');
      return;
    }
    if (found.pin !== pin) {
      setError('รหัส PIN ไม่ถูกต้อง');
      return;
    }
    onLogin(found);
  };

  return (
    <div className="min-h-screen bg-[#006400] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-200 max-w-md w-full p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-orange-600 rounded-2xl flex items-center justify-center text-white mx-auto shadow-md">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-800">
            เข้าสู่ระบบ POS
          </h1>
          <p className="text-xs text-slate-500">
            เลือกชื่อพนักงานและกรอกรหัส PIN 4 หลัก
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              เลือกผู้ใช้งาน
            </label>
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setError('');
              }}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800"
            >
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role === 'admin' ? 'Admin' : 'Staff'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              รหัส PIN 4 หลัก
            </label>
            <input
              type="password"
              maxLength={4}
              inputMode="numeric"
              placeholder="••••"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, ''));
                setError('');
              }}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-center text-2xl font-extrabold tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {error && (
            <p className="text-xs font-bold text-red-600 text-center">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pin.length < 4}
            className="w-full py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 text-white font-bold rounded-xl shadow-md transition-all"
          >
            เข้าสู่ระบบ
          </button>
        </form>

      </div>
    </div>
  );
}

function StaffManagementScreen({ staffList, user, currentUser, showToast }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('staff');
  const [pin, setPin] = useState('');

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!name.trim() || pin.length !== 4) {
      showToast('กรุณากรอกชื่อและรหัส PIN 4 หลัก', 'error');
      return;
    }
    if (!user) return;
    try {
      const id = `user-${Date.now()}`;
      const newStaff = {
        id,
        name: name.trim(),
        role,
        pin,
      };
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'pos_staff', id),
        newStaff
      );
      setName('');
      setPin('');
      setRole('staff');
      showToast('เพิ่มพนักงานเรียบร้อยแล้ว', 'success');
    } catch (err) {
      console.error('Add staff error:', err);
      showToast('เกิดข้อผิดพลาดในการเพิ่มพนักงาน', 'error');
    }
  };

  const handleDeleteStaff = async (id) => {
    if (id === currentUser.id) {
      showToast('ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่ได้', 'error');
      return;
    }
    if (!user) return;
    try {
      await deleteDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'pos_staff', id)
      );
      showToast('ลบพนักงานเรียบร้อยแล้ว', 'success');
    } catch (err) {
      console.error('Delete staff error:', err);
      showToast('เกิดข้อผิดพลาดในการลบพนักงาน', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm h-fit space-y-4">
        <h2 className="font-bold text-base text-slate-800 flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-orange-600" />
          เพิ่มพนักงานใหม่
        </h2>
        <form onSubmit={handleAddStaff} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              ชื่อพนักงาน
            </label>
            <input
              type="text"
              placeholder="เช่น น้องเอ, พี่บี"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              สิทธิ์การใช้งาน (Role)
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold"
            >
              <option value="staff">Staff (คีย์ออเดอร์อย่างเดียว)</option>
              <option value="admin">
                Admin (ดูยอดขาย/แก้ไขบิล/จัดการพนักงาน)
              </option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              ตั้งรหัส PIN 4 หลัก
            </label>
            <input
              type="text"
              maxLength={4}
              inputMode="numeric"
              placeholder="เช่น 1122"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-sm text-sm"
          >
            บันทึกพนักงาน
          </button>
        </form>
      </div>

      <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="font-bold text-base text-slate-800 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-purple-600" />
            รายชื่อผู้ใช้งานทั้งหมด ({staffList.length} คน)
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {staffList.map((s) => (
            <div
              key={s.id}
              className="p-4 flex items-center justify-between hover:bg-slate-50"
            >
              <div>
                <p className="font-bold text-slate-800 text-sm">{s.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      s.role === 'admin'
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {s.role}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    PIN: {s.pin}
                  </span>
                </div>
              </div>
              <button
                onClick={() => handleDeleteStaff(s.id)}
                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                title="ลบพนักงาน"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 4. Quick POS & Back-Date Entry Screen
// ==========================================
function QuickPOSScreen({ onSaveOrder, editingOrder, onCancelEdit }) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [cart, setCart] = useState([]);
  const [configuringItem, setConfiguringItem] = useState(null);

  const [rememberDate, setRememberDate] = useState(true);
  const [dayOfWeek, setDayOfWeek] = useState('ศุกร์');
  const [date, setDate] = useState(() =>
    new Date().toLocaleDateString('th-TH', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  );
  const [time, setTime] = useState(() =>
    new Date().toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
    })
  );

  const [channel, setChannel] = useState('Walk-in');
  const [tableNumber, setTableNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [shopeeOrderId, setShopeeOrderId] = useState('');
  const [appDiscount, setAppDiscount] = useState('');
  const [note, setNote] = useState('');

  // Split Payment States
  const [payCash, setPayCash] = useState('');
  const [payOmsin, setPayOmsin] = useState('');
  const [payThaiPlus, setPayThaiPlus] = useState('');
  const [payKBank, setPayKBank] = useState('');
  const [payShopee, setPayShopee] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (editingOrder) {
      setDayOfWeek(editingOrder.dayOfWeek || 'จันทร์');
      setDate(editingOrder.date || '');
      setTime(editingOrder.time || '');
      setChannel(editingOrder.channel || 'Walk-in');
      setTableNumber(editingOrder.tableNumber || '');
      setCustomerName(
        editingOrder.customerName || editingOrder.tableOrCustomer || ''
      );
      setShopeeOrderId(editingOrder.shopeeOrderId || '');
      setAppDiscount(
        editingOrder.appDiscount ? String(editingOrder.appDiscount) : ''
      );
      setNote(editingOrder.note || '');
      setCart(
        (editingOrder.items || []).map((it, idx) => ({
          ...it,
          id: it.id || `edit-${idx}`,
        }))
      );
      const p = editingOrder.payments || {};
      setPayCash(p.cash ? String(p.cash) : '');
      setPayOmsin(p.omsin ? String(p.omsin) : '');
      setPayThaiPlus(p.thaiplus ? String(p.thaiplus) : '');
      setPayKBank(p.kbank ? String(p.kbank) : '');
      setPayShopee(p.shopee ? String(p.shopee) : '');
    }
  }, [editingOrder]);

  const liveBillNumber = useMemo(() => {
    return generateBillNumber({
      date,
      time,
      channel,
      tableOrCustomer: tableNumber,
      shopeeOrderId,
    });
  }, [date, time, channel, tableNumber, shopeeOrderId]);

  const filteredMenu = useMemo(() => {
    if (selectedCategory === 'all') return MENU_ITEMS;
    return MENU_ITEMS.filter((m) => m.category === selectedCategory);
  }, [selectedCategory]);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  const discountNum = Number(appDiscount) || 0;
  const totalAmount = Math.max(0, subtotal - discountNum);

  const totalPaid =
    (Number(payCash) || 0) +
    (Number(payOmsin) || 0) +
    (Number(payThaiPlus) || 0) +
    (Number(payKBank) || 0) +
    (Number(payShopee) || 0);

  const handleAddConfiguredItem = (configured) => {
    setCart((prev) => [
      ...prev,
      { ...configured, id: `cart-${Date.now()}-${Math.random()}` },
    ]);
    setConfiguringItem(null);
  };

  const handleQuickAddDrink = (item) => {
    setCart((prev) => [
      ...prev,
      {
        id: `cart-${Date.now()}-${Math.random()}`,
        name: item.name,
        size: 'STD',
        price: item.prices.STD,
        quantity: 1,
        packaging: 'ทานที่ร้าน',
        category: 'drink',
      },
    ]);
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const handleFillFullPayment = (target) => {
    setPayCash(target === 'cash' ? String(totalAmount) : '');
    setPayOmsin(target === 'omsin' ? String(totalAmount) : '');
    setPayThaiPlus(target === 'thaiplus' ? String(totalAmount) : '');
    setPayKBank(target === 'kbank' ? String(totalAmount) : '');
    setPayShopee(target === 'shopee' ? String(totalAmount) : '');
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setIsSaving(true);

    const cashVal = Number(payCash) || 0;
    const omsinVal = Number(payOmsin) || 0;
    const thaiPlusVal = Number(payThaiPlus) || 0;
    const kbankVal = Number(payKBank) || 0;
    const shopeeVal = Number(payShopee) || 0;
    const transferVal = omsinVal + kbankVal + shopeeVal;

    const orderPayload = {
      billNumber: liveBillNumber,
      dayOfWeek,
      date: date.trim() || new Date().toLocaleDateString('th-TH'),
      time: time.trim() || '12:00',
      channel,
      tableNumber: channel === 'Walk-in' ? tableNumber.trim() : '',
      customerName: customerName.trim(),
      tableOrCustomer:
        [
          channel === 'Walk-in' && tableNumber.trim()
            ? `โต๊ะ ${tableNumber.trim()}`
            : '',
          customerName.trim(),
        ]
          .filter(Boolean)
          .join(' - ') ||
        (channel === 'ShopeeFood'
          ? 'ลูกค้า ShopeeFood'
          : channel === 'โทรศัพท์สั่ง'
          ? 'ลูกค้าโทรสั่ง'
          : 'ลูกค้าหน้าร้าน'),
      shopeeOrderId: channel === 'ShopeeFood' ? shopeeOrderId.trim() : '',
      appDiscount: discountNum,
      note: note.trim(),
      items: cart,
      totalAmount,
      payments: {
        cash: totalPaid === 0 ? totalAmount : cashVal,
        transfer: transferVal,
        thaiplus: thaiPlusVal,
        omsin: omsinVal,
        kbank: kbankVal,
        shopee: shopeeVal,
      },
    };

    onSaveOrder(orderPayload);

    setCart([]);
    setTableNumber('');
    setCustomerName('');
    setShopeeOrderId('');
    setAppDiscount('');
    setNote('');
    setPayCash('');
    setPayOmsin('');
    setPayThaiPlus('');
    setPayKBank('');
    setPayShopee('');
    if (!rememberDate) {
      setDate(
        new Date().toLocaleDateString('th-TH', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        })
      );
      setTime(
        new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    }
    setIsSaving(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Menu Selection */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {filteredMenu.map((item) => (
            <button
              key={item.id}
              onClick={() =>
                item.isDrink
                  ? handleQuickAddDrink(item)
                  : setConfiguringItem(item)
              }
              className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm hover:border-orange-400 hover:shadow-md transition-all text-left flex flex-col justify-between"
            >
              <div>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-orange-50 text-orange-600">
                  {CATEGORIES.find((c) => c.id === item.category)?.label}
                </span>
                <h3 className="font-bold text-slate-800 mt-2 text-sm sm:text-base">
                  {item.name}
                </h3>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
                <span>
                  {item.prices.STD
                    ? `฿${item.prices.STD}`
                    : `M ฿${item.prices.M} / L ฿${item.prices.L}`}
                </span>
                <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Plus className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right: Bill Header, Cart & Split Payment */}
      <div className="lg:col-span-5 xl:col-span-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sticky top-20 space-y-3.5">
          {editingOrder && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 flex items-center justify-between">
              <div className="text-xs font-bold text-amber-800">
                กำลังแก้ไขบิล: {editingOrder.billNumber || editingOrder.id}
              </div>
              <button
                onClick={() => {
                  onCancelEdit();
                  setCart([]);
                }}
                className="text-xs font-bold text-red-600 hover:underline flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> ยกเลิก
              </button>
            </div>
          )}

          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div>
              <h2 className="font-bold text-base text-slate-800 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-orange-600" />
                {editingOrder ? 'แก้ไขบิล' : 'บันทึกบิล'}
              </h2>
              <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                เลขที่บิล:{' '}
                <span className="font-bold text-slate-700">
                  {liveBillNumber}
                </span>
              </p>
            </div>
            <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberDate}
                onChange={(e) => setRememberDate(e.target.checked)}
                className="rounded text-orange-600"
              />
              จำวันที่ล่าสุด
            </label>
          </div>

          {/* Date, Day of Week, Time */}
          <div className="grid grid-cols-3 gap-2">
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(e.target.value)}
              className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              {DAYS_OF_WEEK.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="วว/ดด/ปปปป"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
            />
            <input
              type="text"
              placeholder="HH:MM"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
            />
          </div>

          {/* Channel Selector */}
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'Walk-in', label: 'Walk-in', icon: Store },
              { id: 'ShopeeFood', label: 'Shopee (sp)', icon: Smartphone },
              { id: 'โทรศัพท์สั่ง', label: 'โทรสั่ง', icon: Phone },
            ].map((ch) => {
              const Icon = ch.icon;
              return (
                <button
                  key={ch.id}
                  onClick={() => setChannel(ch.id)}
                  className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-all ${
                    channel === ch.id
                      ? 'bg-white text-orange-600 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {ch.label}
                </button>
              );
            })}
          </div>

          {/* Table / Customer / Shopee Order ID */}
          {channel === 'Walk-in' ? (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="เลขโต๊ะ (เช่น 1, 2)"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <input
                type="text"
                placeholder="ชื่อลูกค้า"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          ) : channel === 'โทรศัพท์สั่ง' ? (
            <input
              type="text"
              placeholder="ชื่อลูกค้า / เบอร์โทร"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          ) : (
            <div className="grid grid-cols-2 gap-2 bg-orange-50/60 p-2.5 rounded-xl border border-orange-200">
              <input
                type="text"
                placeholder="เลขออเดอร์ SP (4 หลัก)"
                value={shopeeOrderId}
                onChange={(e) => setShopeeOrderId(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
              />
              <input
                type="text"
                placeholder="ชื่อลูกค้า"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
              />
            </div>
          )}

          {/* Discount */}
          <div className="flex items-center justify-between gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <span className="text-xs font-bold text-slate-600">
              ส่วนลดบิล (฿):
            </span>
            <input
              type="number"
              placeholder="0"
              value={appDiscount}
              onChange={(e) => setAppDiscount(e.target.value)}
              className="w-28 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs text-right text-red-600 font-bold"
            />
          </div>

          {/* Cart Items */}
          <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
            {cart.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-6">
                กดเลือกเมนูทางซ้ายเพื่อเพิ่มรายการ
              </p>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {item.name} ({item.size})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {item.packaging} • ฿{item.price}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateCartQty(item.id, -1)}
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold w-4 text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateCartQty(item.id, 1)}
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Split Payment */}
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                การชำระเงิน (แยกจ่ายได้)
              </span>
              <span className="text-[11px] font-bold text-emerald-600">
                รับแล้ว ฿{totalPaid.toLocaleString()}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                {
                  key: 'cash',
                  label: 'a. เงินสด',
                  val: payCash,
                  set: setPayCash,
                },
                {
                  key: 'thaiplus',
                  label: 'c. ThaiPlus',
                  val: payThaiPlus,
                  set: setPayThaiPlus,
                },
                {
                  key: 'omsin',
                  label: 'b. ออมสิน',
                  val: payOmsin,
                  set: setPayOmsin,
                },
                {
                  key: 'kbank',
                  label: 'b. KBank',
                  val: payKBank,
                  set: setPayKBank,
                },
                {
                  key: 'shopee',
                  label: 'b. ShopeePay',
                  val: payShopee,
                  set: setPayShopee,
                },
              ].map((p) => (
                <div
                  key={p.key}
                  className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-slate-200"
                >
                  <button
                    type="button"
                    onClick={() => handleFillFullPayment(p.key)}
                    className="text-[10px] font-bold text-blue-600 hover:underline whitespace-nowrap"
                    title="กดเพื่อใส่ยอดเต็ม"
                  >
                    {p.label}
                  </button>
                  <input
                    type="number"
                    placeholder="0"
                    value={p.val}
                    onChange={(e) => p.set(e.target.value)}
                    className="w-full text-right text-xs font-bold focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <input
            type="text"
            placeholder="หมายเหตุ (เช่น ไม่ผัก, แยกน้ำ)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />

          {/* Total & Save */}
          <div className="border-t border-slate-200 pt-3 space-y-2">
            {discountNum > 0 && (
              <div className="flex justify-between items-center text-xs text-red-600 font-medium">
                <span>ส่วนลดบิล</span>
                <span>-฿{discountNum.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="font-bold text-slate-700">ยอดสุทธิ</span>
              <span className="text-2xl font-extrabold text-orange-600">
                ฿{totalAmount.toLocaleString()}
              </span>
            </div>

            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || isSaving}
              className="w-full py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
            >
              {isSaving ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
              {editingOrder
                ? `บันทึกการแก้ไข (฿${totalAmount.toLocaleString()})`
                : `บันทึกบิล (฿${totalAmount.toLocaleString()})`}
            </button>
          </div>
        </div>
      </div>

      {/* Step-by-Step Item Config Modal */}
      {configuringItem && (
        <ItemConfigModal
          item={configuringItem}
          onClose={() => setConfiguringItem(null)}
          onConfirm={handleAddConfiguredItem}
        />
      )}
    </div>
  );
}

// ==========================================
// 5. Item Configuration Modal
// ==========================================
function ItemConfigModal({ item, onClose, onConfirm }) {
  const [dineType, setDineType] = useState('ทานที่ร้าน');
  const [bagType, setBagType] = useState('ถุง/ห่อกระดาษ');
  const sizeKeys = Object.keys(item.prices);
  const [size, setSize] = useState(sizeKeys[0]);
  const [isKhaoMan, setIsKhaoMan] = useState(false);
  const [soupType, setSoupType] = useState('น้ำ');
  const [selectedToppings, setSelectedToppings] = useState([]);

  const availableToppings = item.toppingGroup
    ? TOPPING_GROUPS[item.toppingGroup] || []
    : [];

  const toggleTopping = (t) => {
    setSelectedToppings((prev) =>
      prev.some((x) => x.id === t.id)
        ? prev.filter((x) => x.id !== t.id)
        : [...prev, t]
    );
  };

  const basePrice = item.prices[size] || 0;
  const khaoManExtra = item.canChangeToKhaoMan && isKhaoMan ? 5 : 0;
  const boxExtra = dineType === 'กลับบ้าน' && bagType === 'กล่อง PP' ? 5 : 0;
  const toppingExtra = selectedToppings.reduce((s, t) => s + t.price, 0);
  const finalPrice = basePrice + khaoManExtra + boxExtra + toppingExtra;

  const handleConfirm = () => {
    const parts = [item.name];
    if (item.canChangeToKhaoMan && isKhaoMan) parts.push('(ข้าวมัน)');
    if (item.hasSoupOption) parts.push(`(${soupType})`);
    if (selectedToppings.length > 0) {
      parts.push(`+ ${selectedToppings.map((t) => t.name).join(', ')}`);
    }

    onConfirm({
      name: parts.join(' '),
      size,
      price: finalPrice,
      quantity: 1,
      packaging: dineType === 'ทานที่ร้าน' ? 'ทานที่ร้าน' : bagType,
      category: item.category,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-extrabold text-lg text-slate-800">{item.name}</h3>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Dine-in or Takeaway */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-600">1. รูปแบบการรับ</p>
          <div className="grid grid-cols-2 gap-2">
            {['ทานที่ร้าน', 'กลับบ้าน'].map((dt) => (
              <button
                key={dt}
                onClick={() => setDineType(dt)}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  dineType === dt
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {dt}
              </button>
            ))}
          </div>

          {dineType === 'กลับบ้าน' && (
            <div
              className={`grid ${
                item.noBoxTakeaway ? 'grid-cols-1' : 'grid-cols-2'
              } gap-2 pt-1`}
            >
              {(item.noBoxTakeaway
                ? ['ถุง/ห่อกระดาษ']
                : ['ถุง/ห่อกระดาษ', 'กล่อง PP']
              ).map((bt) => (
                <button
                  key={bt}
                  onClick={() => setBagType(bt)}
                  className={`py-2 rounded-xl text-xs font-bold border ${
                    bagType === bt
                      ? bt === 'กล่อง PP'
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {bt === 'กล่อง PP'
                    ? 'กล่อง PP (+5฿)'
                    : 'ถุง / ห่อกระดาษ (ฟรี)'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2. Size */}
        {sizeKeys.length > 1 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600">2. เลือกไซส์</p>
            <div className="grid grid-cols-2 gap-2">
              {sizeKeys.map((sk) => (
                <button
                  key={sk}
                  onClick={() => setSize(sk)}
                  className={`py-2 rounded-xl text-xs font-bold border ${
                    size === sk
                      ? 'bg-orange-600 text-white border-orange-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {sk === 'M' ? 'M ธรรมดา' : 'L พิเศษ'} (฿{item.prices[sk]})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 3. Khao Man / Suki Soup */}
        {item.canChangeToKhaoMan && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600">3. ประเภทข้าว</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setIsKhaoMan(false)}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  !isKhaoMan
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                ข้าวเปล่า (ปกติ)
              </button>
              <button
                onClick={() => setIsKhaoMan(true)}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  isKhaoMan
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                เปลี่ยนเป็นข้าวมัน (+5฿)
              </button>
            </div>
          </div>
        )}

        {item.hasSoupOption && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600">3. น้ำ / แห้ง</p>
            <div className="grid grid-cols-2 gap-2">
              {['น้ำ', 'แห้ง'].map((st) => (
                <button
                  key={st}
                  onClick={() => setSoupType(st)}
                  className={`py-2 rounded-xl text-xs font-bold border ${
                    soupType === st
                      ? 'bg-orange-600 text-white border-orange-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  สุกี้{st}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 4. Toppings */}
        {availableToppings.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600">
              4. Topping เพิ่มเติม
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {availableToppings.map((t) => {
                const active = selectedToppings.some((x) => x.id === t.id);
                return (
                  <button
                    key={t.id}
                    onClick={() => toggleTopping(t)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold border text-left ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {t.name} (+{t.price}฿)
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          onClick={handleConfirm}
          className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-md"
        >
          เพิ่มลงบิล (฿{finalPrice})
        </button>
      </div>
    </div>
  );
}

// ==========================================
// 6. Analytics Dashboard & Order History
// ==========================================
function AnalyticsDashboard({ orders, isMock, onDeleteOrder, onEditOrder }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [timeframe, setTimeframe] = useState('all');
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [hourlyMetric, setHourlyMetric] = useState('all');

  // State สำหรับ Pop-up ค้นหาบิลตามปฏิทินและช่วงเวลา (ชั่วโมง)
  const [showBillSearchModal, setShowBillSearchModal] = useState(false);
  const [billFilterDate, setBillFilterDate] = useState('');
  const [billFilterStartHour, setBillFilterStartHour] = useState('00');
  const [billFilterEndHour, setBillFilterEndHour] = useState('23');

  // State สำหรับเปรียบเทียบเดือนปัจจุบัน กับเดือนที่ผ่านมา
  const currentMonthStr = useMemo(
    () => new Date().toISOString().slice(0, 7),
    []
  );
  const [compareMonth, setCompareMonth] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 7);
  });

  const timeframeOrders = useMemo(() => {
    if (timeframe === 'all') return orders;
    const refDate = new Date(selectedDate);
    refDate.setHours(0, 0, 0, 0);

    return orders.filter((o) => {
      const oDate = parseOrderDate(o.date);
      oDate.setHours(0, 0, 0, 0);
      const diffDays = Math.round((refDate - oDate) / (1000 * 60 * 60 * 24));
      if (timeframe === 'day') return diffDays === 0;
      if (timeframe === 'week') return diffDays >= 0 && diffDays < 7;
      if (timeframe === 'month')
        return (
          oDate.getMonth() === refDate.getMonth() &&
          oDate.getFullYear() === refDate.getFullYear()
        );
      return true;
    });
  }, [orders, timeframe, selectedDate]);

  const comparisonStats = useMemo(() => {
    const refDate = new Date(selectedDate);
    refDate.setHours(0, 0, 0, 0);

    const sumByDate = (targetDate) => {
      return orders.reduce((sum, o) => {
        const d = parseOrderDate(o.date);
        d.setHours(0, 0, 0, 0);
        return d.getTime() === targetDate.getTime()
          ? sum + (o.totalAmount || 0)
          : sum;
      }, 0);
    };

    const yesterday = new Date(refDate);
    yesterday.setDate(refDate.getDate() - 1);
    const lastWeek = new Date(refDate);
    lastWeek.setDate(refDate.getDate() - 7);
    const lastMonth = new Date(refDate);
    lastMonth.setMonth(refDate.getMonth() - 1);

    return {
      todayTotal: sumByDate(refDate),
      yestTotal: sumByDate(yesterday),
      weekTotal: sumByDate(lastWeek),
      monthTotal: sumByDate(lastMonth),
    };
  }, [orders, selectedDate]);

  const stats = useMemo(() => {
    const totalSales = timeframeOrders.reduce(
      (s, o) => s + (o.totalAmount || 0),
      0
    );
    const totalOrders = timeframeOrders.length;
    const avgOrder = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;
    const totalDiscount = timeframeOrders.reduce(
      (s, o) => s + (o.appDiscount || 0),
      0
    );

    let cashTotal = 0;
    let transferTotal = 0;
    let thaiPlusTotal = 0;
    let dineInDishes = 0;
    let takeAwayWrapDishes = 0;
    let ppBoxDishes = 0;

    const itemCounts = {};
    const itemRevenue = {};
    const daySales = {};
    const dayServings = {};
    DAYS_OF_WEEK.forEach((d) => {
      daySales[d] = 0;
      dayServings[d] = 0;
    });
    const hourlySales = {};

    timeframeOrders.forEach((order) => {
      if (order.payments) {
        cashTotal += order.payments.cash || 0;
        transferTotal += order.payments.transfer || 0;
        thaiPlusTotal += order.payments.thaiplus || 0;
      }

      if (order.dayOfWeek && daySales[order.dayOfWeek] !== undefined) {
        daySales[order.dayOfWeek] += order.totalAmount || 0;
      }

      const hourMatch = (order.time || '12:00').match(/^(\d{1,2})/);
      const hour = hourMatch ? `${hourMatch[1].padStart(2, '0')}:00` : '12:00';
      let metricVal = order.totalAmount || 0;
      if (hourlyMetric === 'shopee') {
        metricVal = order.channel === 'ShopeeFood' ? order.totalAmount || 0 : 0;
      } else if (hourlyMetric === 'transfer') {
        metricVal = order.payments ? order.payments.transfer || 0 : 0;
      }
      hourlySales[hour] = (hourlySales[hour] || 0) + metricVal;

      (order.items || []).forEach((item) => {
        const qty = item.quantity || 1;
        const rev = (item.price || 0) * qty;
        itemCounts[item.name] = (itemCounts[item.name] || 0) + qty;
        itemRevenue[item.name] = (itemRevenue[item.name] || 0) + rev;

        if (order.dayOfWeek && dayServings[order.dayOfWeek] !== undefined) {
          dayServings[order.dayOfWeek] += qty;
        }

        if (item.packaging === 'กล่อง PP') ppBoxDishes += qty;
        else if (
          item.packaging === 'ถุง/ห่อกระดาษ' ||
          item.packaging === 'ห่อกลับบ้าน'
        )
          takeAwayWrapDishes += qty;
        else if (item.category !== 'drink') dineInDishes += qty;
      });
    });

    const topItems = Object.entries(itemCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const topRevenueItems = Object.entries(itemRevenue)
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const hourlyData = Object.entries(hourlySales)
      .map(([time, sales]) => ({ time, sales }))
      .sort((a, b) => a.time.localeCompare(b.time));

    const peakHourObj = [...hourlyData].sort(
      (a, b) => b.sales - a.sales
    )[0] || { time: '-', sales: 0 };

    const dayOfWeekData = DAYS_OF_WEEK.map((day) => ({
      day,
      sales: daySales[day],
      servings: dayServings[day],
    }));

    const paymentData = [
      { name: 'a. เงินสด', value: cashTotal, color: '#10b981' },
      { name: 'b. เงินโอน', value: transferTotal, color: '#3b82f6' },
      { name: 'c. ThaiPlus', value: thaiPlusTotal, color: '#6366f1' },
    ].filter((d) => d.value > 0);

    return {
      totalSales,
      totalOrders,
      avgOrder,
      totalDiscount,
      dineInDishes,
      takeAwayWrapDishes,
      ppBoxDishes,
      topItems,
      topRevenueItems,
      hourlyData,
      peakHourObj,
      dayOfWeekData,
      paymentData,
    };
  }, [timeframeOrders, hourlyMetric]);

  // ข้อมูลกราฟเปรียบเทียบเดือนปัจจุบัน กับเดือนที่เลือก
  const monthComparisonData = useMemo(() => {
    const [curY, curM] = currentMonthStr.split('-').map(Number);
    const [cmpY, cmpM] = compareMonth.split('-').map(Number);

    const weeks = [
      { name: 'สัปดาห์ 1 (1-7)', current: 0, compare: 0 },
      { name: 'สัปดาห์ 2 (8-14)', current: 0, compare: 0 },
      { name: 'สัปดาห์ 3 (15-21)', current: 0, compare: 0 },
      { name: 'สัปดาห์ 4 (22-28)', current: 0, compare: 0 },
      { name: 'สัปดาห์ 5 (29-31)', current: 0, compare: 0 },
    ];

    let curTotal = 0;
    let cmpTotal = 0;

    orders.forEach((o) => {
      const d = parseOrderDate(o.date);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const day = d.getDate();
      const weekIdx = Math.min(4, Math.floor((day - 1) / 7));
      const amt = o.totalAmount || 0;

      if (y === curY && m === curM) {
        weeks[weekIdx].current += amt;
        curTotal += amt;
      }
      if (y === cmpY && m === cmpM) {
        weeks[weekIdx].compare += amt;
        cmpTotal += amt;
      }
    });

    return { weeks, curTotal, cmpTotal };
  }, [orders, currentMonthStr, compareMonth]);

  const filteredOrders = useMemo(() => {
    return timeframeOrders.filter((o) => {
      // กรองตามคำค้นหา (เลขที่บิล, โต๊ะ, ลูกค้า, เมนู)
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchText =
          (o.billNumber || '').toLowerCase().includes(q) ||
          (o.tableOrCustomer || '').toLowerCase().includes(q) ||
          (o.shopeeOrderId || '').toLowerCase().includes(q) ||
          (o.note || '').toLowerCase().includes(q) ||
          (o.items || []).some((i) => i.name.toLowerCase().includes(q));
        if (!matchText) return false;
      }

      // กรองตามปฏิทินและช่วงเวลา (ชั่วโมง) จาก Pop-up
      if (billFilterDate) {
        const oDate = parseOrderDate(o.date);
        const targetDate = new Date(billFilterDate);
        if (
          oDate.getFullYear() !== targetDate.getFullYear() ||
          oDate.getMonth() !== targetDate.getMonth() ||
          oDate.getDate() !== targetDate.getDate()
        ) {
          return false;
        }
      }

      if (
        billFilterDate ||
        billFilterStartHour !== '00' ||
        billFilterEndHour !== '23'
      ) {
        const timeMatch = (o.time || '12:00').match(/^(\d{1,2})/);
        const h = timeMatch ? parseInt(timeMatch[1], 10) : 12;
        if (
          h < parseInt(billFilterStartHour, 10) ||
          h > parseInt(billFilterEndHour, 10)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    timeframeOrders,
    searchTerm,
    billFilterDate,
    billFilterStartHour,
    billFilterEndHour,
  ]);

  const exportToCSV = () => {
    const headers = [
      'เลขที่บิล',
      'วัน',
      'วันที่',
      'เวลา',
      'ช่องทาง',
      'โต๊ะ/ลูกค้า',
      'เลขออเดอร์ SP',
      'รายการอาหาร',
      'ส่วนลดบิล',
      'ยอดสุทธิ(บาท)',
      'เงินสด(a)',
      'เงินโอน(b)',
      'ThaiPlus(c)',
      'หมายเหตุ',
    ];
    const rows = orders.map((o) => [
      o.billNumber || '',
      o.dayOfWeek || '',
      o.date,
      o.time,
      o.channel || 'Walk-in',
      `"${(o.tableOrCustomer || '').replace(/"/g, '""')}"`,
      o.shopeeOrderId || '',
      `"${(o.items || [])
        .map(
          (i) =>
            `${i.name}(${i.size})[${i.packaging || 'ทานที่ร้าน'}]x${i.quantity}`
        )
        .join(', ')}"`,
      o.appDiscount || 0,
      o.totalAmount,
      o.payments?.cash || 0,
      o.payments?.transfer || 0,
      o.payments?.thaiplus || 0,
      `"${(o.note || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pos_orders_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  return (
    <div className="space-y-5">
      {isMock && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-2.5 rounded-xl text-xs font-semibold">
          กำลังแสดงข้อมูลตัวอย่าง (เมื่อคุณบันทึกบิลจริงในหน้าคีย์ออเดอร์
          ข้อมูลตัวอย่างจะถูกแทนที่ทันที)
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-orange-600" />
          <span className="text-sm font-bold text-slate-700">
            เลือกวันที่ดูย้อนหลัง:
          </span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700"
          />
        </div>
        <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'all', label: 'ทั้งหมด' },
            { id: 'day', label: 'ประจำวัน' },
            { id: 'week', label: 'ประจำสัปดาห์' },
            { id: 'month', label: 'ประจำเดือน' },
          ].map((tf) => (
            <button
              key={tf.id}
              onClick={() => setTimeframe(tf.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                timeframe === tf.id
                  ? 'bg-white text-orange-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">ยอดขายสุทธิรวม</p>
          <p className="text-2xl font-extrabold text-orange-600 mt-1">
            ฿{stats.totalSales.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            ส่วนลดรวม: ฿{stats.totalDiscount.toLocaleString()}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">
            จำนวนออเดอร์ / AOV
          </p>
          <p className="text-2xl font-extrabold text-slate-800 mt-1">
            {stats.totalOrders} บิล
          </p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">
            AOV เฉลี่ย ฿{stats.avgOrder}/บิล
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-red-500" /> ช่วงเวลาขายดี (Peak)
          </p>
          <p className="text-2xl font-extrabold text-red-600 mt-1">
            {stats.peakHourObj.time}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            ยอดขาย ฿{stats.peakHourObj.sales.toLocaleString()}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">
            ทานร้าน / ห่อ / กล่อง PP
          </p>
          <p className="text-lg font-extrabold text-purple-600 mt-1">
            {stats.dineInDishes} / {stats.takeAwayWrapDishes} /{' '}
            {stats.ppBoxDishes}{' '}
            <span className="text-xs font-normal text-slate-500">จาน</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            รายได้กล่อง PP: ฿{(stats.ppBoxDishes * 5).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Sales Comparison */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-600" />
          เปรียบเทียบยอดขายวันที่เลือก ({selectedDate})
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="bg-orange-50 p-3 rounded-xl border border-orange-100">
            <p className="text-xs text-slate-500">วันที่เลือก</p>
            <p className="text-lg font-extrabold text-orange-600">
              ฿{comparisonStats.todayTotal.toLocaleString()}
            </p>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500">เทียบเมื่อวาน</p>
            <p className="text-lg font-extrabold text-slate-700">
              ฿{comparisonStats.yestTotal.toLocaleString()}
            </p>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500">เทียบสัปดาห์ก่อน</p>
            <p className="text-lg font-extrabold text-slate-700">
              ฿{comparisonStats.weekTotal.toLocaleString()}
            </p>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500">เทียบเดือนก่อน</p>
            <p className="text-lg font-extrabold text-slate-700">
              ฿{comparisonStats.monthTotal.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-bold text-slate-800">
                เปรียบเทียบยอดขายรายเดือน (เดือนปัจจุบัน vs เดือนที่เลือก)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                เดือนปัจจุบัน ({currentMonthStr}):{' '}
                <span className="font-bold text-orange-600">
                  ฿{monthComparisonData.curTotal.toLocaleString()}
                </span>{' '}
                | เดือนที่เลือก ({compareMonth}):{' '}
                <span className="font-bold text-blue-600">
                  ฿{monthComparisonData.cmpTotal.toLocaleString()}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">
                เทียบกับเดือน:
              </span>
              <input
                type="month"
                value={compareMonth}
                onChange={(e) => setCompareMonth(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
              />
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthComparisonData.weeks}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="current"
                  name={`เดือนปัจจุบัน (${currentMonthStr})`}
                  fill="#ea580c"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="compare"
                  name={`เดือนที่เลือก (${compareMonth})`}
                  fill="#3b82f6"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4">
            เมนูขายดี (ตามจำนวนที่สั่ง)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.topItems}
                layout="vertical"
                margin={{ left: 20, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={110}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="จำนวน"
                  fill="#ea580c"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4">
            เมนูยอดขายสูงสุด (ตามยอดเงิน ฿)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.topRevenueItems}
                layout="vertical"
                margin={{ left: 20, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={110}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip />
                <Bar
                  dataKey="revenue"
                  name="ยอดเงิน (฿)"
                  fill="#10b981"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4">
            ยอดขาย &amp; จำนวนเสิร์ฟ (อาทิตย์ - เสาร์)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.dayOfWeekData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 12 }}
                />
                <Tooltip />
                <Legend />
                <Bar
                  yAxisId="left"
                  dataKey="sales"
                  name="ยอดขาย (฿)"
                  fill="#f59e0b"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="servings"
                  name="จำนวนเสิร์ฟ (จาน)"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4">
            สัดส่วนช่องทางชำระเงิน (a / b / c)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.paymentData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {stats.paymentData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h3 className="font-bold text-slate-800">
              ยอดขายตามช่วงเวลา (Peak Hours)
            </h3>
            <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
              {[
                { id: 'all', label: 'ยอดเงินทั้งหมด' },
                { id: 'shopee', label: 'ยอด ShopeeFood' },
                { id: 'transfer', label: 'ยอดเงินโอน' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setHourlyMetric(m.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    hourlyMetric === m.id
                      ? 'bg-white text-red-600 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.hourlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="sales"
                  name="ยอดขาย (฿)"
                  fill="#dc2626"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Order History Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-800">
              ประวัติบิลทั้งหมด ({filteredOrders.length})
            </h3>
            {(billFilterDate ||
              billFilterStartHour !== '00' ||
              billFilterEndHour !== '23') && (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[11px] bg-orange-50 text-orange-700 px-2 py-0.5 rounded-lg font-semibold">
                  กรอง: {billFilterDate || 'ทุกวัน'} ({billFilterStartHour}:00 -{' '}
                  {billFilterEndHour}:59)
                </span>
                <button
                  onClick={() => {
                    setBillFilterDate('');
                    setBillFilterStartHour('00');
                    setBillFilterEndHour('23');
                  }}
                  className="text-[11px] text-red-600 font-bold hover:underline"
                >
                  ล้างตัวกรอง
                </button>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="ค้นหาเลขที่บิล, โต๊ะ, เมนู..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs w-48 sm:w-56"
              />
            </div>
            <button
              onClick={() => setShowBillSearchModal(true)}
              className="px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Calendar className="w-4 h-4" />
              ค้นหาตามปฏิทิน/เวลา
            </button>
            <button
              onClick={exportToCSV}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                <th className="py-3 px-4">เลขที่บิล / เวลา</th>
                <th className="py-3 px-4">ช่องทาง / ลูกค้า</th>
                <th className="py-3 px-4">รายการ</th>
                <th className="py-3 px-4">การชำระเงิน</th>
                <th className="py-3 px-4 text-right">ยอดสุทธิ</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredOrders.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-slate-50 transition-colors"
                >
                  <td className="py-3 px-4 whitespace-nowrap">
                    {order.billNumber && (
                      <div className="text-[11px] font-mono font-bold text-orange-600">
                        {order.billNumber}
                      </div>
                    )}
                    <div className="font-semibold text-slate-800">
                      {order.dayOfWeek || ''} {order.time}
                    </div>
                    <div className="text-xs text-slate-400">{order.date}</div>
                    {order.recordedBy && (
                      <div className="text-[10px] text-slate-400">
                        โดย: {order.recordedBy}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {order.channel}
                    </span>
                    <div className="font-semibold text-slate-800 text-xs mt-1">
                      {order.tableOrCustomer}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {(order.items || []).map((it, idx) => (
                      <div key={idx}>
                        • {it.name} ({it.size}) [{it.packaging}] x{it.quantity}
                      </div>
                    ))}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {order.payments?.cash > 0 && (
                      <div>เงินสด: ฿{order.payments.cash}</div>
                    )}
                    {order.payments?.transfer > 0 && (
                      <div>โอน: ฿{order.payments.transfer}</div>
                    )}
                    {order.payments?.thaiplus > 0 && (
                      <div>ThaiPlus: ฿{order.payments.thaiplus}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-800">
                    ฿{(order.totalAmount || 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => onEditOrder(order)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                        title="แก้ไขบิล"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteOrder(order.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                        title="ลบออเดอร์"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pop-up Modal: ค้นหาบิลตามปฏิทินและช่วงเวลา (ชั่วโมง) */}
      {showBillSearchModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-slate-800 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-orange-600" />
                ค้นหาบิลตามปฏิทิน &amp; ช่วงเวลา
              </h3>
              <button
                onClick={() => setShowBillSearchModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  เลือกวันที่ในปฏิทิน (เว้นว่าง = ทุกวัน)
                </label>
                <input
                  type="date"
                  value={billFilterDate}
                  onChange={(e) => setBillFilterDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    ตั้งแต่ชั่วโมงที่
                  </label>
                  <select
                    value={billFilterStartHour}
                    onChange={(e) => setBillFilterStartHour(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold"
                  >
                    {Array.from({ length: 24 }, (_, i) =>
                      String(i).padStart(2, '0')
                    ).map((h) => (
                      <option key={h} value={h}>
                        {h}:00
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    ถึงชั่วโมงที่
                  </label>
                  <select
                    value={billFilterEndHour}
                    onChange={(e) => setBillFilterEndHour(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold"
                  >
                    {Array.from({ length: 24 }, (_, i) =>
                      String(i).padStart(2, '0')
                    ).map((h) => (
                      <option key={h} value={h}>
                        {h}:59
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  setBillFilterDate('');
                  setBillFilterStartHour('00');
                  setBillFilterEndHour('23');
                  setShowBillSearchModal(false);
                }}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
              >
                ล้างค่า
              </button>
              <button
                onClick={() => setShowBillSearchModal(false)}
                className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-xs"
              >
                ค้นหาบิล
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
