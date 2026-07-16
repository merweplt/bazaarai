// src/App.jsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

// --- MOCK DATA ---
const demoChartData = [
  { name: 'Oca', ChurnOrani: 24, AktifKampanya: 1 },
  { name: 'Şub', ChurnOrani: 21, AktifKampanya: 1 },
  { name: 'Mar', ChurnOrani: 35, AktifKampanya: 2 },
  { name: 'Nis', ChurnOrani: 18, AktifKampanya: 3 },
];

const riskFactors = [
  { reason: "Haftalık Harcamada Düşüş", percentage: 42, color: "#EF4444" },
  { reason: "Fiber İnternet Şikayetleri", percentage: 28, color: "#F59E0B" },
  { reason: "Kısa Dönemli Sözleşme (Month-to-month)", percentage: 18, color: "#3B82F6" },
  { reason: "Destek Bileti Sayısı (>3)", percentage: 12, color: "#10B981" }
];

const staticShops = [
  { id: 101, name: "Kadıköy Kahve Lab", category: "Gıda", type: "Yakındaki", distance: "400m", discount: "%25 Akşam İndirimi" },
  { id: 102, name: "Atölye Tasarım", category: "Tasarım", type: "Yeni Katılan", distance: "1.2km", discount: "İlk Atölye Ücretsiz" },
  { id: 103, name: "TeknoGirişim Hub", category: "Teknoloji", type: "Önerilen", distance: "800m", discount: "SaaS Araçlarında %15 Fırsat" },
];

export default function App() {
  // Auth & Ekran Yönetimi
  const [screen, setScreen] = useState('auth'); 
  const [authMode, setAuthMode] = useState('login'); 
  const [userRole, setUserRole] = useState('user'); 
  const [emailInput, setEmailInput] = useState('');
  
  // Şirket State'leri
  const [file, setFile] = useState(null);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [isCampaignSent, setIsCampaignSent] = useState(false);
  
  // Ödeme & Upgrade Mimarisi State'leri
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
  const [modalStage, setModalStage] = useState('pricing'); 
  const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [loggedCompanyName, setLoggedCompanyName] = useState("KOBİ İşletmesi");
  
  // Kullanıcı (B2C) State'leri
  const [userInterests, setUserInterests] = useState(['Gıda', 'Tasarım']);
  const [userFilter, setUserFilter] = useState('Tümü'); 
  const [myCoupons, setMyCoupons] = useState([]);
  const [favorites, setFavorites] = useState([101]);

  // Chatbot State
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Selam! Ben BazaarAI Asistanı. Yüklediğin verilerin analizlerini ve kampanya stratejilerini yorumlayabilirim. Ne sormak istersin?' }
  ]);
  const [chatInput, setChatInput] = useState('');

  // --- AKSİYONLAR ---
  const handleAuthSubmit = (e) => {
    e.preventDefault();
    if (userRole === 'company') {
      setScreen('company_dashboard');
      setAnalyticsData(null); 
      setFile(null);
      setKvkkAccepted(false);
      
      const extractedName = emailInput ? emailInput.split('@')[0] : "kobi";
      const formattedName = extractedName.charAt(0).toUpperCase() + extractedName.slice(1) + " İşletmesi";
      setLoggedCompanyName(formattedName);
    } else {
      setScreen('user_dashboard');
    }
  };

  const loadCompanyDemo = () => {
    setAnalyticsData({
      companyName: loggedCompanyName,
      totalCustomers: 1240,
      churnRiskCount: 184,
      segment: "Yoğun Risk Grubu (KOBİ)",
      recommendations: ["Haftalık harcaması düşenlere %20 indirim kuponu tanımla."],
      csvLimit: "2 / 3",
      plan: "Starter (Freemium)"
    });
    setIsCampaignSent(false);
  };

  const handleLogout = () => {
    setScreen('auth');
    setAnalyticsData(null);
    setFile(null);
    setKvkkAccepted(false);
    setIsCampaignSent(false);
    setMyCoupons([]);
    setEmailInput('');
    setModalStage('pricing');
    setCardName(''); setCardNumber(''); setCardExpiry(''); setCardCvc('');
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) setFile(selectedFile);
  };

  const handleCSVUpload = (e) => {
    e.preventDefault();
    if (!file || !kvkkAccepted) return;

    setIsUploading(true);
    setTimeout(() => {
      setIsUploading(false);
      setAnalyticsData({
        companyName: loggedCompanyName,
        totalCustomers: 850,
        churnRiskCount: 94,
        segment: "Hassas Müşteri Segmenti",
        recommendations: ["Dosya analizi başarılı. Riskli gruba acil geri kazanım bildirimi gönder."],
        csvLimit: "3 / 3",
        plan: "Starter (Freemium)"
      });
      setIsCampaignSent(false);
    }, 1500);
  };

  // KAMPANYA TETİKLEME VE KANIT EKLEME FONKSİYONU
  const handleSendCampaign = () => {
    setIsCampaignSent(true);
    
    // Kampanya gönderildiği an asistanın otomatik log/onay mesajı düşürmesi
    setTimeout(() => {
      setMessages(prev => [
        ...prev,
        { 
          role: 'assistant', 
          text: `📢 SİSTEM BİLDİRİMİ: "Acil geri kazanım" kampanya bildirimi, analiz edilen kitle içerisindeki yüksek risk grubuna ait ${analyticsData ? analyticsData.churnRiskCount : '94'} müşterinin paneline push bildirimi ve kupon kodu olarak başarıyla iletildi.` 
        }
      ]);
    }, 400);
  };

  const handleUpgradePlan = () => {
    setIsPaymentProcessing(true);
    setTimeout(() => {
      setIsPaymentProcessing(false);
      setModalStage('success');
      
      setAnalyticsData(prev => ({
        ...prev,
        plan: "Growth (Premium)",
        csvLimit: "Sınırsız"
      }));
      
      setTimeout(() => {
        setIsPremiumModalOpen(false);
        setModalStage('pricing'); 
        setCardName(''); setCardNumber(''); setCardExpiry(''); setCardCvc('');
      }, 1800);

    }, 2000);
  };

  const toggleFavorite = (id) => {
    setFavorites(prev => prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]);
  };

  const claimCoupon = (shopName, discount) => {
    if (myCoupons.some(c => c.shopName === shopName)) return;
    setMyCoupons(prev => [...prev, { shopName, discount, code: 'BAZAAR-' + Math.floor(1000 + Math.random() * 9000) }]);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setMessages(prev => [...prev, { role: 'user', text: chatInput }]);
    setChatInput('');
    setTimeout(() => {
      setMessages(prev => [...prev, { role: 'assistant', text: "Şu anki verilere göre yüksek terk riski taşıyan kitleler inceleniyor. Harcaması düşen segmentlere kupon göndermek en doğru aksiyondur." }]);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 antialiased font-sans">
      
      {/* 1. GİRİŞ / KAYIT EKRANI (AUTH) */}
      {screen === 'auth' && (
        <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="bg-white border border-slate-200/80 shadow-2xl rounded-3xl max-w-md w-full p-8 space-y-6 relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-indigo-600 to-purple-600"></div>
            
            <div className="text-center space-y-2">
              <div className="h-12 w-12 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-100 mx-auto">
                <span className="text-white font-black text-xl">B</span>
              </div>
              <h2 className="text-2xl font-black text-slate-950 tracking-tight">BazaarAI'a Hoş Geldiniz</h2>
              <p className="text-xs text-slate-400 font-medium">"Veriyi anlamlı aksiyona, kullanıcıyı fırsata dönüştür."</p>
            </div>

            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
              <button type="button" onClick={() => setUserRole('user')} className={`py-2 rounded-lg transition ${userRole === 'user' ? 'bg-white text-purple-600 shadow-sm' : 'text-slate-500'}`}>📱 Kullanıcı Girişi</button>
              <button type="button" onClick={() => setUserRole('company')} className={`py-2 rounded-lg transition ${userRole === 'company' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>🏢 Şirket / KOBİ</button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1">Ad Soyad / İşletme Unvanı</label>
                  <input type="text" placeholder="Örn: Moda Tekstil" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" />
                </div>
              )}
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">E-posta Adresi</label>
                <input 
                  type="email" 
                  required 
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="kullanici@bazaarai.com" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" 
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Şifre</label>
                <input type="password" required placeholder="••••••••" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" />
              </div>

              <button type="submit" className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold py-3 rounded-xl text-sm shadow-md hover:opacity-95 transition mt-2">
                {authMode === 'login' ? 'Giriş Yap' : 'Hesap Oluştur'}
              </button>
            </form>

            <div className="text-center pt-2">
              <button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} className="text-xs font-semibold text-indigo-600 hover:underline">
                {authMode === 'login' ? 'Hesabınız yok mu? Yeni kayıt oluşturun' : 'Zaten üye misiniz? Giriş yapın'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* GLOBAL NAVBAR */}
      {screen !== 'auth' && (
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 py-3.5">
          <div className="max-w-[1600px] mx-auto flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
                <span className="text-white font-black text-lg">B</span>
              </div>
              <span className="font-black text-xl text-slate-950 tracking-tight">BazaarAI</span>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-xs font-bold px-2.5 py-1 bg-slate-100 rounded-md text-slate-600">
                {screen === 'company_dashboard' ? '🏢 Şirket B2B Yönetim' : '📱 Müşteri B2C Keşif Modu'}
              </span>
              <button onClick={handleLogout} className="px-3 py-1.5 text-xs font-bold text-rose-600 bg-rose-50 rounded-lg hover:bg-rose-100 transition border border-rose-100 flex items-center gap-1">🚪 Güvenli Çıkış</button>
            </div>
          </div>
        </header>
      )}

      {/* 2. ŞİRKET PANELİ GÖRÜNÜMÜ */}
      {screen === 'company_dashboard' && (
        <main className="p-6 lg:p-10 max-w-[1600px] mx-auto space-y-8">
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 bg-indigo-50 text-indigo-600 rounded-md text-xs font-bold uppercase tracking-wider">Şirket Yönetim Ekranı</span>
                {analyticsData && (
                  <span className="text-xs text-slate-400 font-medium">&bull; {analyticsData.companyName} aktif</span>
                )}
              </div>
              <h2 className="text-xl lg:text-2xl font-black text-slate-950 tracking-tight mt-1">
                Hoş Geldiniz, {analyticsData ? analyticsData.companyName : loggedCompanyName}
              </h2>
            </div>
            
            {!analyticsData && (
              <button 
                onClick={loadCompanyDemo}
                className="w-full sm:w-auto px-5 py-2.5 bg-indigo-50 border border-dashed border-indigo-400 text-indigo-600 rounded-xl text-sm font-semibold hover:bg-indigo-100/70 transition duration-200 shadow-sm"
              >
                ⚡ Demo Veri & Raporları Yükle (Cold Start)
              </button>
            )}
          </div>

          {/* CSV YÜKLEME ALANI */}
          {!analyticsData && (
            <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-8 max-w-2xl mx-auto text-center my-12">
              <h2 className="text-xl font-bold mb-4">Müşteri Veri Setinizi (.CSV) Yükleyin</h2>
              
              <form onSubmit={handleCSVUpload} className="space-y-4">
                <div className="p-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50 flex flex-col items-center justify-center gap-2">
                  <input 
                    type="file" 
                    accept=".csv" 
                    onChange={handleFileChange}
                    className="text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer pl-20" 
                  />
                  {file && <p className="text-xs text-emerald-600 font-semibold mt-1"> Seçilen Dosya: {file.name}</p>}
                </div>

                <div className="flex items-start text-left bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <input 
                    type="checkbox" 
                    id="kvkk"
                    checked={kvkkAccepted}
                    onChange={(e) => setKvkkAccepted(e.target.checked)}
                    className="mt-1 mr-3 h-4 w-4 text-indigo-600 border-gray-300 rounded cursor-pointer"
                  />
                  <label htmlFor="kvkk" className="text-xs text-slate-600 leading-relaxed cursor-pointer">
                    Müşteri verilerinin KVKK/GDPR uyumluluğu kapsamında sistem tarafından otomatik olarak anonimleştirileceğini biliyorum ve Hizmet Sözleşmesini onaylıyorum.
                  </label>
                </div>

                <button 
                  type="submit"
                  disabled={!file || !kvkkAccepted || isUploading}
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-bold py-3 rounded-xl shadow-md hover:opacity-95 transition disabled:opacity-40"
                >
                  {isUploading ? "Yapay Zeka Analiz Ediyor..." : "Yükle ve Modeli Çalıştır"}
                </button>
              </form>
            </div>
          )}

          {/* DASHBOARD GÖRÜNÜMÜ */}
          {analyticsData && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-3 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Toplam Analiz Edilen</p>
                      <p className="text-3xl font-black text-slate-900 mt-2">{analyticsData.totalCustomers} Müşteri</p>
                    </div>
                    <span className="text-xs text-emerald-600 font-semibold mt-4 bg-emerald-50 px-2 py-1 rounded w-fit">✓ Veriler Maskelendi (KVKK)</span>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm border-l-4 border-l-rose-500 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Müşteri Terk (Churn) Riski</p>
                      <p className="text-3xl font-black text-rose-600 mt-2">{analyticsData.churnRiskCount} Kullanıcı</p>
                    </div>
                    <span className="text-xs text-rose-600 font-semibold mt-4 bg-rose-50 px-2 py-1 rounded w-fit">⚠ Kritik Terk Eğilimi</span>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm border-l-4 border-l-indigo-500 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Dominant Segment</p>
                      <p className="text-lg font-black text-slate-800 mt-3">{analyticsData.segment}</p>
                    </div>
                    <span className="text-xs text-indigo-600 font-semibold mt-4 bg-indigo-50 px-2 py-1 rounded w-fit">🎯 Lokal Alışveriş Kitlesi</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
                    <h3 className="font-bold text-slate-900 text-sm mb-4">Müşteri Kayıp (Churn) Trendi</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={demoChartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                          <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                          <YAxis stroke="#94A3B8" fontSize={11} />
                          <Tooltip />
                          <Line type="monotone" dataKey="ChurnOrani" stroke="#6366F1" strokeWidth={3} dot={{ r: 4 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
                    <h3 className="font-bold text-slate-900 text-sm mb-4">Fırsat / Kampanya Dağılımı</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={demoChartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                          <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                          <YAxis stroke="#94A3B8" fontSize={11} />
                          <Tooltip />
                          <Bar dataKey="AktifKampanya" fill="#A855F7" radius={[4, 4, 0, 0]} barSize={30} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
                  <h3 className="font-bold text-slate-900 text-sm mb-4">XGBoost & SHAP Risk Faktörleri Analizi</h3>
                  <div className="space-y-4">
                    {riskFactors.map((factor, index) => (
                      <div key={index} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{factor.reason}</span>
                          <span>%{factor.percentage} etki</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${factor.percentage}%`, backgroundColor: factor.color }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* SAĞ PANEL */}
              <div className="space-y-6">
                <div className="bg-gradient-to-b from-slate-900 to-slate-950 text-white p-5 rounded-2xl shadow-md border border-slate-850">
                  <div className="flex justify-between items-center mb-4">
                    <div className="text-left">
                      <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Kayıtlı Şirket</p>
                      <p className="text-xs font-bold text-slate-100 truncate max-w-[120px]">{analyticsData.companyName}</p>
                    </div>
                    <span className="bg-white/10 text-white text-[10px] font-semibold px-2 py-0.5 rounded border border-white/10">{analyticsData.plan}</span>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between items-end text-sm">
                      <span className="text-slate-400 text-xs">Aylık Rapor Hakkı</span>
                      <span className="font-bold text-slate-200">{analyticsData.csvLimit}</span>
                    </div>
                    <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full w-2/3"></div>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
                    <span>Yenilenme: 2026</span>
                    <button onClick={() => { setIsPremiumModalOpen(true); setModalStage('pricing'); }} className="text-indigo-400 hover:text-indigo-300 font-bold transition">Yükselt ⚡</button>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                  <h3 className="font-bold text-slate-900 text-sm mb-2">AI Önerilen Kampanya</h3>
                  <p className="text-xs text-purple-700 bg-purple-50/80 border border-purple-100 p-3 rounded-xl font-medium mb-4">
                    "{analyticsData.recommendations[0]}"
                  </p>
                  <button 
                    onClick={handleSendCampaign}
                    disabled={isCampaignSent}
                    className={`w-full text-xs font-bold py-3 rounded-xl transition shadow-sm ${
                      isCampaignSent 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-not-allowed' 
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {isCampaignSent ? "✓ Kampanya Kullanıcılara İletildi" : "Kullanıcı Paneline Kampanya Gönder"}
                  </button>
                </div>

                {/* AI Chatbot */}
                <div className="bg-white border border-slate-200/80 shadow-sm rounded-2xl flex flex-col h-[350px] overflow-hidden">
                  <div className="p-4 border-b border-slate-100 bg-slate-50/50"><h3 className="font-bold text-slate-900 text-xs">BazaarAI Analiz Asistanı</h3></div>
                  <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
                    {messages.map((msg, i) => (
                      <div key={i} className={`p-3 rounded-xl max-w-[85%] ${msg.role === 'user' ? 'bg-indigo-600 text-white ml-auto rounded-tr-none' : 'bg-slate-100 text-slate-800 mr-auto rounded-tl-none'}`}>{msg.text}</div>
                    ))}
                  </div>
                  <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-100 bg-white flex gap-2">
                    <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Eğilimleri sor..." className="flex-1 bg-slate-50 text-xs border border-slate-200 rounded-lg px-3 py-2 text-slate-800" />
                    <button type="submit" className="bg-indigo-600 text-white px-3 py-2 rounded-lg text-xs font-bold">Gönder</button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* 3. KULLANICI PANELİ */}
      {screen === 'user_dashboard' && (
        <main className="p-6 lg:p-10 max-w-6xl mx-auto space-y-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="md:col-span-2 space-y-1">
              <span className="px-2.5 py-0.5 bg-purple-100 text-purple-700 rounded text-[10px] font-bold uppercase">B2C Profil Alanı</span>
              <h2 className="text-xl font-black text-slate-900">Hoş Geldin, Yerel Kaşif 👋</h2>
              <p className="text-xs text-slate-500">Sistem, ilgi alanlarına ve çevrendeki KOBİ konumlarına göre çalışır.</p>
            </div>
            <div className="space-y-1.5 text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">İlgi Alanlarım</span>
              <div className="flex gap-1 justify-end flex-wrap">
                {['Gıda', 'Tasarım', 'Teknoloji', 'Eğitim'].map(interest => (
                  <button key={interest} onClick={() => setUserInterests(prev => prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest])} className={`px-2 py-1 rounded text-[11px] font-bold transition ${userInterests.includes(interest) ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{interest}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="flex gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200 w-fit text-xs font-bold">
                {['Tümü', 'Önerilen', 'Yakındaki', 'Yeni Katılan'].map(filter => (
                  <button key={filter} onClick={() => setUserFilter(filter)} className={`px-4 py-1.5 rounded-lg transition ${userFilter === filter ? 'bg-white text-purple-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}>{filter}</button>
                ))}
              </div>
              <div className="space-y-4">
                {isCampaignSent && (userFilter === 'Tümü' || userFilter === 'Önerilen') && (
                  <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200 shadow-md rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden">
                    <span className="absolute top-0 right-0 bg-purple-600 text-white text-[9px] font-black px-3 py-1 uppercase tracking-wider">Yeni Canlı Fırsat</span>
                    <div>
                      <div className="flex justify-between items-center"><span className="px-2 py-0.5 bg-purple-200 text-purple-800 rounded text-[10px] font-bold">{analyticsData?.companyName || loggedCompanyName}</span></div>
                      <h4 className="font-black text-slate-950 mt-3 text-base">Müşteri Segmentine Özel Sadakat Bonusu</h4>
                      <p className="text-3xl font-black text-purple-600 mt-1">%20 İndirim Fırsatı</p>
                    </div>
                    <button onClick={() => claimCoupon(analyticsData?.companyName || loggedCompanyName, "%20 İndirim")} className="mt-4 bg-purple-600 text-white px-3 py-1.5 rounded-lg font-bold w-fit text-xs">Kuponu Al</button>
                  </div>
                )}
                {staticShops.filter(shop => userFilter === 'Tümü' || shop.type === userFilter).map(shop => (
                  <div key={shop.id} className="bg-white border border-slate-200 shadow-sm rounded-2xl p-5 flex flex-col justify-between hover:border-purple-300 transition">
                    <h4 className="font-bold text-slate-900 text-lg">{shop.name}</h4>
                    <p className="text-xl font-black text-indigo-600">{shop.discount}</p>
                    <button onClick={() => claimCoupon(shop.name, shop.discount)} className="mt-4 bg-slate-900 text-white px-3 py-1.5 rounded-lg font-bold w-fit text-xs">Kuponu Al</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-6">
              <div className="bg-gradient-to-b from-slate-900 to-slate-950 text-white p-5 rounded-2xl shadow-md">
                <h3 className="text-sm font-bold text-indigo-400 uppercase tracking-wider mb-3">🎫 Aktif Kuponlarım ({myCoupons.length})</h3>
                {myCoupons.map((coupon, i) => (
                  <div key={i} className="bg-white/5 border border-white/10 p-3 rounded-xl flex justify-between items-center mt-2">
                    <div><p className="text-xs font-bold">{coupon.shopName}</p><p className="text-[11px] text-indigo-400">{coupon.discount}</p></div>
                    <span className="bg-indigo-500/20 text-indigo-300 text-[11px] font-bold px-2 py-1 rounded">{coupon.code}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* PREMIUM MODAL */}
      <AnimatePresence>
        {isPremiumModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => { if (!isPaymentProcessing) setIsPremiumModalOpen(false); }} 
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" 
            />
            
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-6 z-10 relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-indigo-500 to-purple-600"></div>

              {modalStage === 'pricing' && (
                <>
                  <div className="text-center space-y-2">
                    <span className="text-[10px] font-extrabold tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full uppercase">BazaarAI Billing</span>
                    <h3 className="text-xl font-black text-slate-950">Abonelik Paketini Yükselt</h3>
                    <p className="text-xs text-slate-500">Starter limitlerinden kurtulun, sınırsız yapay zeka analizine geçin.</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3 text-xs">
                    <div className="flex justify-between font-bold border-b border-slate-200 pb-2"><span className="text-slate-800">🚀 Growth Paket Avantajları</span><span className="text-indigo-600 font-extrabold">49$ / aylık</span></div>
                    <p className="text-slate-600 flex items-center gap-2">⚡ <strong>Sınırsız</strong> CSV Müşteri Analizi (Limit Yok)</p>
                    <p className="text-slate-600 flex items-center gap-2">🧠 Gelişmiş XGBoost & İleri Segmentasyon Analizleri</p>
                    <p className="text-slate-600 flex items-center gap-2">💬 Öncelikli ve Gerçek Zamanlı AI Chatbot Desteği</p>
                  </div>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setIsPremiumModalOpen(false)} className="flex-1 bg-slate-100 text-slate-750 text-xs font-bold py-3 rounded-xl hover:bg-slate-200 transition">Kapat</button>
                    <button type="button" onClick={() => setModalStage('checkout')} className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold py-3 rounded-xl shadow-md shadow-indigo-100 hover:opacity-95 transition">Ödeme Adımına Geç &rarr;</button>
                  </div>
                </>
              )}

              {modalStage === 'checkout' && (
                <form onSubmit={(e) => { e.preventDefault(); handleUpgradePlan(); }} className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-black text-slate-950">Güvenli Kart Ödemesi</h3>
                    <p className="text-xs text-slate-400">Ödemeniz 256-bit SSL ile şifrelenerek güvenle tahsil edilir.</p>
                  </div>

                  <div className="bg-indigo-50/60 p-3 rounded-xl border border-indigo-100/50 flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">Ödenecek Tutar (Growth Plan):</span>
                    <span className="font-black text-indigo-700 text-sm">49.00 USD / Ay</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="font-bold text-slate-500 block mb-1">Kart Üzerindeki İsim</label>
                      <input type="text" required value={cardName} onChange={(e) => setCardName(e.target.value)} placeholder="Merve Polat" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" disabled={isPaymentProcessing} />
                    </div>

                    <div>
                      <label className="font-bold text-slate-500 block mb-1">Kart Numarası</label>
                      <input type="text" required maxLength="16" value={cardNumber} onChange={(e) => setCardNumber(e.target.value.replace(/\D/g,''))} placeholder="4543 5546 2213 8894" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500" disabled={isPaymentProcessing} />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-slate-500 block mb-1">S.K.T (AA/YY)</label>
                        <input type="text" required maxLength="5" value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value)} placeholder="06/29" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" disabled={isPaymentProcessing} />
                      </div>
                      <div>
                        <label className="font-bold text-slate-500 block mb-1">CVC</label>
                        <input type="password" required maxLength="3" value={cardCvc} onChange={(e) => setCardCvc(e.target.value.replace(/\D/g,''))} placeholder="***" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500" disabled={isPaymentProcessing} />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => setModalStage('pricing')} disabled={isPaymentProcessing} className="flex-1 bg-slate-100 text-slate-600 text-xs font-bold py-3 rounded-xl hover:bg-slate-200 transition disabled:opacity-50">Geri Dön</button>
                    <button type="submit" disabled={isPaymentProcessing} className="flex-1 bg-slate-950 text-white text-xs font-bold py-3 rounded-xl hover:bg-slate-800 transition disabled:opacity-50 flex items-center justify-center gap-1.5">
                      {isPaymentProcessing ? (
                        <>
                          <span className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                          İşleniyor...
                        </>
                      ) : "✓ Ödemeyi Tamamla"}
                    </button>
                  </div>
                </form>
              )}

              {modalStage === 'success' && (
                <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center py-8 space-y-4">
                  <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center text-3xl mx-auto font-black shadow-inner shadow-emerald-100">✓</div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-black text-slate-900">Ödeme Başarıyla Alındı!</h3>
                    <p className="text-xs text-slate-500">Hesabınız anında <strong>Growth Premium</strong> sürümüne yükseltildi.</p>
                  </div>
                </motion.div>
              )}

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}