import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, deleteDoc, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
window._fb = { initializeApp, getAuth, signInAnonymously, getFirestore, collection, addDoc, getDocs, deleteDoc, doc, setDoc };
window.dispatchEvent(new Event('firebase-ready'));

const { createApp, ref, computed, watch, onMounted, nextTick } = Vue;

const uid = () => Math.random().toString(36).slice(2,10) + Date.now().toString(36);
const todayStr = () => new Date().toISOString().slice(0,10);
const monthStr = d => new Date(d).toISOString().slice(0,7);

const PALETTE = {
  Food:'#e8a14a', Transport:'#3a8ccd', Housing:'#9a5cbf', Health:'#4ab893',
  Entertainment:'#e05b8c', Shopping:'#e06060', Salary:'#3a8c6e', Business:'#4a8c5c',
  Investment:'#c9a84c', Freelance:'#5c8cbf', Gift:'#c98c4c', Other:'#888899'
};

const DEMO_TX = [
  {id:uid(),type:'income',description:'Monthly Salary',amount:75000,category:'Salary',date:'2025-06-01'},
  {id:uid(),type:'expense',description:'Apartment Rent',amount:22000,category:'Housing',date:'2025-06-02'},
  {id:uid(),type:'expense',description:'Grocery Shopping',amount:4200,category:'Food',date:'2025-06-05'},
  {id:uid(),type:'expense',description:'Metro Card',amount:800,category:'Transport',date:'2025-06-07'},
  {id:uid(),type:'expense',description:'Netflix & Spotify',amount:1100,category:'Entertainment',date:'2025-06-10'},
  {id:uid(),type:'income',description:'Freelance Project',amount:18000,category:'Freelance',date:'2025-06-12'},
  {id:uid(),type:'expense',description:'Pharmacy',amount:650,category:'Health',date:'2025-06-14'},
  {id:uid(),type:'expense',description:'Online Shopping',amount:3200,category:'Shopping',date:'2025-06-18'},
  {id:uid(),type:'income',description:'Monthly Salary',amount:75000,category:'Salary',date:'2025-05-01'},
  {id:uid(),type:'expense',description:'Apartment Rent',amount:22000,category:'Housing',date:'2025-05-02'},
  {id:uid(),type:'expense',description:'Restaurant',amount:2800,category:'Food',date:'2025-05-10'},
  {id:uid(),type:'expense',description:'Fuel',amount:2400,category:'Transport',date:'2025-05-15'},
  {id:uid(),type:'income',description:'Monthly Salary',amount:75000,category:'Salary',date:'2025-04-01'},
  {id:uid(),type:'expense',description:'Apartment Rent',amount:22000,category:'Housing',date:'2025-04-02'},
  {id:uid(),type:'expense',description:'Weekend Trip',amount:8500,category:'Entertainment',date:'2025-04-20'},
  {id:uid(),type:'expense',description:'Clothing',amount:4600,category:'Shopping',date:'2025-04-25'},
  {id:uid(),type:'income',description:'Monthly Salary',amount:75000,category:'Salary',date:'2025-03-01'},
  {id:uid(),type:'expense',description:'Apartment Rent',amount:22000,category:'Housing',date:'2025-03-02'},
  {id:uid(),type:'expense',description:'Groceries',amount:3800,category:'Food',date:'2025-03-08'},
];

const DEMO_GOALS = [
  {id:uid(),name:'Emergency Fund',target:150000,saved:62000,deadline:'2025-12-31'},
  {id:uid(),name:'Vacation — Goa',target:40000,saved:28000,deadline:'2025-10-15'},
  {id:uid(),name:'New Laptop',target:80000,saved:15000,deadline:'2026-03-01'},
];

createApp({
  setup() {
    const view = ref('dashboard');
    const views = [
      {id:'dashboard',icon:'◈',label:'Dashboard'},
      {id:'transactions',icon:'≡',label:'Transactions'},
      {id:'analytics',icon:'◎',label:'Analytics'},
      {id:'goals',icon:'◉',label:'Goals'},
    ];
    const transactions = ref([...DEMO_TX]);
    const goals = ref([...DEMO_GOALS]);
    const filterMonth = ref('2025-06');
    const catFilter = ref('');
    const search = ref('');
    const showModal = ref(false);
    const showGoalModal = ref(false);
    const modalType = ref('expense');
    const toast = ref('');
    const fbReady = ref(false);
    const form = ref({description:'',amount:null,date:todayStr(),category:'Food'});
    const goalForm = ref({name:'',target:null,saved:0,deadline:''});
    const incomeCategories = ['Salary','Freelance','Business','Investment','Gift','Other'];
    const expenseCategories = ['Food','Transport','Housing','Health','Entertainment','Shopping','Other'];
    const allCategories = computed(()=>['All',...new Set(transactions.value.map(t=>t.category))]);

    // Local persistence
    const STORAGE_KEY = 'ledger_data_v1';
    const saveToLocal = () => {
      try {
        const payload = {
          transactions: transactions.value,
          goals: goals.value,
          filterMonth: filterMonth.value
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch (e) { console.warn('local save failed', e); }
    };
    const loadFromLocal = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return false;
        const data = JSON.parse(raw);
        if (data.transactions) transactions.value = data.transactions;
        if (data.goals) goals.value = data.goals;
        if (data.filterMonth) filterMonth.value = data.filterMonth;
        return true;
      } catch (e) { console.warn('local load failed', e); return false; }
    };

    // Try loading a local JSON file from the same folder as the project
    const loadFromLocalFile = async () => {
      const candidates = ['ledger-data.json','data.json','sample-2025.json'];
      for (const fn of candidates) {
        try {
          const resp = await fetch(fn, { cache: 'no-store' });
          if (!resp.ok) continue;
          const data = await resp.json();
          if (data.transactions) transactions.value = data.transactions;
          if (data.goals) goals.value = data.goals;
          if (data.filterMonth) filterMonth.value = data.filterMonth;
          // persist what we loaded so app behaves consistently
          saveToLocal();
          return fn;
        } catch (e) {
          // ignore and try next
        }
      }
      return null;
    };

    // Export / Import
    const exportData = () => {
      const data = { transactions: transactions.value, goals: goals.value };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ledger-data.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    };

    const triggerImport = () => {
      const input = document.getElementById('fileInput');
      if (input) input.click();
    };

    const importFromFile = async (e) => {
      const f = e.target && e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const text = await f.text();
        const data = JSON.parse(text);
        if (data.transactions) transactions.value = data.transactions;
        if (data.goals) goals.value = data.goals;
        await nextTick(buildCharts);
        saveToLocal();
        showToast('Imported data ✓');
      } catch (err) { showToast('Import failed'); console.error(err); }
      // clear input
      e.target.value = '';
    };

    // Firebase setup
    let db=null, auth=null;
    const initFirebase = async () => {
      try {
        const { initializeApp, getAuth, signInAnonymously, getFirestore, collection, addDoc, getDocs } = window._fb;
        // NOTE: Replace FIREBASE_CONFIG below with your own Firebase project config
        const FIREBASE_CONFIG = {
          apiKey: "YOUR_API_KEY",
          authDomain: "YOUR_PROJECT.firebaseapp.com",
          projectId: "YOUR_PROJECT_ID",
        };
        const app = initializeApp(FIREBASE_CONFIG);
        auth = getAuth(app);
        db = getFirestore(app);
        await signInAnonymously(auth);
        fbReady.value = true;
        const uid2 = auth.currentUser.uid;
        const [txSnap, gSnap] = await Promise.all([
          getDocs(collection(db,`users/${uid2}/transactions`)),
          getDocs(collection(db,`users/${uid2}/goals`))
        ]);
        if (!txSnap.empty) transactions.value = txSnap.docs.map(d=>({id:d.id,...d.data()}));
        if (!gSnap.empty) goals.value = gSnap.docs.map(d=>({id:d.id,...d.data()}));
        showToast('Firebase connected ✓');
      } catch(e) { /* runs in demo mode */ }
    };

    const fbAdd = async (path, data) => {
      if (!db || !auth?.currentUser) return;
      try { await window._fb.addDoc(window._fb.collection(db,`users/${auth.currentUser.uid}/${path}`), data); } catch(e){}
    };
    const fbDel = async (path, id) => {
      if (!db || !auth?.currentUser) return;
      try { await window._fb.deleteDoc(window._fb.doc(db,`users/${auth.currentUser.uid}/${path}/${id}`)); } catch(e){}
    };

    // Computed
    const filteredTx = computed(()=>{
      let tx = transactions.value;
      if (filterMonth.value) tx = tx.filter(t=>t.date.startsWith(filterMonth.value));
      if (catFilter.value && catFilter.value!=='All') tx = tx.filter(t=>t.category===catFilter.value);
      if (search.value) tx = tx.filter(t=>t.description.toLowerCase().includes(search.value.toLowerCase()));
      return tx.slice().sort((a,b)=>b.date.localeCompare(a.date));
    });
    const filteredIncomeTx = computed(()=>filteredTx.value.filter(t=>t.type==='income'));
    const filteredExpenseTx = computed(()=>filteredTx.value.filter(t=>t.type==='expense'));
    const totalIncome = computed(()=>filteredIncomeTx.value.reduce((s,t)=>s+t.amount,0));
    const totalExpense = computed(()=>filteredExpenseTx.value.reduce((s,t)=>s+t.amount,0));
    const balance = computed(()=>totalIncome.value-totalExpense.value);
    const recentTx = computed(()=>filteredTx.value.slice(0,8));
    const availableMonths = computed(()=>{
      const months=[...new Set(transactions.value.map(t=>t.date.slice(0,7)))].sort().reverse();
      return months.map(m=>{
        const [y,mo]=m.split('-');
        return {value:m,label:new Date(+y,+mo-1,1).toLocaleDateString('en-IN',{month:'long',year:'numeric'})};
      });
    });
    const currentMonthLabel = computed(()=>{
      if (!filterMonth.value) return 'All time';
      const [y,mo]=filterMonth.value.split('-');
      return new Date(+y,+mo-1,1).toLocaleDateString('en-IN',{month:'long',year:'numeric'});
    });

    // Analytics controls
    const analyticsMode = ref('6m'); // '6m' | 'month' | 'year'
    const analyticsFilter = ref(''); // 'YYYY-MM' or 'YYYY'
    const availableYears = computed(()=>{
      const ys = [...new Set(transactions.value.map(t=>t.date.slice(0,4)))].sort().reverse();
      return ys;
    });

    const setAnalyticsMode = (m) => { analyticsMode.value = m; if (m==='6m') analyticsFilter.value=''; };

    const daysInMonth = (yyyymm) => {
      const [y,mo] = yyyymm.split('-').map(Number);
      const days = [];
      const d = new Date(y, mo-1, 1);
      while (d.getMonth() === mo-1) {
        days.push(d.toISOString().slice(0,10));
        d.setDate(d.getDate()+1);
      }
      return days;
    };

    // Helpers
    const fmt = n=>'₹'+(n||0).toLocaleString('en-IN',{minimumFractionDigits:0,maximumFractionDigits:0});
    const fmtDate = d=>new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
    const catEmoji = c=>({'Food':'🍛','Transport':'🚇','Housing':'🏠','Health':'💊','Entertainment':'🎬','Shopping':'🛍️','Salary':'💼','Freelance':'💻','Business':'📈','Investment':'💰','Gift':'🎁','Other':'📦'}[c]||'📌');
    const catClass = c=>'cat-'+(c||'other').toLowerCase();
    const goalPct = g=>g.target?Math.round(g.saved/g.target*100):0;

    // Modals
    const openModal = type=>{ modalType.value=type; form.value={description:'',amount:null,date:todayStr(),category:type==='income'?'Salary':'Food'}; showModal.value=true; };
    const openGoalModal = ()=>{ goalForm.value={name:'',target:null,saved:0,deadline:''}; showGoalModal.value=true; };
    const saveTx = async ()=>{
      if (!form.value.description||!form.value.amount||!form.value.date){showToast('Please fill all fields');return}
      const tx={id:uid(),type:modalType.value,...form.value};
      transactions.value.unshift(tx);
      await fbAdd('transactions',tx);
      saveToLocal();
      showModal.value=false; showToast('Transaction added ✓');
      nextTick(buildCharts);
    };
    const deleteTx = async id=>{ transactions.value=transactions.value.filter(t=>t.id!==id); await fbDel('transactions',id); saveToLocal(); nextTick(buildCharts); };
    const saveGoal = async ()=>{
      if (!goalForm.value.name||!goalForm.value.target){showToast('Fill in name and target');return}
      const g={id:uid(),...goalForm.value};
      goals.value.push(g); await fbAdd('goals',g);
      saveToLocal();
      showGoalModal.value=false; showToast('Goal added ✓');
    };
    const deleteGoal = async id=>{ goals.value=goals.value.filter(g=>g.id!==id); await fbDel('goals',id); saveToLocal(); };
    const updateGoalSaved = g=>{ if (g._update!=null){g.saved=g._update;g._update=null;saveToLocal();showToast('Goal updated ✓');} };

    let toastTimer;
    const showToast = msg=>{ toast.value=msg; clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.value='',2500); };

    // Charts
    let charts={};
    const last6Months = ()=>{
      const months=[];
      for (let i=5;i>=0;i--){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);months.push(d.toISOString().slice(0,7));}
      return months;
    };
    const mlabel = m=>{const [y,mo]=m.split('-');return new Date(+y,+mo-1,1).toLocaleDateString('en-IN',{month:'short'});};

    const buildCharts = ()=>{
      Object.values(charts).forEach(c=>{try{c.destroy()}catch(e){}});
      charts={};
      const tx=transactions.value;
      let months = last6Months();
      const mode = analyticsMode.value;
      const af = analyticsFilter.value;
      const baseOpts = {
        responsive:true,maintainAspectRatio:false,
        plugins:{legend:{labels:{font:{family:'Syne',size:11},color:'#5c5c6e'}}},
        scales:{
          x:{grid:{display:false},ticks:{color:'#5c5c6e',font:{family:'DM Mono',size:11}}},
          y:{grid:{color:'#e4dfd5'},ticks:{color:'#5c5c6e',font:{family:'DM Mono',size:10},callback:v=>'₹'+v.toLocaleString('en-IN')}}
        }
      };

      // determine months/days based on analytics mode
      let barLabels = [];
      let inc = [];
      let exp = [];

      if (mode==='month' && af) {
        const days = daysInMonth(af);
        barLabels = days.map(d=>new Date(d).getDate().toString());
        inc = days.map(day=>tx.filter(t=>t.type==='income'&&t.date===day).reduce((s,t)=>s+t.amount,0));
        exp = days.map(day=>tx.filter(t=>t.type==='expense'&&t.date===day).reduce((s,t)=>s+t.amount,0));
      } else if (mode==='year' && af) {
        months = Array.from({length:12},(_,i)=> `${af}-${String(i+1).padStart(2,'0')}`);
        barLabels = months.map(mlabel);
        inc = months.map(m=>tx.filter(t=>t.type==='income'&&t.date.startsWith(m)).reduce((s,t)=>s+t.amount,0));
        exp = months.map(m=>tx.filter(t=>t.type==='expense'&&t.date.startsWith(m)).reduce((s,t)=>s+t.amount,0));
      } else {
        months = last6Months();
        barLabels = months.map(mlabel);
        inc = months.map(m=>tx.filter(t=>t.type==='income'&&t.date.startsWith(m)).reduce((s,t)=>s+t.amount,0));
        exp = months.map(m=>tx.filter(t=>t.type==='expense'&&t.date.startsWith(m)).reduce((s,t)=>s+t.amount,0));
      }

      // Bar
      const barEl=document.getElementById('barChart');
      if (barEl) {
        charts.bar=new Chart(barEl,{type:'bar',data:{labels:barLabels,datasets:[
          {label:'Income',data:inc,backgroundColor:'rgba(58,140,110,.75)',borderRadius:5,borderSkipped:false},
          {label:'Expenses',data:exp,backgroundColor:'rgba(192,74,63,.75)',borderRadius:5,borderSkipped:false}
        ]},options:baseOpts});
      }

      // Pie
      const pieEl=document.getElementById('pieChart');
      if (pieEl) {
        let scope;
        if (mode==='month' && af) scope = tx.filter(t=>t.type==='expense'&&t.date.startsWith(af));
        else if (mode==='year' && af) scope = tx.filter(t=>t.type==='expense'&&t.date.slice(0,4)===af);
        else scope = tx.filter(t=>t.type==='expense'&&months.includes(t.date.slice(0,7)));
        const cats={};scope.forEach(t=>cats[t.category]=(cats[t.category]||0)+t.amount);
        const keys=Object.keys(cats);
        charts.pie=new Chart(pieEl,{type:'pie',data:{labels:keys,datasets:[{data:keys.map(k=>cats[k]),backgroundColor:keys.map(k=>PALETTE[k]||'#888'),borderWidth:2,borderColor:'#f4f1ec'}]},
          options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'right',labels:{font:{family:'Syne',size:11},color:'#5c5c6e',boxWidth:12}}}}});
      }

      // Line
      const lineEl=document.getElementById('lineChart');
      if (lineEl) {
        charts.line=new Chart(lineEl,{type:'line',data:{labels:barLabels,datasets:[
          {label:'Income',data:inc,borderColor:'#3a8c6e',backgroundColor:'rgba(58,140,110,.08)',tension:.4,pointRadius:4,fill:true},
          {label:'Expenses',data:exp,borderColor:'#c04a3f',backgroundColor:'rgba(192,74,63,.08)',tension:.4,pointRadius:4,fill:true}
        ]},options:baseOpts});
      }

      // Doughnut
      const dEl=document.getElementById('doughnutChart');
      if (dEl) {
        let scope;
        if (mode==='month' && af) scope = tx.filter(t=>t.type==='expense'&&t.date.startsWith(af));
        else if (mode==='year' && af) scope = tx.filter(t=>t.type==='expense'&&t.date.slice(0,4)===af);
        else scope = tx.filter(t=>t.type==='expense');
        const cats={};scope.forEach(t=>cats[t.category]=(cats[t.category]||0)+t.amount);
        const keys=Object.keys(cats);
        charts.doughnut=new Chart(dEl,{type:'doughnut',data:{labels:keys,datasets:[{data:keys.map(k=>cats[k]),backgroundColor:keys.map(k=>PALETTE[k]||'#888'),borderWidth:2,borderColor:'#f4f1ec',hoverOffset:6}]},
          options:{responsive:true,maintainAspectRatio:false,cutout:'62%',plugins:{legend:{position:'right',labels:{font:{family:'Syne',size:11},color:'#5c5c6e',boxWidth:12}}}}});
      }

      // Savings rate
      const sEl=document.getElementById('savingsChart');
      if (sEl) {
        const seriesLabels = (mode==='month'&&af) ? daysInMonth(af) : months;
        const rates = seriesLabels.map(m=>{
          if (mode==='month' && af) {
            const inc = tx.filter(t=>t.type==='income'&&t.date===m).reduce((s,t)=>s+t.amount,0);
            const exp = tx.filter(t=>t.type==='expense'&&t.date===m).reduce((s,t)=>s+t.amount,0);
            return inc>0?Math.round((inc-exp)/inc*100):0;
          } else {
            const inc = tx.filter(t=>t.type==='income'&&t.date.startsWith(m)).reduce((s,t)=>s+t.amount,0);
            const exp = tx.filter(t=>t.type==='expense'&&t.date.startsWith(m)).reduce((s,t)=>s+t.amount,0);
            return inc>0?Math.round((inc-exp)/inc*100):0;
          }
        });
        charts.savings=new Chart(sEl,{type:'bar',data:{labels:seriesLabels.map(l=> mode==='month'&&af ? new Date(l).getDate().toString() : mlabel(l)),datasets:[{label:'Savings Rate %',data:rates,backgroundColor:rates.map(r=>r>=0?'rgba(201,168,76,.8)':'rgba(192,74,63,.75)'),borderRadius:5,borderSkipped:false}]},
          options:{...baseOpts,scales:{x:{grid:{display:false},ticks:{color:'#5c5c6e',font:{family:'DM Mono',size:11}}},y:{grid:{color:'#e4dfd5'},ticks:{color:'#5c5c6e',font:{family:'DM Mono',size:10},callback:v=>v+'%'}}}}});
      }
    };

    watch(view,()=>nextTick(buildCharts));
    watch(filterMonth,()=>nextTick(buildCharts));

    onMounted(async ()=>{
      // prefer localStorage; if missing, try loading a JSON file from the project folder
      const hasLocal = loadFromLocal();
      if (hasLocal) {
        showToast('Loaded data from local');
      } else {
        const loadedFile = await loadFromLocalFile();
        if (loadedFile) {
          showToast(`Loaded ${loadedFile}`);
        } else {
          if (window._fb) initFirebase();
          else window.addEventListener('firebase-ready',initFirebase,{once:true});
        }
      }
      await nextTick();
      buildCharts();
    });

    // autosave when data changes
    watch(transactions, ()=>saveToLocal(), { deep: true });
    watch(goals, ()=>saveToLocal(), { deep: true });
    // rebuild charts when analytics controls change
    watch(analyticsMode, ()=>nextTick(buildCharts));
    watch(analyticsFilter, ()=>nextTick(buildCharts));

    return {
      view,views,transactions,goals,filterMonth,catFilter,search,
      showModal,showGoalModal,modalType,form,goalForm,toast,fbReady,
      incomeCategories,expenseCategories,allCategories,
      filteredTx,filteredIncomeTx,filteredExpenseTx,
      totalIncome,totalExpense,balance,recentTx,
      availableMonths,currentMonthLabel,
      fmt,fmtDate,catEmoji,catClass,goalPct,
      openModal,openGoalModal,saveTx,deleteTx,saveGoal,deleteGoal,updateGoalSaved,
      // persistence & import/export
      exportData,triggerImport,importFromFile,
      // analytics controls
      analyticsMode,analyticsFilter,availableYears,setAnalyticsMode
    };
  }
}).mount('#app');
