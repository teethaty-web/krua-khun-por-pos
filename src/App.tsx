import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag, BarChart3, Utensils, Plus, Minus, Trash2,
  CheckCircle2, FileSpreadsheet, Store, RefreshCw, Search,
  Smartphone, Edit3, Calendar, TrendingUp, Clock, X, Users, LogOut, Lock, UserPlus, ShieldCheck,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth, signInAnonymously, signInWithCustomToken,
  onAuthStateChanged, type Auth, type User
} from 'firebase/auth';
import {
  getFirestore, collection, doc, setDoc, addDoc,
  updateDoc, deleteDoc, onSnapshot, type Firestore
} from 'firebase/firestore';

declare global {
  interface Window {
    __app_id?: string;
    __initial_auth_token?: string;
  }
}

interface MenuItem {
  id: string;
  name: string;
  category: 'rice' | 'sidedish' | 'suki' | 'drink' | 'extra';
  prices: Record<string, number>;
  canChangeToKhaoMan?: boolean;
  noBoxTakeaway?: boolean;
  hasSoupOption?: boolean;
  toppingGroup?: 'red_pork' | 'chicken_rice' | 'suki';
  isDrink?: boolean;
}

interface ToppingOption {
  id: string;
  name: string;
  price: number;
}

interface CartItem {
  id: string;
  name: string;
  size: string;
  price: number;
  quantity: number;
  packaging: string;
  category: string;
}

interface PaymentBreakdown {
  outsideJob?: number;
  cash: number;
  transfer: number;
  thaiplus: number;
  omsin: number;
  kbank: number;
  shopee: number;
}

interface OrderRecord {
  id: string;
  billNumber?: string;
  dayOfWeek?: string;
  date: string;
  time: string;
  channel: string;
  tableNumber?: string;
  customerName?: string;
  tableOrCustomer: string;
  guestCount?: number;
  shopeeOrderId?: string;
  appDiscount?: number;
  extraCharge?: number;
extraChargeReason?: string;
  items: CartItem[];
  totalAmount: number;
  payments?: PaymentBreakdown;
  note?: string;
  createdAt?: number;
  recordedBy?: string;
}

interface StaffUser {
  id: string;
  name: string;
  role: 'admin' | 'staff';
  pin: string;
}

type BagTypeOption = 'ถุง/ห่อกระดาษ' | 'กล่อง PP';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

const appId: string =
  (typeof window !== 'undefined' && window.__app_id) ||
  (import.meta.env.VITE_APP_ID as string | undefined) ||
  'krua-khun-por-pos';

try {
  const firebaseConfig = {
    apiKey: "AIzaSyB2kb306QBNzn0t2803VIdnUXZwKLaq8Yo",
    authDomain: "krua-khun-por-pos.firebaseapp.com",
    projectId: "krua-khun-por-pos",
    storageBucket: "krua-khun-por-pos.firebasestorage.app",
    messagingSenderId: "1066713886275",
    appId: "1:1066713886275:web:e3750beb39771a19a7eef6",
    measurementId: "G-BY2L15HDW7"
  };

  if (firebaseConfig && Object.keys(firebaseConfig).length > 0) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (err) {
  console.warn('Firebase init skipped or failed:', err);
}

const DAYS_OF_WEEK: string[] = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];

const MENU_ITEMS: MenuItem[] = [
  { id: 'r1', name: 'ข้าวหมูแดง', category: 'rice', prices: { M: 50, L: 65 }, canChangeToKhaoMan: true, toppingGroup: 'red_pork' },
  { id: 'r2', name: 'ข้าวหมูกรอบ', category: 'rice', prices: { M: 60, L: 75 }, canChangeToKhaoMan: true, toppingGroup: 'red_pork' },
  { id: 'r3', name: 'ข้าวหมูแดงหมูกรอบ', category: 'rice', prices: { M: 70, L: 85 }, canChangeToKhaoMan: true, toppingGroup: 'red_pork' },
  { id: 'r4', name: 'ข้าวมันไก่', category: 'rice', prices: { M: 50, L: 65 }, canChangeToKhaoMan: false, toppingGroup: 'chicken_rice' },
  { id: 'r5', name: 'ข้าวมันไก่สิงคโปร์', category: 'rice', prices: { M: 65, L: 80 }, canChangeToKhaoMan: false, noBoxTakeaway: true, toppingGroup: 'chicken_rice' },
  { id: 'r6', name: 'ข้าว 3 กษัตริย์', category: 'rice', prices: { STD: 99 }, canChangeToKhaoMan: false, toppingGroup: 'red_pork' },

  { id: 's1', name: 'หมูแดงสับ', category: 'sidedish', prices: { M: 70, L: 140 }, canChangeToKhaoMan: false },
  { id: 's2', name: 'หมูกรอบสับ', category: 'sidedish', prices: { M: 80, L: 160 }, canChangeToKhaoMan: false },
  { id: 's3', name: 'หมูแดงหมูกรอบสับ', category: 'sidedish', prices: { M: 90, L: 180 }, canChangeToKhaoMan: false },
  { id: 's4', name: 'ไก่สับ', category: 'sidedish', prices: { M: 60, L: 120 }, canChangeToKhaoMan: false },

  { id: 'k1', name: 'สุกี้หมูหมัก', category: 'suki', prices: { M: 50, L: 65 }, hasSoupOption: true, toppingGroup: 'suki' },
  { id: 'k2', name: 'สุกี้ไก่', category: 'suki', prices: { M: 50, L: 65 }, hasSoupOption: true, toppingGroup: 'suki' },
  { id: 'k3', name: 'สุกี้ทะเล', category: 'suki', prices: { M: 60, L: 75 }, hasSoupOption: true, toppingGroup: 'suki' },

  { id: 'd1', name: 'น้ำเปล่าขวด', category: 'drink', prices: { STD: 10 }, isDrink: true },
  { id: 'd2', name: 'น้ำอัดลม / น้ำสมุนไพร', category: 'drink', prices: { STD: 15 }, isDrink: true },

  { id: 'e1', name: 'ข้าวขาวเปล่า', category: 'extra', prices: { STD: 10 }, canChangeToKhaoMan: false },
  { id: 'e2', name: 'ข้าวมันเปล่า', category: 'extra', prices: { STD: 15 }, canChangeToKhaoMan: false },
  { id: 'e3', name: 'ไข่ต้มเต็มฟอง (Topping)', category: 'extra', prices: { STD: 10 }, canChangeToKhaoMan: false },
  { id: 'e4', name: 'เพิ่มข้าว 30 กรัม (Topping)', category: 'extra', prices: { STD: 5 }, canChangeToKhaoMan: false },
  { id: 'e5', name: 'Topping ไก่', category: 'extra', prices: { STD: 20 }, canChangeToKhaoMan: false },
  { id: 'e6', name: 'Topping หมูกรอบ', category: 'extra', prices: { STD: 25 }, canChangeToKhaoMan: false },
  { id: 'e7', name: 'Topping พริกขิง', category: 'extra', prices: { STD: 3 }, canChangeToKhaoMan: false },
  { id: 'e8', name: 'Topping น้ำจิ้มเต้าเจี้ยว', category: 'extra', prices: { STD: 3 }, canChangeToKhaoMan: false },
  { id: 'e9', name: 'Topping หมูแดง', category: 'extra', prices: { STD: 20 }, canChangeToKhaoMan: false }

];
    const TOPPING_GROUPS: Record<'red_pork' | 'chicken_rice' | 'suki', ToppingOption[]> = {
      red_pork: [
        { id: 't_egg', name: 'ไข่ต้มเต็มฟอง', price: 10 },
        { id: 't_rice', name: 'เพิ่มข้าว 30 กรัม', price: 5 },
        { id: 't_red', name: 'Topping หมูแดง', price: 20 },
        { id: 't_crispy', name: 'Topping หมูกรอบ', price: 25 },
        { id: 't_chk_boiled', name: 'Topping ไก่ต้ม', price: 20 },
        { id: 't_onsen', name: 'ไข่ออนเซ็น', price: 15 },
      ],
      chicken_rice: [
        { id: 't_egg', name: 'ไข่ต้มเต็มฟอง', price: 10 },
        { id: 't_rice', name: 'เพิ่มข้าว 30 กรัม', price: 5 },
        { id: 't_chk', name: 'Topping ไก่', price: 20 },
        { id: 't_red', name: 'Topping หมูแดง', price: 20 },
        { id: 't_crispy', name: 'Topping หมูกรอบ', price: 25 },
        { id: 't_onsen', name: 'ไข่ออนเซ็น', price: 15 },
        { id: 't_ginger', name: 'พริกขิง', price: 3 },
        { id: 't_sauce', name: 'น้ำจิ้มเต้าเจี้ยว', price: 3 },
      ],
      suki: [
        { id: 't_egg', name: 'ไข่ต้มเต็มฟอง', price: 10 },
        { id: 't_egg_raw', name: 'ไข่ไก่', price: 10 },
        { id: 't_onsen', name: 'ไข่ออนเซ็น', price: 15 },
      ],
    };
const CATEGORIES: { id: string; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'rice', label: 'ข้าวหน้าต่างๆ' },
  { id: 'sidedish', label: 'เมนูจานสับ' },
  { id: 'suki', label: 'สุกี้' },
  { id: 'extra', label: 'เมนูเสริม' },
  { id: 'drink', label: 'เครื่องดื่ม' }
];

function parseOrderDate(dateStr?: string): Date {
  try {
    if (!dateStr || typeof dateStr !== 'string') return new Date();
    const parts = dateStr.trim().split(/[/-]/);
    if (parts.length === 3) {
      let d: number;
      let m: number;
      let y: number;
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
  } catch {
    // fallback
  }
  return new Date();
}

function generateBillNumber({
  date,
  time,
  channel,
  tableOrCustomer,
  shopeeOrderId
}: {
  date: string;
  time: string;
  channel: string;
  tableOrCustomer?: string;
  shopeeOrderId?: string;
}): string {
  const dt = parseOrderDate(date);
  const yy = String(dt.getFullYear()).slice(-2).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');

  const timeMatch = (time || '12:00').match(/(\d{1,2}):(\d{1,2})/);
  const hh = timeMatch ? String(Math.min(23, parseInt(timeMatch[1], 10))).padStart(2, '0') : '12';
  const min = timeMatch ? String(Math.min(59, parseInt(timeMatch[2], 10))).padStart(2, '0') : '00';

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

const DEFAULT_STAFF: StaffUser[] = [
  { id: 'admin-1', name: 'เจ้าของร้าน (Admin)', role: 'admin', pin: '1234' },
  { id: 'staff-1', name: 'พนักงาน 1', role: 'staff', pin: '0000' }
];

const MOCK_ORDERS: OrderRecord[] = [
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
      { id: 'm1', name: 'ข้าวมันไก่', size: 'M', price: 50, quantity: 1, packaging: 'ทานที่ร้าน', category: 'rice' },
      { id: 'm2', name: 'น้ำเปล่าขวด', size: 'STD', price: 10, quantity: 1, packaging: 'ทานที่ร้าน', category: 'drink' }
    ],
    totalAmount: 60,
    payments: { cash: 60, transfer: 0, thaiplus: 0, omsin: 0, kbank: 0, shopee: 0 },
    note: 'ไม่หนัง ไม่เลือด'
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
      { id: 'm3', name: 'ข้าวหมูแดงหมูกรอบ', size: 'L', price: 90, quantity: 2, packaging: 'กล่อง PP', category: 'rice' }
    ],
    totalAmount: 160,
    payments: { cash: 0, transfer: 160, thaiplus: 0, omsin: 0, kbank: 0, shopee: 160 },
    note: ''
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'pos' | 'dashboard' | 'staff'>('pos');
  const [editingOrder, setEditingOrder] = useState<OrderRecord | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const [staffList, setStaffList] = useState<StaffUser[]>(DEFAULT_STAFF);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  useEffect(() => {
    const firebaseAuth = auth;
    if (!firebaseAuth) return;
    const initAuth = async () => {
      try {
        const initialToken = typeof window !== 'undefined' ? window.__initial_auth_token : undefined;
        if (initialToken) {
          await signInWithCustomToken(firebaseAuth, initialToken);
        } else {
          await signInAnonymously(firebaseAuth);
        }
      } catch (err) {
        console.error('Auth error:', err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(firebaseAuth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const firestoreDb = db;
    if (!user || !firestoreDb) return;

    const staffRef = collection(firestoreDb, 'artifacts', appId, 'public', 'data', 'pos_staff');
    const unsubStaff = onSnapshot(
      staffRef,
      async (snapshot) => {
        try {
          if (snapshot.empty) {
            for (const st of DEFAULT_STAFF) {
              await setDoc(doc(firestoreDb, 'artifacts', appId, 'public', 'data', 'pos_staff', st.id), st);
            }
          } else {
            const list: StaffUser[] = snapshot.docs.map((d) => {
              const data = d.data() as Partial<StaffUser>;
              return {
                id: d.id,
                name: String(data.name ?? 'ผู้ใช้งาน'),
                role: data.role === 'admin' ? 'admin' : 'staff',
                pin: String(data.pin ?? '0000')
              };
            });
            setStaffList(list);
          }
        } catch (err) {
          console.error('Staff snapshot processing error:', err);
        }
      },
      (error) => console.error('Staff sync error:', error)
    );

    const ordersRef = collection(firestoreDb, 'artifacts', appId, 'public', 'data', 'pos_orders');
    const unsubOrders = onSnapshot(
      ordersRef,
      (snapshot) => {
        try {
          const list: OrderRecord[] = snapshot.docs.map((d) => {
            const data = d.data() as Partial<OrderRecord>;
            return {
              id: d.id,
              billNumber: data.billNumber ? String(data.billNumber) : undefined,
              dayOfWeek: data.dayOfWeek ? String(data.dayOfWeek) : undefined,
              date: String(data.date ?? ''),
              time: String(data.time ?? '12:00'),
              channel: String(data.channel ?? 'Walk-in'),
              tableNumber: data.tableNumber ? String(data.tableNumber) : '',
              customerName: data.customerName ? String(data.customerName) : '',
              tableOrCustomer: String(data.tableOrCustomer ?? 'ลูกค้าหน้าร้าน'),
              shopeeOrderId: data.shopeeOrderId ? String(data.shopeeOrderId) : '',
              appDiscount: Number(data.appDiscount ?? 0),
              extraCharge: Number(data.extraCharge ?? 0),
  extraChargeReason: String(data.extraChargeReason ?? ''),
              items: Array.isArray(data.items) ? data.items : [],
              totalAmount: Number(data.totalAmount ?? 0),
              payments: data.payments,
              note: String(data.note ?? ''),
              createdAt: Number(data.createdAt ?? 0),
              recordedBy: data.recordedBy ? String(data.recordedBy) : undefined
            };
          });
          list.sort((a, b) => Number(b.createdAt ?? 0) - Number(a.createdAt ?? 0));
          setOrders(list);
        } catch (err) {
          console.error('Orders snapshot processing error:', err);
        }
      },
      (error) => console.error('Orders sync error:', error)
    );

    return () => {
      unsubStaff();
      unsubOrders();
    };
  }, [user]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveOrderToDB = async (orderData: Omit<OrderRecord, 'id'>): Promise<boolean> => {
    const firestoreDb = db;
    if (!user || !firestoreDb) return false;
    try {
      if (editingOrder) {
        const orderRef = doc(firestoreDb, 'artifacts', appId, 'public', 'data', 'pos_orders', editingOrder.id);
        await updateDoc(orderRef, { ...orderData });
        setEditingOrder(null);
        showToast('แก้ไขบิลเรียบร้อยแล้ว!', 'success');
        return true;
      }

      const newOrder: Omit<OrderRecord, 'id'> = {
        ...orderData,
        createdAt: Date.now(),
        recordedBy: currentUser ? currentUser.name : 'ไม่ระบุ'
      };
      await addDoc(collection(firestoreDb, 'artifacts', appId, 'public', 'data', 'pos_orders'), newOrder);
      showToast('บันทึกออเดอร์ขึ้นระบบออนไลน์เรียบร้อยแล้ว!', 'success');
      return true;
    } catch (err) {
      console.error('Save order error:', err);
      showToast('เกิดข้อผิดพลาดในการบันทึกบิล', 'error');
      return false;
    }
  };
  const [orderIdToDelete, setOrderIdToDelete] = useState<string | null>(null);
  const handleStartEditOrder = (order: OrderRecord) => {
    if (currentUser?.role !== 'admin') {
      showToast('เฉพาะ Admin เท่านั้นที่แก้ไขบิลได้', 'error');
      return;
    }
    if (String(order.id).startsWith('mock-')) {
      showToast('ไม่สามารถแก้ไขข้อมูลตัวอย่างได้ กรุณาบันทึกบิลจริงก่อน', 'error');
      return;
    }
    setEditingOrder(order);
    setActiveTab('pos');
  };

  const handleDeleteOrder = async (orderId: string) => {
    const firestoreDb = db;
    if (currentUser?.role !== 'admin') {
      showToast('เฉพาะ Admin เท่านั้นที่ลบบิลได้', 'error');
      return;
    }
    if (String(orderId).startsWith('mock-')) {
      showToast('ไม่สามารถลบข้อมูลตัวอย่างได้', 'error');
      return;
    }
    if (!user || !firestoreDb) return;
    try {
      await deleteDoc(doc(firestoreDb, 'artifacts', appId, 'public', 'data', 'pos_orders', orderId));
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
        onLogin={(loggedUser) => {
          setCurrentUser(loggedUser);
          setActiveTab('pos');
          showToast(`ยินดีต้อนรับ ${loggedUser.name}`, 'success');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen text-slate-900" style={{ backgroundColor: '#006400' }}>
      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-sm font-medium ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          {toast.message}
        </div>
      )}

      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold leading-tight">ครัวคุณป้อ POS</h1>
              <p className="text-xs text-slate-500">
                ผู้ใช้งาน: <span className="font-medium text-slate-700">{currentUser.name}</span> ({currentUser.role})
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('pos')}
              className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 transition ${
                activeTab === 'pos' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              คีย์บิล POS
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 transition ${
                activeTab === 'dashboard' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Dashboard
            </button>

            {currentUser.role === 'admin' && (
              <button
                type="button"
                onClick={() => setActiveTab('staff')}
                className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 transition ${
                  activeTab === 'staff' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Users className="w-4 h-4" />
                พนักงาน
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setCurrentUser(null);
                setEditingOrder(null);
              }}
              className="px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center gap-1"
            >
              <LogOut className="w-4 h-4" />
              ออก
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-3 sm:p-5">
        {activeTab === 'pos' && (
          <QuickPOSScreen orders={orders}
          showToast={showToast}
            onSaveOrder={handleSaveOrderToDB}
            editingOrder={editingOrder}
            onCancelEdit={() => setEditingOrder(null)}
          />
        )}

        {activeTab === 'dashboard' && (
          <AnalyticsDashboard
            orders={displayOrders}
            isMock={orders.length === 0}
            onDeleteOrder={(orderId) => setOrderIdToDelete(orderId)}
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
      {orderIdToDelete && (
     <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
       <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 space-y-4">
         <div className="text-center space-y-2">
           <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 text-xl font-bold">
             !
           </div>
           <h3 className="text-lg font-bold text-slate-800">
             คุณจะลบบิลนี้จริงๆ ใช่ป่ะ?
           </h3>
           <p className="text-sm text-slate-500">
             บิลเลขที่{' '}
             <span className="font-semibold text-slate-700">
               {displayOrders.find((o) => o.id === orderIdToDelete)?.billNumber || orderIdToDelete}
             </span>
             <br />
             ลบแล้วไม่สามารถกู้คืนได้นะครับ
           </p>
         </div>

         <div className="flex gap-3 pt-2">
           <button
             type="button"
             onClick={() => setOrderIdToDelete(null)}
             className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
           >
             ยกเลิก
           </button>
           <button
             type="button"
             onClick={async () => {
               await handleDeleteOrder(orderIdToDelete);
               setOrderIdToDelete(null);
             }}
             className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-700 transition"
           >
             ยืนยันลบบิล
           </button>
         </div>
       </div>
     </div>
   )}
    </div>
  );
}

function LoginScreen({ staffList, onLogin }: { staffList: StaffUser[]; onLogin: (user: StaffUser) => void }) {
  const [selectedId, setSelectedId] = useState<string>(staffList[0]?.id || 'admin-1');
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (staffList.length > 0 && !staffList.some(s => s.id === selectedId)) {
      setSelectedId(staffList[0].id);
    }
  }, [staffList, selectedId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = staffList.find(s => s.id === selectedId);
    if (!found) {
      setError('ไม่พบข้อมูลผู้ใช้งาน');
      return;
    }
    if (found.pin !== pin) {
      setError('รหัส PIN ไม่ถูกต้อง');
      return;
    }
    setError('');
    onLogin(found);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: '#006400' }}>
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white rounded-2xl shadow-md border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">เข้าสู่ระบบ POS</h2>
            <p className="text-xs text-slate-500">เลือกบัญชีและกรอกรหัส PIN 4 หลัก</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">ผู้ใช้งาน</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {staffList.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name} ({st.role})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">รหัส PIN</label>
          <input
            type="password"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="••••"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-center tracking-widest text-lg"
          />
        </div>

        {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition"
        >
          เข้าสู่ระบบ
        </button>
      </form>
    </div>
  );
}

function StaffManagementScreen({
  staffList,
  user,
  currentUser,
  showToast
}: {
  staffList: StaffUser[];
  user: User | null;
  currentUser: StaffUser;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [name, setName] = useState<string>('');
  const [role, setRole] = useState<'admin' | 'staff'>('staff');
  const [pin, setPin] = useState<string>('');

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const firestoreDb = db;
    if (!name.trim() || pin.length !== 4) {
      showToast('กรุณากรอกชื่อและรหัส PIN 4 หลัก', 'error');
      return;
    }
    const normalizedNewName = name.trim().toLowerCase();
const isDuplicateStaff = staffList.some(
  (staff) => (staff.name || '').trim().toLowerCase() === normalizedNewName
);

if (isDuplicateStaff) {
  showToast('มีชื่อพนักงานนี้อยู่ในระบบแล้ว', 'error');
  return;
}

    if (!user || !firestoreDb) return;
    try {
      const id = `user-${Date.now()}`;
      const newStaff: StaffUser = {
        id,
        name: name.trim(),
        role,
        pin
      };
      await setDoc(doc(firestoreDb, 'artifacts', appId, 'public', 'data', 'pos_staff', id), newStaff);
      setName('');
      setPin('');
      setRole('staff');
      showToast('เพิ่มพนักงานเรียบร้อยแล้ว', 'success');
    } catch (err) {
      console.error('Add staff error:', err);
      showToast('เกิดข้อผิดพลาดในการเพิ่มพนักงาน', 'error');
    }
  };

  const handleDeleteStaff = async (id: string) => {
    const firestoreDb = db;
    if (id === currentUser.id) {
      showToast('ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่ได้', 'error');
      return;
    }
    if (!user || !firestoreDb) return;
    try {
      await deleteDoc(doc(firestoreDb, 'artifacts', appId, 'public', 'data', 'pos_staff', id));
      showToast('ลบพนักงานเรียบร้อยแล้ว', 'success');
    } catch (err) {
      console.error('Delete staff error:', err);
      showToast('เกิดข้อผิดพลาดในการลบพนักงาน', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <form onSubmit={handleAddStaff} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="text-base font-bold flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-amber-500" />
          เพิ่มบัญชีพนักงาน
        </h2>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="ชื่อพนักงาน"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value === 'admin' ? 'admin' : 'staff')}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="staff">Staff (คีย์บิล)</option>
          <option value="admin">Admin (จัดการระบบ)</option>
        </select>
        <input
          type="text"
          maxLength={4}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          placeholder="รหัส PIN 4 หลัก"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <button type="submit" className="w-full py-2 rounded-xl bg-amber-500 text-white text-sm font-semibold">
          บันทึกพนักงาน
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="text-base font-bold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          รายชื่อผู้ใช้งาน ({staffList.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {staffList.map((st) => (
            <div key={st.id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <p className="font-medium">{st.name}</p>
                <p className="text-xs text-slate-500">สิทธิ์: {st.role} | PIN: {st.pin}</p>
              </div>
              {st.id !== currentUser.id && (
                <button
                  type="button"
                  onClick={() => handleDeleteStaff(st.id)}
                  className="text-xs px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                >
                  ลบ
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function QuickPOSScreen({
  onSaveOrder,
  editingOrder,
  onCancelEdit,
  orders,
  showToast
}: {
  onSaveOrder: (orderData: Omit<OrderRecord, 'id'>) => Promise<boolean>;
  editingOrder: OrderRecord | null;
  onCancelEdit: () => void;
  orders: OrderRecord[];
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [configuringItem, setConfiguringItem] = useState<MenuItem | null>(null);
  const [drinkSubModalItem, setDrinkSubModalItem] = useState<MenuItem | null>(null);

  const [rememberDate, setRememberDate] = useState<boolean>(true);
  const [dayOfWeek, setDayOfWeek] = useState<string>('ศุกร์');
  const [date, setDate] = useState<string>(() => new Date().toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }));
  const [time, setTime] = useState<string>(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const toInputDateValue = (rawDate: string): string => {
    const dt = parseOrderDate(rawDate);
    if (isNaN(dt.getTime())) return '';
    const yyyy = String(dt.getFullYear());
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };
  const [channel, setChannel] = useState<string>('');

  const [tableNumber, setTableNumber] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState<boolean>(false);

const pastCustomerNames = useMemo(() => {
  const seen = new Set<string>();
  const names: string[] = [];
  (orders || []).forEach((o) => {
    const rawName = (o.customerName || '').trim();
    if (rawName && !seen.has(rawName)) {
      seen.add(rawName);
      names.push(rawName);
    }
  });
  return names;
}, [orders]);

const filteredCustomerSuggestions = useMemo(() => {
  const query = customerName.trim().toLowerCase();
  if (!query) return [];
  return pastCustomerNames
    .filter((name) => name.toLowerCase().includes(query) && name.toLowerCase() !== query)
    .slice(0, 6);
}, [customerName, pastCustomerNames]);

  const [guestCount, setGuestCount] = useState<string>('');
  const [shopeeOrderId, setShopeeOrderId] = useState<string>('');
  const [appDiscount, setAppDiscount] = useState<string>('');
  const [extraCharge, setExtraCharge] = useState<string>('');
const [extraChargeReason, setExtraChargeReason] = useState<string>('');
  const [note, setNote] = useState<string>('');
const isChannelSelected = channel !== '';
const isShopeeChannel = channel === 'Shopee' || channel === 'ShopeeFood';
const isOutsideJobChannel = channel === 'งานนอก';

  const [payCash, setPayCash] = useState<string>('');
  const [payOmsin, setPayOmsin] = useState<string>('');
  const [payThaiPlus, setPayThaiPlus] = useState<string>('');
  const [payKBank, setPayKBank] = useState<string>('');
  const [payOutsideJob, setPayOutsideJob] = useState<string>('');
  const [payShopee, setPayShopee] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [showConfirmEditModal, setShowConfirmEditModal] = useState<boolean>(false);

  useEffect(() => {
    if (editingOrder) {
      setDayOfWeek(editingOrder.dayOfWeek || 'จันทร์');
      setDate(editingOrder.date || '');
      setTime(editingOrder.time || '');
      setChannel(editingOrder.channel || 'Walk-in');
      setTableNumber(editingOrder.tableNumber || '');
      setCustomerName(editingOrder.customerName || editingOrder.tableOrCustomer || '');
      setGuestCount(editingOrder.guestCount ? String(editingOrder.guestCount) : '');
      setShopeeOrderId(editingOrder.shopeeOrderId || '');
      setAppDiscount(editingOrder.appDiscount ? String(editingOrder.appDiscount) : '');
      setExtraCharge(editingOrder.extraCharge ? String(editingOrder.extraCharge) : '');
setExtraChargeReason(editingOrder.extraChargeReason || '');
      setNote(editingOrder.note || '');
      setCart((editingOrder.items || []).map((it, idx) => ({ ...it, id: it.id || `edit-${idx}` })));
      const p: PaymentBreakdown = editingOrder.payments || { cash: 0, transfer: 0, thaiplus: 0, omsin: 0, kbank: 0, shopee: 0 };
      setPayCash(p.cash ? String(p.cash) : '');
      setPayOmsin(p.omsin ? String(p.omsin) : '');
      setPayThaiPlus(p.thaiplus ? String(p.thaiplus) : '');
      setPayOutsideJob(p.outsideJob ? String(p.outsideJob) : '');
      setPayKBank(p.kbank ? String(p.kbank) : '');
      setPayShopee(p.shopee ? String(p.shopee) : '');
    }
  }, [editingOrder]);

  const liveBillNumber = useMemo(() => {
    return generateBillNumber({ date, time, channel, tableOrCustomer: tableNumber, shopeeOrderId });
  }, [date, time, channel, tableNumber, shopeeOrderId]);
  useEffect(() => {
    if (isOutsideJobChannel) {
      setTableNumber('');
      setGuestCount('');
      setPayCash('');
      setPayOmsin('');
      setPayThaiPlus('');
      setPayKBank('');
      setPayShopee('');
    } else {
      setPayOutsideJob('');
    }
  }, [isOutsideJobChannel]);

  const filteredMenu = useMemo(() => {
    if (selectedCategory === 'all') return MENU_ITEMS;
    return MENU_ITEMS.filter(m => m.category === selectedCategory);
  }, [selectedCategory]);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0), 0);
  }, [cart]);

  const discountNum = Number(appDiscount) || 0;
const extraChargeNum = Number(extraCharge) || 0;
const totalAmount = Math.max(0, subtotal - discountNum + extraChargeNum);

  const totalPaid =
    (Number(payCash) || 0) +
    (Number(payOmsin) || 0) +
    (Number(payThaiPlus) || 0) +
    (Number(payKBank) || 0) +
    (Number(payShopee) || 0) +
   (Number(payOutsideJob) || 0);

  const handleAddConfiguredItem = (configured: Omit<CartItem, 'id'>) => {
    setCart(prev => [...prev, { ...configured, id: `cart-${Date.now()}-${Math.random()}` }]);
    setConfiguringItem(null);
  };
  const handleQuickAddDrink = (item: MenuItem) => {
    if (item.id === 'd2') {
      setDrinkSubModalItem(item);
      return;
    }
    setCart(prev => [
      ...prev,
      {
        id: `cart-${Date.now()}-${Math.random()}`,
        name: item.name,
        size: 'STD',
        price: Number(item.prices.STD ?? 10),
        quantity: 1,
        packaging: isShopeeChannel ? 'กลับบ้าน' : 'ทานที่ร้าน',
        category: 'drink'
      }
    ]);
  };
  
  const handleSelectSubDrink = (subDrinkName: string, price = 15) => {
    setCart(prev => [
      ...prev,
      {
        id: `cart-${Date.now()}-${Math.random()}`,
        name: `น้ำอัดลม/สมุนไพร (${subDrinkName})`,
        size: 'STD',
        price,
        quantity: 1,
        packaging: isShopeeChannel ? 'กลับบ้าน' : 'ทานที่ร้าน',
        category: 'drink'
      }
    ]);
    setDrinkSubModalItem(null);
  };
 

  const updateCartQty = (id: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item => {
          if (item.id === id) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const handleFillFullPayment = (target: 'cash' | 'omsin' | 'thaiplus' | 'kbank' | 'shopee') => {
    setPayCash(target === 'cash' ? String(totalAmount) : '');
    setPayOmsin(target === 'omsin' ? String(totalAmount) : '');
    setPayThaiPlus(target === 'thaiplus' ? String(totalAmount) : '');
    setPayKBank(target === 'kbank' ? String(totalAmount) : '');
    setPayShopee(target === 'shopee' ? String(totalAmount) : '');
  };
  const enteredPaymentTotal = Math.round(
    (
      (Number(payCash) || 0) +
      (Number(payKBank) || 0) +
      (Number(payOmsin) || 0) +
      (Number(payThaiPlus) || 0) +
      (Number(payShopee) || 0) +
      (Number(payOutsideJob) || 0)
    ) * 100
  ) / 100;
  const paymentDiff = Math.round((totalAmount - enteredPaymentTotal) * 100) / 100;
  const isPaymentExact = paymentDiff === 0; 
  
  const isWalkInOrPhone = channel === 'Walk-in' || channel === 'โทรศัพท์สั่ง'; 
  
  const hasTableOrCustomer =
  isOutsideJobChannel ||
    String(tableNumber || '').trim().length > 0 ||
    String(customerName || '').trim().length > 0;
    const hasValidGuestCount = !isWalkInOrPhone || isOutsideJobChannel || Number(guestCount) >= 1;

  useEffect(() => {
    if (isShopeeChannel) {
      setPayCash('');
      setPayKBank('');
      setGuestCount('');
      setPayOmsin('');
    } else if (isWalkInOrPhone) {
      setPayShopee('');
    }
  }, [isShopeeChannel, isWalkInOrPhone]);

  const handleMoneyChange = (
    rawValue: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    if (rawValue === '') {
      setter('');
      return;
    }
    const cleaned = rawValue.replace(/-/g, '');
    const num = Number(cleaned);
    if (!Number.isNaN(num) && num >= 0) {
      setter(cleaned);
    }
  };

  const preventMinusKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === '-' || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsSaving(true);

    try {
      const cashVal = Number(payCash) || 0;
      const omsinVal = Number(payOmsin) || 0;
      const thaiPlusVal = Number(payThaiPlus) || 0;
      const kbankVal = Number(payKBank) || 0;
      const shopeeVal = Number(payShopee) || 0;
      const transferVal = omsinVal + kbankVal + shopeeVal;

      const orderPayload: Omit<OrderRecord, 'id'> = {
        billNumber: liveBillNumber,
        dayOfWeek,
        date: date.trim() || new Date().toLocaleDateString('th-TH'),
        time: time.trim() || '12:00',
        channel,
        tableNumber: channel === 'Walk-in' ? tableNumber.trim() : '',
        customerName: customerName.trim(),
        guestCount: isWalkInOrPhone ? (Number(guestCount) || 0) : 0,
        tableOrCustomer:
          [
            channel === 'Walk-in' && tableNumber.trim() ? `โต๊ะ ${tableNumber.trim()}` : '',
            customerName.trim()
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
        extraCharge: extraChargeNum,
  extraChargeReason: extraChargeReason.trim(),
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
          outsideJob: Number(payOutsideJob) || 0

        }
      };
      const targetBillNumber = String(orderPayload.billNumber || '').trim();
      const isDuplicateBill = (orders || []).some(
        (ord) =>
          String(ord.billNumber || '').trim() === targetBillNumber &&
          (!editingOrder || ord.id !== editingOrder.id)
      );
      
      if (isDuplicateBill) {
        showToast('มีการคีย์ใบนี้แล้วนะ', 'error');
        return;
      }

      await onSaveOrder(orderPayload);

      setCart([]);
      setTableNumber('');
      setGuestCount(''); 
      setCustomerName('');
      setShopeeOrderId('');
      setAppDiscount('');
      setExtraCharge('');
  setExtraChargeReason('');
      setNote('');
      setPayCash('');
      setPayOmsin('');
      setPayThaiPlus('');
      setPayKBank('');
      setPayShopee('');
      setPayOutsideJob('');
      if (!rememberDate) {
        setDate(new Date().toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }));
        setTime(new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }));
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">เลขที่บิล: <strong className="text-slate-800">{liveBillNumber}</strong></span>
            {editingOrder && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700"
              >
                setPayOutsideJob('');
                ยกเลิกการแก้ไข
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white">
              {DAYS_OF_WEEK.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <input
              type="date"
              value={toInputDateValue(date)}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) return;
                const [yStr, mStr, dStr] = val.split('-');
                const yearNum = Number(yStr);
                const monthNum = Number(mStr);
                const dayNum = Number(dStr);
                const dt = new Date(yearNum, monthNum - 1, dayNum);
                if (!isNaN(dt.getTime())) {
                  setDayOfWeek(DAYS_OF_WEEK[dt.getDay()]);
                  setDate(`${String(dayNum).padStart(2, '0')}/${String(monthNum).padStart(2, '0')}/${yearNum}`);
                }
              }}
              className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
            />
            <div className="flex items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs">
              <select
                aria-label="ชั่วโมง"
                value={(time || '12:00').slice(0, 2)}
                onChange={(e) => {
                  const currentMin = ((time || '12:00').split(':')[1] || '00').slice(0, 2).padStart(2, '0');
                  setTime(`${e.target.value}:${currentMin}`);
                }}
                className="bg-transparent font-medium text-slate-800 focus:outline-none cursor-pointer"
              >
                {Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0')).map((hh) => (
                  <option key={hh} value={hh}>{hh}</option>
                ))}
              </select>
              <span className="font-semibold text-slate-500">:</span>
              <select
                aria-label="นาที"
                value={((time || '12:00').split(':')[1] || '00').slice(0, 2).padStart(2, '0')}
                onChange={(e) => {
                  const currentHour = ((time || '12:00').split(':')[0] || '12').padStart(2, '0').slice(0, 2);
                  setTime(`${currentHour}:${e.target.value}`);
                }}
                className="bg-transparent font-medium text-slate-800 focus:outline-none cursor-pointer"
              >
                {Array.from({ length: 60 }, (_, m) => String(m).padStart(2, '0')).map((mm) => (
                  <option key={mm} value={mm}>{mm}</option>
                ))}
              </select>
            </div>
            <select value={channel} onChange={(e) => setChannel(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white">
              <option value="Walk-in">Walk-in</option>
              <option value="โทรศัพท์สั่ง">โทรศัพท์สั่ง</option>
              <option value="ShopeeFood">ShopeeFood</option>
              <option value="งานนอก">งานนอก</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {channel === 'Walk-in' && (
              <input type="text" value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} placeholder="เลขโต๊ะ" className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs" />
            )}
           <div className="relative">
  <input
    type="text"
    value={customerName}
    onFocus={() => setShowCustomerSuggestions(true)}
    onBlur={() => {
      setTimeout(() => setShowCustomerSuggestions(false), 150);
    }}
    onChange={(e) => {
      setCustomerName(e.target.value);
      setShowCustomerSuggestions(true);
    }}
    placeholder="ชื่อลูกค้า"
    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
  />
  {showCustomerSuggestions && filteredCustomerSuggestions.length > 0 && (
    <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
      {filteredCustomerSuggestions.map((suggestedName) => (
        <button
          key={suggestedName}
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            setCustomerName(suggestedName);
            setShowCustomerSuggestions(false);
          }}
          className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-amber-50 hover:text-amber-700 transition border-b border-slate-100 last:border-b-0 flex items-center justify-between"
        >
          <span>{suggestedName}</span>
          <span className="text-[10px] text-slate-400">ลูกค้าเดิม</span>
        </button>
      ))}
    </div>
  )}
</div>

            {isWalkInOrPhone && !isOutsideJobChannel && (
  <input
    type="number"
    min="1"
    onKeyDown={preventMinusKey}
    value={guestCount}
    onChange={(e) => handleMoneyChange(e.target.value, setGuestCount)}
    placeholder="จำนวนลูกค้า (คน)"
    className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
  />
)}
            {channel === 'ShopeeFood' && (
              <input type="text" value={shopeeOrderId} onChange={(e) => setShopeeOrderId(e.target.value)} placeholder="เลขออเดอร์ ShopeeFood" className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs" />
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={rememberDate} onChange={(e) => setRememberDate(e.target.checked)} />
            จำวันที่และเวลาไว้สำหรับบิลถัดไป
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                selectedCategory === cat.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        {!isChannelSelected && (
  <div className="mb-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-sm font-semibold text-amber-700 text-center">
    ⚠️ กรุณาเลือก "ประเภทการใช้บริการ" ด้านบนก่อนเลือกเมนู
  </div>
)}
        <div className={`grid grid-cols-2 sm:grid-cols-3 gap-2.5 transition ${!isChannelSelected ? 'pointer-events-none opacity-40 select-none' : ''}`}>
          {filteredMenu.map((item) => {
            const firstPrice = Object.values(item.prices)[0] ?? 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setConfiguringItem(item)}
                className="text-left bg-white hover:border-amber-400 border border-slate-200 rounded-2xl p-3.5 transition flex flex-col justify-between"
              >
                <span className="font-semibold text-sm text-slate-800">{item.name}</span>
                <span className="text-xs text-amber-600 font-bold mt-2">เริ่มต้น {firstPrice} บาท</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 space-y-4 h-fit">
        <h2 className="text-base font-bold">รายการในบิล ({cart.length})</h2>

        {cart.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">ยังไม่มีรายการอาหารในบิล</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl p-2.5 text-xs">
                <div>
                  <p className="font-semibold text-slate-800">{item.name}</p>
                  <p className="text-slate-500">ไซส์ {item.size} • {item.packaging} • {item.price}฿</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => updateCartQty(item.id, -1)} className="w-6 h-6 rounded-lg bg-white border flex items-center justify-center">
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-bold w-5 text-center">{item.quantity}</span>
                  <button type="button" onClick={() => updateCartQty(item.id, 1)} className="w-6 h-6 rounded-lg bg-white border flex items-center justify-center">
                    <Plus className="w-3 h-3" />
                  </button>
                  <button type="button" onClick={() => setCart(prev => prev.filter(x => x.id !== item.id))} className="text-rose-500 ml-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 text-xs">
        <input
    type="number"
    min="0"
    onKeyDown={preventMinusKey}
    value={appDiscount}
    onChange={(e) => handleMoneyChange(e.target.value, setAppDiscount)}
    placeholder="ส่วนลดบิล (บาท)"
    className="rounded-xl border border-slate-300 px-2.5 py-2"
  />
          <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="หมายเหตุ" className="rounded-xl border border-slate-300 px-2.5 py-2" />
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-600">การชำระเงิน</span>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => handleFillFullPayment('cash')} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">เงินสดเต็ม</button>
              <button type="button" onClick={() => handleFillFullPayment('kbank')} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">โอนเต็ม</button>
              <button type="button" onClick={() => handleFillFullPayment('omsin')} className="px-2 py-0.5 rounded bg-pink-50 text-pink-700 font-medium">โอนออมสินเต็ม</button>
              <button type="button" onClick={() => handleFillFullPayment('shopee')} className="px-2 py-0.5 rounded bg-orange-50 text-orange-700 font-medium">Shopeeเต็ม</button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
    <input
      type="number"
      min="0"
      disabled={isOutsideJobChannel || isShopeeChannel}
      onKeyDown={preventMinusKey}
      value={payCash}
      onChange={(e) => handleMoneyChange(e.target.value, setPayCash)}
      placeholder="เงินสด"
      className="rounded-xl border border-slate-300 px-2.5 py-1.5 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
    />
    <input
      type="number"
      min="0"
      disabled={isOutsideJobChannel || isShopeeChannel}
      onKeyDown={preventMinusKey}
      value={payKBank}
      onChange={(e) => handleMoneyChange(e.target.value, setPayKBank)}
      placeholder="โอน KBank"
      className="rounded-xl border border-slate-300 px-2.5 py-1.5 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
    />
    <input
      type="number"
      min="0"
      disabled={isOutsideJobChannel || isShopeeChannel}
      onKeyDown={preventMinusKey}
      value={payOmsin}
      onChange={(e) => handleMoneyChange(e.target.value, setPayOmsin)}
      placeholder="โอนออมสิน"
      className="rounded-xl border border-slate-300 px-2.5 py-1.5 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
    />
    <input
      type="number"
      min="0" disabled={isOutsideJobChannel}
      onKeyDown={preventMinusKey}
      value={payThaiPlus}
      onChange={(e) => handleMoneyChange(e.target.value, setPayThaiPlus)}
      placeholder="ThaiPlus"
      className="rounded-xl border border-slate-300 px-2.5 py-1.5 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
    />
    <input
      type="number"
      min="0"
      disabled={isOutsideJobChannel || isWalkInOrPhone}
      onKeyDown={preventMinusKey}
      value={payShopee}
      onChange={(e) => handleMoneyChange(e.target.value, setPayShopee)}
      placeholder="ShopeeFood"
      className="rounded-xl border border-slate-300 px-2.5 py-1.5 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
    />
  </div>
{isOutsideJobChannel && (
  <input
    type="number"
    min="0"
    onKeyDown={preventMinusKey}
    value={payOutsideJob}
    onChange={(e) => handleMoneyChange(e.target.value, setPayOutsideJob)}
    placeholder="งานนอก (บาท)"
    className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5"
  />
)}
        </div>

        <div className="border-t border-slate-200 pt-3 space-y-1">
  <div className="flex items-center justify-between">
    <span className="text-sm font-semibold">ยอดสุทธิ</span>
    <span className="text-xl font-bold text-amber-600">{totalAmount.toLocaleString()} บาท</span>
  </div>
  <div className="flex items-center justify-between text-xs">
    <span className="text-slate-500">ยอดที่กรอกรวม: {enteredPaymentTotal.toLocaleString()} บาท</span>
    {paymentDiff > 0 ? (
      <span className="font-semibold text-rose-600">ยังขาดอีก {paymentDiff.toLocaleString()} บาท</span>
    ) : paymentDiff < 0 ? (
      <span className="font-semibold text-rose-600">เกินไป {Math.abs(paymentDiff).toLocaleString()} บาท</span>
    ) : (
      <span className="font-semibold text-emerald-600">ยอดครบพอดี ✓</span>
    )}
  </div>
</div>
{!hasTableOrCustomer && (
  <p className="text-xs font-medium text-rose-600 text-center mb-1.5">
    กรุณากรอกเลขโต๊ะ หรือชื่อลูกค้าอย่างน้อย 1 อย่างก่อนบันทึกบิล
  </p>
)}
{isWalkInOrPhone && !hasValidGuestCount && (
  <p className="text-xs font-medium text-rose-600 text-center mb-1.5">
    กรุณาระบุจำนวนลูกค้า (อย่างน้อย 1 คน) ก่อนบันทึกบิล
  </p>
)}

        <button
          type="button"
          disabled={cart.length === 0 || isSaving || !isPaymentExact || !hasTableOrCustomer || !hasValidGuestCount}
          onClick={() => {
            if (editingOrder) {
              setShowConfirmEditModal(true);
            } else {
              handleCheckout();
            }
          }}
          className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-bold text-sm transition"
        >
          {isSaving ? 'กำลังบันทึก...' : editingOrder ? 'บันทึกการแก้ไขบิล' : 'บันทึกบิล'}
        </button>
      </div>

      {configuringItem && (
        <ItemConfigModal
          item={configuringItem}
          onClose={() => setConfiguringItem(null)}
          onConfirm={handleAddConfiguredItem}
          isShopeeChannel={isShopeeChannel}
        />
      )}
      {showConfirmEditModal && editingOrder && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 space-y-4">
      <div className="text-center space-y-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600 text-xl font-bold">
          !
        </div>
        <h3 className="text-lg font-bold text-slate-800">
          บันทึกการแก้ไขบิล
        </h3>
        <p className="text-sm text-slate-500">
          ยืนยันการบันทึกการแก้ไขบิลเลขที่{' '}
          <span className="font-semibold text-slate-700">
            {editingOrder.billNumber || editingOrder.id}
          </span>{' '}
          ใช่หรือไม่ครับ?
        </p>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={() => setShowConfirmEditModal(false)}
          className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
        >
          ยกเลิก
        </button>
        <button
          type="button"
          onClick={async () => {
            setShowConfirmEditModal(false);
            await handleCheckout();
          }}
          className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-white hover:bg-amber-600 transition"
        >
          บันทึกการแก้ไขบิล
        </button>
      </div>
    </div>
  </div>
)}
{drinkSubModalItem && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-base text-slate-800">เลือกเครื่องดื่ม (15฿)</h3>
        <button
          type="button"
          onClick={() => setDrinkSubModalItem(null)}
          className="text-slate-400 hover:text-slate-600"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2">
        {(['Coke', 'Coke Zero', 'น้ำเก๊กฮวย', 'น้ำกระเจี๊ยบ', 'น้ำลำใย'] as const).map((drinkName) => (
          <button
            key={drinkName}
            type="button"
            onClick={() => handleSelectSubDrink(drinkName, 15)}
            className="w-full flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:border-amber-500 hover:bg-amber-50 hover:text-amber-800 transition"
          >
            <span>{drinkName}</span>
            <span className="font-bold text-amber-600">15 ฿</span>
          </button>
        ))}
      </div>
    </div>
  </div>
)}
    </div>
  );
}

function ItemConfigModal({
  item,
  onClose,
  
  onConfirm,
  isShopeeChannel
}: {
  item: MenuItem;
  onClose: () => void;
  onConfirm: (itemData: Omit<CartItem, 'id'>) => void;
  isShopeeChannel?: boolean;
}) {
  const [dineType, setDineType] = useState<'ทานที่ร้าน' | 'กลับบ้าน'>(
    isShopeeChannel ? 'กลับบ้าน' : 'ทานที่ร้าน'
  );
  const [bagType, setBagType] = useState<BagTypeOption>('ถุง/ห่อกระดาษ');
  const sizeKeys = Object.keys(item.prices);
  const [size, setSize] = useState<string>(sizeKeys[0]);
  const [isKhaoMan, setIsKhaoMan] = useState<boolean>(false);
  const [soupType, setSoupType] = useState<'น้ำ' | 'แห้ง'>('น้ำ');
  const [selectedSubDrink, setSelectedSubDrink] = useState<string>('Coke');

  const [selectedToppings, setSelectedToppings] = useState<ToppingOption[]>([]);

  const availableToppings = item.toppingGroup ? (TOPPING_GROUPS[item.toppingGroup] || []) : [];

  const toggleTopping = (t: ToppingOption) => {
    setSelectedToppings(prev =>
      prev.some(x => x.id === t.id) ? prev.filter(x => x.id !== t.id) : [...prev, t]
    );
  };

  const basePrice = Number(item.prices[size] || 0);
  const khaoManExtra = (item.canChangeToKhaoMan && isKhaoMan) ? 5 : 0;
  const boxExtra = (dineType === 'กลับบ้าน' && bagType === 'กล่อง PP') ? 5 : 0;
  const toppingExtra = selectedToppings.reduce((s, t) => s + Number(t.price || 0), 0);
  const finalPrice = basePrice + khaoManExtra + boxExtra + toppingExtra;

  const bagOptions: BagTypeOption[] = item.noBoxTakeaway
    ? ['ถุง/ห่อกระดาษ']
    : ['ถุง/ห่อกระดาษ', 'กล่อง PP'];

    const handleConfirm = () => {
      const parts = [item.name];
      if (item.id === 'd2' && selectedSubDrink) {
        parts.push(`(${selectedSubDrink})`);
      }
      if (item.canChangeToKhaoMan && isKhaoMan) parts.push('(ข้าวมัน)');
      if (item.hasSoupOption) parts.push(`(${soupType})`);
      if (selectedToppings.length > 0) {
        parts.push('+ ' + selectedToppings.map(t => t.name).join(', '));
      }
      onConfirm({
        name: parts.join(' '),
        size,
        price: finalPrice,
        quantity: 1,
        packaging: dineType === 'ทานที่ร้าน' ? 'ทานที่ร้าน' : bagType,
        category: item.category
      });
    };
      

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base">{item.name}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2">
          {sizeKeys.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setSize(sz)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                size === sz ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {sz} ({item.prices[sz]}฿)
            </button>
          ))}
        </div>

        <div className="flex gap-2">
        {(isShopeeChannel ? (['กลับบ้าน'] as const) : (['ทานที่ร้าน', 'กลับบ้าน'] as const)).map((dt) => (
            <button
              key={dt}
              type="button"
              onClick={() => setDineType(dt)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                dineType === dt ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {dt}
            </button>
          ))}
        </div>
        {item.id === 'd2' && (
  <div className="space-y-1.5">
    <div className="text-xs font-medium text-slate-600">เลือกชนิดเครื่องดื่ม (15฿)</div>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
      {(['Coke', 'Coke Zero', 'น้ำเก๊กฮวย', 'น้ำกระเจี๊ยบ', 'น้ำลำใย'] as const).map((subDrink) => (
        <button
          key={subDrink}
          type="button"
          onClick={() => setSelectedSubDrink(subDrink)}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border text-left transition ${
            selectedSubDrink === subDrink
              ? 'bg-amber-500 text-white border-amber-500'
              : 'bg-white text-slate-700 border-slate-200 hover:border-amber-400'
          }`}
        >
          {subDrink} (15฿)
        </button>
      ))}
    </div>
  </div>
)}


        {dineType === 'กลับบ้าน' && (
          <div className="flex gap-2">
            {bagOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setBagType(opt)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                  bagType === opt ? 'bg-amber-100 text-amber-900 border-amber-400' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {opt} {opt === 'กล่อง PP' ? '(+5฿)' : ''}
              </button>
            ))}
          </div>
        )}

        {item.canChangeToKhaoMan && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={isKhaoMan} onChange={(e) => setIsKhaoMan(e.target.checked)} />
            เปลี่ยนเป็นข้าวมัน (+5฿)
          </label>
        )}

        {item.hasSoupOption && (
          <div className="flex gap-2">
            {(['น้ำ', 'แห้ง'] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSoupType(sp)}
                className={`px-3 py-1 rounded-lg text-xs border ${
                  soupType === sp ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {sp}
              </button>
            ))}
          </div>
        )}

        {availableToppings.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-600">ท็อปปิ้งเพิ่มเติม</p>
            <div className="flex flex-wrap gap-1.5">
              {availableToppings.map((t) => {
                const active = selectedToppings.some(x => x.id === t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTopping(t)}
                    className={`px-2.5 py-1 rounded-lg text-xs border ${
                      active ? 'bg-amber-500 text-white border-amber-500' : 'bg-slate-50 text-slate-700 border-slate-200'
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
          type="button"
          onClick={handleConfirm}
          className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm"
        >
          เพิ่มลงบิล ({finalPrice} บาท)
        </button>
      </div>
    </div>
  );
}

function AnalyticsDashboard({
  orders,
  isMock,
  onDeleteOrder,
  onEditOrder
}: {
  orders: OrderRecord[];
  isMock: boolean;
  onDeleteOrder: (orderId: string) => void;
  onEditOrder: (order: OrderRecord) => void;
}) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedStaff, setSelectedStaff] = useState<string>('ALL');
  const [timeframe, setTimeframe] = useState<'all' | 'day' | 'week' | 'month'>('all');
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [hourlyMetric, setHourlyMetric] = useState<'all' | 'shopee' | 'transfer'>('all');

  const [billFilterDate, setBillFilterDate] = useState<string>('');
  const [billFilterStartHour, setBillFilterStartHour] = useState<string>('00');
  const [billFilterEndHour, setBillFilterEndHour] = useState<string>('23');
  const staffOptions = useMemo(() => {
    const names = new Set<string>();
  
    // 1. ดึงจากผู้คีย์บิลในรายการ orders ทั้งหมด
    (orders || []).forEach((o: any) => {
      if (o.recordedBy && String(o.recordedBy).trim()) {
        names.add(String(o.recordedBy).trim());
      }
    });
  
    // 2. ถ้าใน AnalyticsDashboard มีรับรายชื่อผู้ใช้/พนักงานเข้ามา (เช่น users) ให้ปลดคอมเมนต์และแก้ชื่อตัวแปรให้ตรงครับ
    // (users || []).forEach((u: any) => {
    //   const uName = u?.name || u?.username || u;
    //   if (uName && String(uName).trim()) {
    //     names.add(String(uName).trim());
    //   }
    // });
  
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'th'));
  }, [orders]);

  const currentMonthStr = useMemo(() => new Date().toISOString().slice(0, 7), []);
  const [compareMonth, setCompareMonth] = useState<string>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 7);
  });

  const timeframeOrders = useMemo(() => {
    if (timeframe === 'all') return orders;
    const refDate = new Date(selectedDate);
    refDate.setHours(0, 0, 0, 0);

    return orders.filter(o => {
      const oDate = parseOrderDate(o.date);
      oDate.setHours(0, 0, 0, 0);
      const diffDays = Math.round((refDate.getTime() - oDate.getTime()) / (1000 * 60 * 60 * 24));
      if (timeframe === 'day') return diffDays === 0;
      if (timeframe === 'week') return diffDays >= 0 && diffDays < 7;
      if (timeframe === 'month') return oDate.getMonth() === refDate.getMonth() && oDate.getFullYear() === refDate.getFullYear();
      return true;
    });
  }, [orders, timeframe, selectedDate]);

  const stats = useMemo(() => {
    const totalSales = timeframeOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const totalOrders = timeframeOrders.length;
    const avgOrder = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;
    const totalDiscount = timeframeOrders.reduce((s, o) => s + Number(o.appDiscount || 0), 0);

    let cashTotal = 0;
    let transferTotal = 0;
    let thaiPlusTotal = 0;
    let dineInDishes = 0;
    let takeAwayWrapDishes = 0;
    let ppBoxDishes = 0;

    const itemCounts: Record<string, number> = {};
    const itemRevenue: Record<string, number> = {};
    const daySales: Record<string, number> = {};
    const dayServings: Record<string, number> = {};
    DAYS_OF_WEEK.forEach(d => { daySales[d] = 0; dayServings[d] = 0; });
    const hourlySales: Record<string, number> = {};

    timeframeOrders.forEach(order => {
      const orderAmt = Number(order.totalAmount || 0);
      if (order.payments) {
        cashTotal += Number(order.payments.cash || 0);
        transferTotal += Number(order.payments.transfer || 0);
        thaiPlusTotal += Number(order.payments.thaiplus || 0);
      }

      if (order.dayOfWeek && daySales[order.dayOfWeek] !== undefined) {
        daySales[order.dayOfWeek] += orderAmt;
      }

      const hourMatch = (order.time || '12:00').match(/^(\d{1,2})/);
      const hour = hourMatch ? `${hourMatch[1].padStart(2, '0')}:00` : '12:00';
      let metricVal = orderAmt;
      if (hourlyMetric === 'shopee') {
        metricVal = order.channel === 'ShopeeFood' ? orderAmt : 0;
      } else if (hourlyMetric === 'transfer') {
        metricVal = order.payments ? Number(order.payments.transfer || 0) : 0;
      }
      hourlySales[hour] = (hourlySales[hour] || 0) + metricVal;

      (order.items || []).forEach(item => {
        const qty = Number(item.quantity || 1);
        const rev = Number(item.price || 0) * qty;
        itemCounts[item.name] = (itemCounts[item.name] || 0) + qty;
        itemRevenue[item.name] = (itemRevenue[item.name] || 0) + rev;

        if (order.dayOfWeek && dayServings[order.dayOfWeek] !== undefined) {
          dayServings[order.dayOfWeek] += qty;
        }

        if (item.packaging === 'กล่อง PP') ppBoxDishes += qty;
        else if (item.packaging === 'ถุง/ห่อกระดาษ' || item.packaging === 'ห่อกลับบ้าน') takeAwayWrapDishes += qty;
        else if (item.category !== 'drink') dineInDishes += qty;
      });
    });

    const topItems = Object.entries(itemCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const hourlyData = Object.entries(hourlySales)
      .map(([time, sales]) => ({ time, sales }))
      .sort((a, b) => a.time.localeCompare(b.time));

    const dayOfWeekData = DAYS_OF_WEEK.map(day => ({
      day,
      sales: daySales[day],
      servings: dayServings[day]
    }));

    const paymentData = [
      { name: 'เงินสด', value: cashTotal, color: '#10b981' },
      { name: 'เงินโอน', value: transferTotal, color: '#3b82f6' },
      { name: 'ThaiPlus', value: thaiPlusTotal, color: '#6366f1' }
    ].filter(d => d.value > 0);

    return {
      totalSales, totalOrders, avgOrder, totalDiscount,
      dineInDishes, takeAwayWrapDishes, ppBoxDishes,
      topItems, hourlyData, dayOfWeekData, paymentData
    };
  }, [timeframeOrders, hourlyMetric]);

  const monthComparisonData = useMemo(() => {
    const [curY, curM] = currentMonthStr.split('-').map(Number);
    const [cmpY, cmpM] = compareMonth.split('-').map(Number);

    const weeks = [
      { name: 'สัปดาห์ 1', current: 0, compare: 0 },
      { name: 'สัปดาห์ 2', current: 0, compare: 0 },
      { name: 'สัปดาห์ 3', current: 0, compare: 0 },
      { name: 'สัปดาห์ 4', current: 0, compare: 0 },
      { name: 'สัปดาห์ 5', current: 0, compare: 0 }
    ];

    orders.forEach(o => {
      const d = parseOrderDate(o.date);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const day = d.getDate();
      const weekIdx = Math.min(4, Math.floor((day - 1) / 7));
      const amt = Number(o.totalAmount || 0);

      if (y === curY && m === curM) weeks[weekIdx].current += amt;
      if (y === cmpY && m === cmpM) weeks[weekIdx].compare += amt;
    });

    return weeks;
  }, [orders, currentMonthStr, compareMonth]);

  const filteredOrders = useMemo(() => {
    return timeframeOrders.filter(o => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchText =
          (o.billNumber || '').toLowerCase().includes(q) ||
          (o.tableOrCustomer || '').toLowerCase().includes(q) ||
          (o.shopeeOrderId || '').toLowerCase().includes(q) ||
          (o.note || '').toLowerCase().includes(q) ||
          (o.items || []).some(i => i.name.toLowerCase().includes(q)) ||
            ((o as any).recordedBy || '').toLowerCase().includes(q);
        if (!matchText) return false;
      }
      if (selectedStaff !== 'ALL') {
        const staffName = String((o as any).recordedBy || '').trim();
        if (staffName !== selectedStaff) return false;
      }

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

      if (billFilterDate || billFilterStartHour !== '00' || billFilterEndHour !== '23') {
        const timeMatch = (o.time || '12:00').match(/^(\d{1,2})/);
        const h = timeMatch ? parseInt(timeMatch[1], 10) : 12;
        if (h < parseInt(billFilterStartHour, 10) || h > parseInt(billFilterEndHour, 10)) {
          return false;
        }
      }

      return true;
    });
  }, [timeframeOrders, searchTerm, selectedStaff, billFilterDate, billFilterStartHour, billFilterEndHour]);
  const tableStats = useMemo(() => {
    const map: Record<string, { table: string; totalSales: number; totalGuests: number; billCount: number }> = {};
  
    filteredOrders.forEach((order) => {
      // นับเฉพาะบิล Walk-in ที่มีระบุเลขโต๊ะ
      if (order.channel === 'Walk-in' && order.tableNumber && order.tableNumber.trim() !== '') {
        const tbl = order.tableNumber.trim();
        if (!map[tbl]) {
          map[tbl] = { table: tbl, totalSales: 0, totalGuests: 0, billCount: 0 };
        }
        map[tbl].totalSales += Number(order.totalAmount) || 0;
        map[tbl].totalGuests += Number(order.guestCount) || 0;
        map[tbl].billCount += 1;
      }
    });
  
    const list = Object.values(map);
    if (list.length === 0) {
      return { bestSalesTable: null, mostGuestsTable: null };
    }
  
    const bestSalesTable = [...list].sort((a, b) => b.totalSales - a.totalSales)[0];
    const mostGuestsTable = [...list].sort((a, b) => b.totalGuests - a.totalGuests)[0];
  
    return { bestSalesTable, mostGuestsTable };
  }, [filteredOrders]);

  const exportToCSV = () => {
    const headers = [
      'เลขที่บิล', 'วัน', 'วันที่', 'เวลา', 'ช่องทาง', 'โต๊ะ/ลูกค้า', 'เลขออเดอร์ SP',
      'รายการอาหาร', 'ส่วนลดบิล', 'ยอดสุทธิ(บาท)', 'เงินสด', 'เงินโอน', 'ThaiPlus', 'หมายเหตุ'
    ];
    const rows = orders.map(o => [
      o.billNumber || '',
      o.dayOfWeek || '',
      o.date,
      o.time,
      o.channel || 'Walk-in',
      `"${(o.tableOrCustomer || '').replace(/"/g, '""')}"`,
      o.shopeeOrderId || '',
      `"${(o.items || []).map(i => `${i.name}(${i.size})[${i.packaging || 'ทานที่ร้าน'}]x${i.quantity}`).join(', ')}"`,
      o.appDiscount || 0,
      o.totalAmount,
      o.payments?.cash || 0,
      o.payments?.transfer || 0,
      o.payments?.thaiplus || 0,
      `"${(o.note || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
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
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-2.5 rounded-xl text-xs">
          กำลังแสดงข้อมูลตัวอย่าง (Mock Data) เนื่องจากยังไม่มีบิลจริงในฐานข้อมูล
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'day', 'week', 'month'] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                timeframe === tf ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {tf === 'all' ? 'ทั้งหมด' : tf === 'day' ? 'รายวัน' : tf === 'week' ? '7 วัน' : 'รายเดือน'}
            </button>
          ))}
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>

        <button
          type="button"
          onClick={exportToCSV}
          className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">ยอดขายรวม</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{stats.totalSales.toLocaleString()} ฿</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">จำนวนบิล</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{stats.totalOrders.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">เฉลี่ยต่อบิล</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{stats.avgOrder.toLocaleString()} ฿</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">ทานที่ร้าน / ห่อ / กล่อง PP</p>
          <p className="text-sm font-bold text-slate-800 mt-1.5">
            {stats.dineInDishes} / {stats.takeAwayWrapDishes} / {stats.ppBoxDishes}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">ยอดขายรายชั่วโมง</h3>
            <select
              value={hourlyMetric}
              onChange={(e) => setHourlyMetric(e.target.value as 'all' | 'shopee' | 'transfer')}
              className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white"
            >
              <option value="all">ทุกช่องทาง</option>
              <option value="shopee">ShopeeFood</option>
              <option value="transfer">เงินโอน</option>
            </select>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.hourlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="sales" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <h3 className="text-sm font-bold">สัดส่วนการชำระเงิน</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.paymentData} dataKey="value" nameKey="name" outerRadius={80} label>
                  {stats.paymentData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
  {/* โต๊ะที่ขายดีที่สุด */}
  <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
    <div>
      <p className="text-xs font-medium text-slate-500">โต๊ะที่ขายดีที่สุด</p>
      {tableStats.bestSalesTable ? (
        <>
          <p className="text-lg font-bold text-amber-600 mt-0.5">
            โต๊ะ {tableStats.bestSalesTable.table}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            ยอดขาย {tableStats.bestSalesTable.totalSales.toLocaleString()} บาท ({tableStats.bestSalesTable.billCount} บิล)
          </p>
        </>
      ) : (
        <p className="text-sm text-slate-400 mt-1">ยังไม่มีข้อมูลโต๊ะ</p>
      )}
    </div>
    <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-lg">
      🏆
    </div>
  </div>

  {/* โต๊ะที่คนเยอะที่สุด */}
  <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
    <div>
      <p className="text-xs font-medium text-slate-500">โต๊ะที่คนเยอะที่สุด</p>
      {tableStats.mostGuestsTable && tableStats.mostGuestsTable.totalGuests > 0 ? (
        <>
          <p className="text-lg font-bold text-emerald-600 mt-0.5">
            โต๊ะ {tableStats.mostGuestsTable.table}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            รวมทั้งหมด {tableStats.mostGuestsTable.totalGuests.toLocaleString()} คน ({tableStats.mostGuestsTable.billCount} บิล)
          </p>
        </>
      ) : (
        <p className="text-sm text-slate-400 mt-1">ยังไม่มีข้อมูลจำนวนคน</p>
      )}
    </div>
    <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-lg">
      👥
    </div>
  </div>
</div>


      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">รายการบิล ({filteredOrders.length})</h3>
          <div className="flex flex-wrap items-center gap-2">
  <select
    value={selectedStaff}
    onChange={(e) => setSelectedStaff(e.target.value)}
    aria-label="กรองตามผู้คีย์บิล"
    className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none"
  >
    <option value="ALL">ผู้คีย์บิล: ทั้งหมด</option>
    {staffOptions.map((name) => (
      <option key={name} value={name}>
        {name}
      </option>
    ))}
  </select>

  <input
    type="text"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder="ค้นหาเลขบิล / โต๊ะ / เมนู..."
    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs w-60"
  />
</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">เลขบิล</th>
                <th className="py-2 pr-3">วัน/เวลา</th>
                <th className="py-2 pr-3">ช่องทาง / ลูกค้า</th>
                <th className="py-2 pr-3">รายการ</th>
                <th className="py-2 pr-3">ผู้บันทึก</th>
                <th className="py-2 pr-3 text-right">ยอดสุทธิ</th>
                <th className="py-2 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-2 pr-3 font-mono font-semibold">{o.billNumber || o.id}</td>
                  <td className="py-2 pr-3">{o.date} {o.time}</td>
                  <td className="py-2 pr-3">{o.channel} • {o.tableOrCustomer}</td>
                  <td className="py-2 pr-3 max-w-xs truncate">
                    {(o.items || []).map(i => `${i.name} x${i.quantity}`).join(', ')}
                    </td>
                <td className="py-2 pr-3 text-slate-600">{(o as any).recordedBy || '-'}</td>
                  <td className="py-2 pr-3 text-right font-bold text-amber-600">{Number(o.totalAmount || 0).toLocaleString()}฿</td>
                  <td className="py-2 text-right space-x-1">
                    <button type="button" onClick={() => onEditOrder(o)} className="px-2 py-1 rounded bg-slate-100 text-slate-700">
                      แก้ไข
                    </button>
                    <button type="button" onClick={() => onDeleteOrder(o.id)} className="px-2 py-1 rounded bg-rose-50 text-rose-600">
                      ลบ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}