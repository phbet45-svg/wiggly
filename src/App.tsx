import React, { useState, useEffect, useRef } from 'react';
import { 
  Instagram, Facebook, MapPin, Phone, Mail, Clock, ShoppingCart, ArrowDown, 
  Map, Sparkles, Filter, CheckCircle2, ChevronRight, MessageSquare, AlertCircle, Bookmark, Landmark, ArrowRight, ShieldCheck, Ticket
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Custom components
import IntroAnimation from './components/IntroAnimation';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import CartSidebar from './components/CartSidebar';
import CheckoutModal from './components/CheckoutModal';
import AdminPanel from './components/AdminPanel';

// Types and Firestore
import { Product, Order, Coupon, StoreConfig, OrderItem, Category } from './types';
import { 
  db, collection, getDocs, onSnapshot, query, orderBy, seedInitialDatabase 
} from './lib/firebase';

const DEFAULT_STORE_CONFIG: StoreConfig = {
  whatsapp: "+55 21 99826-8225",
  instagram: "@lojawigglyfashion",
  facebook: "https://www.facebook.com/lojawigglyfashion",
  tiktok: "lojawigglyfashion",
  street: "Rua Gavião Peixoto",
  number: "9",
  neighborhood: "Icaraí",
  city: "Niterói",
  state: "RJ",
  cepFrom: "24220-301",
  pacBasePrice: 18.90,
  sedexBasePrice: 27.50
};

export default function App() {
  const [showIntro, setShowIntro] = useState(true);

  // Firestore Synchronized States
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);

  // UI Interactive States
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);

  // Product Filter States
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [priceRange, setPriceRange] = useState<number>(1000);
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'newest'>('default');

  // Success Checkout Screen popup
  const [successOrderId, setSuccessOrderId] = useState<string | null>(null);

  // References for smooth scrolling
  const sectionRefs = {
    hero: useRef<HTMLDivElement>(null),
    vitrine: useRef<HTMLDivElement>(null),
    sobre: useRef<HTMLDivElement>(null),
    contato: useRef<HTMLDivElement>(null)
  };

  // Seed database and initialize real-time Firestore synchronization on load
  useEffect(() => {
    // 1. Seed database with premium mockup dresses if dry list
    seedInitialDatabase();

    // 2. Sync Products real-time
    const productsQuery = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubProducts = onSnapshot(productsQuery, (snap) => {
      const prodsList: Product[] = [];
      snap.forEach((doc) => {
        prodsList.push(doc.data() as Product);
      });
      setProducts(prodsList);
    }, (err) => {
      console.warn("Products sync offline fallback:", err);
    });

    // 3. Sync Orders real-time
    const ordersQuery = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubOrders = onSnapshot(ordersQuery, (snap) => {
      const ordersList: Order[] = [];
      snap.forEach((doc) => {
        ordersList.push(doc.data() as Order);
      });
      setOrders(ordersList);
    }, (err) => {
      console.warn("Orders sync offline fallback:", err);
    });

    // 4. Sync Coupons real-time
    const couponsQuery = query(collection(db, 'coupons'), orderBy('createdAt', 'desc'));
    const unsubCoupons = onSnapshot(couponsQuery, (snap) => {
      const couponsList: Coupon[] = [];
      snap.forEach((doc) => {
        couponsList.push(doc.data() as Coupon);
      });
      setCoupons(couponsList);
    }, (err) => {
      console.warn("Coupons sync offline fallback:", err);
    });

    // 4.5. Sync Categories real-time
    const categoriesQuery = query(collection(db, 'categories'), orderBy('createdAt', 'desc'));
    const unsubCategories = onSnapshot(categoriesQuery, (snap) => {
      const categoriesList: Category[] = [];
      snap.forEach((doc) => {
        categoriesList.push(doc.data() as Category);
      });
      setCategories(categoriesList);
    }, (err) => {
      console.warn("Categories sync offline fallback:", err);
    });

    // 5. Sync Config real-time
    const unsubConfig = onSnapshot(collection(db, 'config'), (snap) => {
      snap.forEach((doc) => {
        if (doc.id === 'store') {
          setStoreConfig(doc.data() as StoreConfig);
        }
      });
    }, (err) => {
      console.warn("Store config offline fallback:", err);
    });

    // 6. Check if Admin is authenticated already
    const unsubAuth = onSnapshot(collection(db, 'config'), () => {
      // Basic check
      const user = unsubAuth;
    });

    // 7. Load local cart state
    const savedCart = localStorage.getItem('wiggly_cart_items');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        setCart([]);
      }
    }

    return () => {
      unsubProducts();
      unsubOrders();
      unsubCoupons();
      unsubCategories();
      unsubConfig();
    };
  }, []);

  // Save Cart to LocalStorage on modifications
  useEffect(() => {
    localStorage.setItem('wiggly_cart_items', JSON.stringify(cart));
  }, [cart]);

  // Recalculability helper for synchronizing Firestore database trigger manual refresh on admin edits
  const handleManualSync = async () => {
    try {
      const snap = await getDocs(collection(db, 'products'));
      const list: Product[] = [];
      snap.forEach(d => list.push(d.data() as Product));
      setProducts(list);
    } catch (e) {
      console.error(e);
    }
  };

  // Add Item to Shopping Cart with precise selections
  const handleAddToCart = (product: Product, size: string, color: string, qty: number = 1) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.productId === product.id && item.size === size && item.color === color
      );

      if (existingIdx > -1) {
        const item = prev[existingIdx];
        const newQty = item.quantity + qty;
        if (newQty > product.stock) {
          alert(`Desculpe! O estoque máximo para este modelo é de ${product.stock} unidades.`);
          return prev;
        }
        const updated = [...prev];
        updated[existingIdx].quantity = newQty;
        return updated;
      } else {
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            quantity: qty,
            size,
            color,
            price: product.promoPrice || product.price,
            image: product.images[0] || ''
          }
        ];
      }
    });

    // Small ambient slide feedback trigger
    setIsCartOpen(true);
  };

  // Cart operations
  const handleUpdateCartQuantity = (productId: string, size: string, color: string, change: number) => {
    setCart((prev) => {
      return prev.map((item) => {
        if (item.productId === productId && item.size === size && item.color === color) {
          const product = products.find((p) => p.id === productId);
          const newQty = item.quantity + change;
          if (product && newQty > product.stock) {
            alert(`Limite de estoque atingido (${product.stock} peças disponíveis).`);
            return item;
          }
          return { ...item, quantity: Math.max(1, newQty) };
        }
        return item;
      });
    });
  };

  const handleRemoveCartItem = (productId: string, size: string, color: string) => {
    setCart((prev) => prev.filter((item) => !(item.productId === productId && item.size === size && item.color === color)));
  };

  // Scroll smoothly to desired category/sections
  const handleScrollToSegment = (id: string) => {
    const targetRef = sectionRefs[id as keyof typeof sectionRefs];
    if (targetRef && targetRef.current) {
      targetRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Filter application helper
  const filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === 'Todas' || p.category === selectedCategory;
    const finalPrice = p.promoPrice || p.price;
    const matchesPrice = finalPrice <= priceRange;
    return matchesCategory && matchesPrice;
  }).sort((a, b) => {
    const priceA = a.promoPrice || a.price;
    const priceB = b.promoPrice || b.price;
    if (sortBy === 'price-asc') return priceA - priceB;
    if (sortBy === 'price-desc') return priceB - priceA;
    if (sortBy === 'newest') return b.createdAt - a.createdAt;
    return 0; // default order
  });

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  // Currency utility
  const formatBRL = (value: number) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <div className="min-h-screen bg-sleek-cream font-sans text-sleek-dark antialiased selection:bg-sleek-gold/20 selection:text-sleek-dark">
      
      {/* 6-SECONDS LUXURIOUS INTRO GATEWAY */}
      <AnimatePresence>
        {showIntro && (
          <IntroAnimation onComplete={() => setShowIntro(false)} />
        )}
      </AnimatePresence>

      {!showIntro && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="flex flex-col min-h-screen justify-between"
        >
          {/* TOP EXQUISITE ADVERTISING RIBBON */}
          <div className="w-full bg-sleek-dark py-3 text-center px-4 overflow-hidden relative z-50 text-[10px] sm:text-xs tracking-[0.2em] uppercase text-[#E0C097] flex flex-wrap justify-center items-center gap-x-6 gap-y-1">
            <span className="font-semibold flex items-center justify-center gap-1.5 animate-pulse">
              <Sparkles className="h-3.5 w-3.5 text-[#E0C097] animate-spin duration-[6000ms]" />
               Inauguração Showroom Icaraí Niterói: Frete Fixo & Retirada Presencial!
            </span>
            <span className="opacity-40 hidden md:inline">|</span>
            <span className="opacity-80 hidden md:inline">{storeConfig.street}, {storeConfig.number} • Icaraí, Niterói</span>
          </div>

          {/* GLASSMORPHISM EXQUISITE NAVBAR */}
          <Navbar 
            cartItemCount={cartCount}
            onCartToggle={() => setIsCartOpen(!isCartOpen)}
            onAdminToggle={() => setIsAdminOpen(true)}
            isAdminLoggedIn={adminLoggedIn}
            onScrollToSection={handleScrollToSegment}
          />

          {/* MAIN PAGE FRAMES */}
          <main className="flex-grow">
            
            {/* HERO INTRODUCTION SCREEN */}
            <div 
              ref={sectionRefs.hero}
              className="relative min-h-[85vh] flex items-center justify-center bg-sleek-cream overflow-hidden text-sleek-dark px-4 py-16 border-b border-sleek-dark/5"
              id="hero-banner-section"
            >
              {/* Luxury clean backdrops */}
              <div className="absolute inset-0 bg-cover bg-center opacity-[0.08] transform scale-103 bg-[url('https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1600&auto=format&fit=crop')]" />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#F9F7F2]/40 to-[#F9F7F2]" />

              <div className="relative max-w-4xl mx-auto text-center space-y-6 sm:space-y-8 z-10 px-4">
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.2, delay: 0.2 }}
                  className="space-y-4"
                >
                  <span className="text-[11px] uppercase tracking-[0.3em] text-sleek-gold block font-semibold">
                    Nova Coleção Verão '25
                  </span>
                  
                  <h1 className="font-serif text-5xl sm:text-7xl text-sleek-dark leading-none tracking-tight font-light col-span-5">
                    Moda <br className="sm:hidden" /> Feminina <br />
                    <span className="italic text-sleek-gold font-light block mt-2">com Alma</span>
                  </h1>
                </motion.div>

                {/* Subtitle brand definition */}
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.85 }}
                  transition={{ duration: 1.5, delay: 0.8 }}
                  className="text-xs sm:text-sm font-light text-neutral-600 max-w-md mx-auto tracking-widest leading-relaxed uppercase"
                >
                  Boutique de Moda qualificada de vestidos luxuosos, alfaiatarias primorosas e acessórios selecionados. Situada no bairro Icaraí em Niterói - RJ.
                </motion.p>

                {/* Button actions scroll trigger */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 1.2, delay: 1.2 }}
                  className="pt-4 flex flex-col sm:flex-row gap-4 items-center justify-center max-w-md mx-auto"
                >
                  <button
                    onClick={() => handleScrollToSegment('vitrine')}
                    className="px-10 py-4 bg-sleek-dark hover:bg-sleek-gold text-sleek-cream text-[11px] uppercase tracking-widest transition-all duration-300 font-semibold cursor-pointer w-full flex items-center justify-center gap-2 shadow-sm"
                  >
                    <span>Descobrir Agora</span>
                    <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                  </button>
                  <button
                    onClick={() => handleScrollToSegment('sobre')}
                    className="px-10 py-4 border border-sleek-dark text-sleek-dark text-[11px] uppercase tracking-widest hover:bg-sleek-dark hover:text-sleek-cream transition-all duration-300 font-semibold cursor-pointer w-full"
                  >
                    Nossa Essência
                  </button>
                </motion.div>
              </div>

              {/* Staggered bottom display row labels */}
              <div className="absolute bottom-6 inset-x-0 hidden sm:flex justify-around text-neutral-500 max-w-6xl mx-auto text-[10px] tracking-[0.2em] uppercase opacity-75 font-semibold">
                <span>⚡ Moda Premium</span>
                <span>💎 Modelagem de Alfaiataria</span>
                <span>📦 Frete Expresso via Correios</span>
              </div>
            </div>

            {/* PRODUCT SHOWCASE (VITRINE) SECTION */}
            <div 
              ref={sectionRefs.vitrine}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-12"
              id="vitrine-anchor"
            >
              
              {/* Vitrine Description headings */}
              <div className="text-center space-y-2 max-w-lg mx-auto">
                <span className="text-[11px] uppercase tracking-[0.3em] text-sleek-gold font-semibold block">Conheça Nossas Peças</span>
                <h2 className="font-serif text-3xl sm:text-4xl text-sleek-dark tracking-wide font-light">
                  Destaques da Vitrine
                </h2>
                <div className="h-[1px] w-20 bg-sleek-gold/20 mx-auto mt-3" />
                <p className="text-2xs text-neutral-500 font-light max-w-xs mx-auto">
                  Modelos sazonais refinados e em quantidade limitada para preservar sua exclusividade.
                </p>
              </div>

              {/* Vitrine filter header widgets */}
              <div className="bg-white border border-sleek-dark/10 p-6 flex flex-col md:flex-row gap-6 justify-between items-stretch sm:items-center">
                {/* 1. Category Pill Selector list */}
                <div className="flex gap-2 pb-1 overflow-x-auto shrink-0 scrollbar-none">
                  {['Todas', ...categories.map((c) => c.name)].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-4 py-2 text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer whitespace-nowrap ${
                        selectedCategory === cat
                          ? 'bg-sleek-dark text-sleek-cream font-semibold'
                          : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-600'
                      }`}
                      id={`filter-cat-${cat}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* 2. Sorter & pricing layout filter */}
                <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold uppercase text-neutral-400 tracking-wider">Preço até:</span>
                    <input 
                      type="range"
                      min={100}
                      max={1000}
                      step={50}
                      value={priceRange}
                      onChange={(e) => setPriceRange(Number(e.target.value))}
                      className="accent-sleek-gold w-28 sm:w-36 h-1 mt-0.5"
                    />
                    <span className="text-xs font-mono font-bold text-neutral-700 min-w-[50px]">{formatBRL(priceRange)}</span>
                  </div>

                  <div className="h-4 w-[1px] bg-sleek-dark/10 hidden sm:block" />

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-neutral-50 border border-neutral-200 text-xs p-2 rounded-none focus:outline-none uppercase tracking-wider"
                    id="catalog-sorter-select"
                  >
                    <option value="default">Relevância</option>
                    <option value="price-asc">Menor Preço</option>
                    <option value="price-desc">Maior Preço</option>
                    <option value="newest">Lançamentos</option>
                  </select>
                </div>
              </div>

              {/* VITRINE PRODUCT GRID */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8" id="vitrine-grid">
                {filteredProducts.length === 0 ? (
                  <div className="col-span-full py-20 text-center space-y-3">
                    <p className="text-xs text-neutral-500 font-light">Nenhum produto atendeu aos critérios de filtro aplicados.</p>
                    <button 
                      onClick={() => {
                        setSelectedCategory('Todas');
                        setPriceRange(1000);
                        setSortBy('default');
                      }}
                      className="text-xs font-bold text-[#caa745] uppercase hover:underline tracking-widest cursor-pointer"
                    >
                      Limpar Filtros
                    </button>
                  </div>
                ) : (
                  filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onOpenDetails={(p) => setSelectedProduct(p)}
                      onAddToCart={(p, sz, cl) => handleAddToCart(p, sz, cl, 1)}
                    />
                  ))
                )}
              </div>
            </div>

            {/* "SOBRE A ESSÊNCIA" NARRATIVE SECTION */}
            <div 
              ref={sectionRefs.sobre}
              className="bg-sleek-dark text-sleek-cream py-20 sm:py-28 overflow-hidden relative"
              id="sobre-loja-section"
            >
              <div className="absolute top-1/4 right-0 w-80 h-80 rounded-full bg-sleek-gold/5 blur-[120px] pointer-events-none" />
              <div className="absolute bottom-1/4 left-0 w-96 h-96 rounded-full bg-sleek-gold/5 blur-[150px] pointer-events-none" />

              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-12 items-center relative z-10">
                
                {/* Brand values collage */}
                <div className="relative aspect-[4/5] overflow-hidden border border-sleek-dark/10 bg-neutral-950 group">
                  <img
                    src="https://scontent.fqnv1-1.fna.fbcdn.net/v/t51.75761-15/474824224_18310120681200693_4088342241160437255_n.jpg?stp=dst-jpg_tt6&cstp=mx828x1035&ctp=s828x1035&_nc_cat=103&ccb=1-7&_nc_sid=127cfc&_nc_ohc=MauxasziavcQ7kNvwH0FToF&_nc_oc=Ado85G0lLfx6YDocgeV8_BUjG58mBZtofamWoc8_uAn05zJVwtmNgHilqHlk_JjCD_lwtLrU1X8cKuvIhxqbV2vV&_nc_zt=23&_nc_ht=scontent.fqnv1-1.fna&_nc_gid=Fv0zGmNen7V8murIvLd_JQ&_nc_ss=7b289&oh=00_Af-Hovbe4vpAtm0gs0HylOIrLIL4-tGr_yXUKFZv0K41Uw&oe=6A39FEAC"
                    alt="Coleção Wiggly"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transform duration-1000 group-hover:scale-102 brightness-90"
                  />
                  {/* Subtle caption tag */}
                  <div className="absolute bottom-4 left-4 bg-sleek-dark/95 border border-white/5 px-3 py-1.5 backdrop-blur-xs text-[10px] tracking-widest uppercase text-[#E0C097]">
                    Boutique Icaraí, Niterói - RJ
                  </div>
                </div>

                {/* Essence description columns */}
                <div className="space-y-6 sm:space-y-8">
                  <div className="space-y-3">
                    <span className="text-[11px] uppercase tracking-[0.3em] text-sleek-gold font-semibold block">Nossa Essência</span>
                    <h2 className="font-serif text-3xl sm:text-4xl text-sleek-cream tracking-wide font-light animate-fadeIn">
                      Vestindo Mulheres Atemporais
                    </h2>
                    <div className="h-[1px] w-20 bg-sleek-gold/30 mt-2" />
                  </div>

                  <div className="text-xs sm:text-sm font-light text-neutral-300 leading-relaxed space-y-4">
                    <p>
                      A <strong>Wiggly</strong> nasceu com o propósito de redefinir a moda feminina, integrando cortes de alfaiataria fina de alta precisão ao caimento fluido e elegante de tecidos nobres como a seda e o linho.
                    </p>
                    <p>
                      Nosso showroom, localizado na icônica <strong>Rua Gavião Peixoto em Icaraí, Niterói</strong>, oferece um atendimento intimista, qualificado e voltado para mulheres que compreendem que o verdadeiro luxo reside na elegância sutil e nos acabamentos primorosos.
                    </p>
                    <p>
                      Cada peça da nossa coleção traz consigo uma identidade única. Vestimos mulheres confiantes, elegantes e que expressam sua essência com sofisticação e autencidade.
                    </p>
                  </div>

                  {/* Customer commitment blocks */}
                  <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-6">
                    <div>
                      <span className="text-sleek-gold font-serif text-2xl font-light">100%</span>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-widest mt-1">Moda de Fibras Nobres</p>
                    </div>
                    <div>
                      <span className="text-sleek-gold font-serif text-2xl font-light">Showroom Icaraí</span>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-widest mt-1">Niterói - RJ</p>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* SHOWROOM LOCATION & CONTACT FIELDS */}
            <div 
              ref={sectionRefs.contato}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 md:grid-cols-2 gap-12"
              id="contato-loja-section"
            >
              
              {/* Column 1: Opening days and details */}
              <div className="space-y-6 sm:space-y-8">
                <div className="space-y-3">
                  <span className="text-[11px] uppercase tracking-[0.3em] text-sleek-gold font-semibold block">Fale Conosco</span>
                  <h2 className="font-serif text-3xl text-sleek-dark tracking-wide font-light">
                    Nosso Showroom
                  </h2>
                  <div className="h-[1px] w-20 bg-sleek-gold/30 mt-2" />
                </div>

                <p className="text-xs text-neutral-500 font-light leading-relaxed">
                  Agende sua visita ao showroom de Icaraí para experimentar nossos modelos exclusivos acompanhada de nosso atendimento qualificado. Se preferir, finalize sua compra online e solicite o envio expresso PAC/SEDEX ou retirada física grátis.
                </p>

                {/* Interactive contact widgets */}
                <div className="space-y-4">
                  
                  {/* Address */}
                  <a 
                    href="https://maps.google.com/?q=Rua+Gavião+Peixoto,+9+Icaraí,+Niterói+RJ" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex gap-4 p-4 border border-sleek-dark/10 hover:border-sleek-gold hover:bg-white transition duration-300 group cursor-pointer"
                  >
                    <div className="p-3 bg-sleek-dark text-sleek-cream group-hover:bg-sleek-gold transition shrink-0">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Showroom Niterói</span>
                      <p className="text-xs font-semibold text-sleek-dark mt-0.5">{storeConfig.street}, Nº {storeConfig.number}</p>
                      <p className="text-[10px] text-neutral-400 mt-0.5">{storeConfig.neighborhood} - {storeConfig.city}/{storeConfig.state} | CEP: {storeConfig.cepFrom}</p>
                    </div>
                  </a>

                  {/* WhatsApp contact redirect */}
                  <a 
                    href={`https://wa.me/${storeConfig.whatsapp.replace(/\D/g, "")}`}
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex gap-4 p-4 border border-sleek-dark/10 hover:border-green-600/30 hover:bg-green-50/10 transition duration-300 group cursor-pointer"
                  >
                    <div className="p-3 bg-sleek-dark text-sleek-cream group-hover:bg-green-600 transition shrink-0">
                      <Phone className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">WhatsApp Oficial de Pedidos</span>
                      <p className="text-xs font-semibold text-sleek-dark mt-0.5">{storeConfig.whatsapp}</p>
                      <p className="text-[10px] text-green-600 mt-0.5">Disponível para suporte ao Pix, expedições e dúvidas</p>
                    </div>
                  </a>

                  {/* Hours info widget */}
                  <div className="flex gap-4 p-4 border border-sleek-dark/10">
                    <div className="p-3 bg-sleek-dark text-sleek-cream shrink-0">
                      <Clock className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Horário de Funcionamento</span>
                      <p className="text-xs font-semibold text-sleek-dark mt-0.5">Segunda a Sexta: 09:00 às 19:00</p>
                      <p className="text-[10px] text-neutral-400 mt-0.5">Sábados: 09:00 às 14:00 | Domingos: Fechado</p>
                    </div>
                  </div>

                </div>
              </div>

              {/* Column 2: Gorgeous stylized location Map card (luxury representation) */}
              <div className="relative aspect-square sm:aspect-auto border border-sleek-dark/10 shadow-sm flex flex-col justify-between p-6 sm:p-8 bg-sleek-dark text-sleek-cream">
                {/* Back fashion graphic overlay */}
                <div className="absolute inset-0 bg-cover bg-center opacity-10 bg-[url('https://images.unsplash.com/photo-1512436991641-6745cdb1723f?q=80&w=800')]" />
                
                <div className="space-y-4 relative z-10">
                  <span className="text-[10px] uppercase tracking-[0.3em] text-sleek-gold block font-semibold">Localização Facilitada</span>
                  <p className="font-serif text-lg leading-snug font-light text-sleek-cream">Visualizar Showroom Icaraí</p>
                  <p className="text-[10px] text-neutral-400 font-light">Estamos a pouquíssimos metros do coração comercial de Icaraí. Próximo a cafés requintados e lojas conceito.</p>
                </div>

                <div className="space-y-4 pt-12 relative z-10 mt-auto">
                  <a 
                    href={`https://maps.google.com/?q=Rua+Gavião+Peixoto,+9+Icaraí,+Niterói+RJ`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-8 py-3.5 bg-sleek-cream text-sleek-dark text-xs uppercase tracking-widest font-black transition-all duration-300 hover:bg-sleek-gold hover:text-sleek-cream"
                  >
                    <span>Abrir Google Maps</span>
                    <Map className="h-4 w-4" />
                  </a>
                </div>
              </div>

            </div>

          </main>

          {/* EXQUISITE LUXURY CUSTOMER FOOTER */}
          <footer className="bg-neutral-950 text-white pt-16 pb-8 border-t border-neutral-900 overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
              
              {/* Primary column metadata integrations */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {/* Brand description column */}
                <div className="space-y-4 md:col-span-2">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full border border-sleek-gold overflow-hidden bg-neutral-800">
                      <img src="https://i.postimg.cc/vH2wKCnX/470207082-1133105288816398-3468453356858736987-n.jpg" alt="" className="w-full h-full object-cover scale-[1.02]" referrerPolicy="no-referrer" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-serif text-md tracking-wider font-semibold text-white">Wiggly Moda Feminina</span>
                      <span className="text-[7px] text-neutral-400 tracking-widest uppercase">Moda Feminina com Alma</span>
                    </div>
                  </div>

                  <p className="text-xs text-neutral-400 leading-relaxed font-light max-w-sm">
                    A Moda feminina mais requintada de Icaraí, Niterói. Desenvolvemos coleções premium para mulheres que valorizam elegância atemporal e modelagens perfeitas.
                  </p>
                </div>

                {/* Social references */}
                <div className="space-y-3">
                  <h4 className="text-[10px] uppercase font-bold text-sleek-gold tracking-wider">Acompanhe-nos</h4>
                  <div className="flex flex-col gap-2.5 text-xs text-neutral-400 font-light">
                    <a href={`https://instagram.com/${storeConfig.instagram.replace('@', '')}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-[#caa745] transition">
                      <Instagram className="h-4 w-4 text-pink-500" />
                      <span>{storeConfig.instagram}</span>
                    </a>
                    <a href={storeConfig.facebook} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-[#caa745] transition">
                      <Facebook className="h-4 w-4 text-blue-500" />
                      <span>Facebook Oficial</span>
                    </a>
                  </div>
                </div>

                {/* Administrative entry links */}
                <div className="space-y-3">
                  <h4 className="text-[10px] uppercase font-bold text-sleek-gold tracking-wider">Administrativo</h4>
                  <div className="flex flex-col gap-2.5 text-xs">
                    <button
                      onClick={() => setIsAdminOpen(true)}
                      className="text-neutral-400 hover:text-sleek-gold text-left transition cursor-pointer font-light flex items-center gap-1.5"
                      id="footer-admin-link"
                    >
                      <Landmark className="h-3.5 w-3.5" />
                      Área do Administrador
                    </button>
                    <p className="text-[9px] text-neutral-500 italic max-w-xs leading-relaxed">
                      *Apenas para gestores da loja. Requer autenticação por e-mail e chave de segurança cadastrada.
                    </p>
                  </div>
                </div>
              </div>

              {/* Lower bottom line copyrights */}
              <div className="border-t border-neutral-900 pt-8 flex flex-col sm:flex-row justify-between items-center text-[10px] text-neutral-400 font-light gap-4">
                <span>© 2026 Wiggly - Moda Feminina. Todos os direitos reservados.</span>
                <span>Icaraí, Niterói - RJ, Brasil</span>
              </div>
            </div>
          </footer>

          {/* INCLUDED COLLATERAL DRAWERS, OVERLAYS & MODALS */}
          
          {/* 1. PRODUCT DETAILS MULTI-IMAGE CAROUSEL MODAL */}
          <ProductModal
            product={selectedProduct}
            onClose={() => setSelectedProduct(null)}
            onAddToCart={handleAddToCart}
            storeConfig={storeConfig}
          />

          {/* 2. SHOPPING CART SIDEBAR DRAWER */}
          <CartSidebar
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            cartItems={cart}
            allCoupons={coupons}
            onUpdateQuantity={handleUpdateCartQuantity}
            onRemoveItem={handleRemoveCartItem}
            onApplyCoupon={(c) => setAppliedCoupon(c)}
            appliedCoupon={appliedCoupon}
            onProceedToCheckout={() => {
              setIsCartOpen(false);
              setIsCheckoutOpen(true);
            }}
          />

          {/* 3. CHECKOUT CUSTOMER REGISTRY MODAL */}
          <CheckoutModal
            isOpen={isCheckoutOpen}
            onClose={() => setIsCheckoutOpen(false)}
            cartItems={cart}
            appliedCoupon={appliedCoupon}
            storeConfig={storeConfig}
            onOrderSuccess={(orderId) => {
              setIsCheckoutOpen(false);
              setCart([]);             // clean cart immediately
              setAppliedCoupon(null);  // clean coupon
              setSuccessOrderId(orderId); // show success popup
            }}
          />

          {/* 4. EXECUTIVE MANAGER DASHBOARD PANEL */}
          <AdminPanel
            isOpen={isAdminOpen}
            onClose={() => setIsAdminOpen(false)}
            allProducts={products}
            allOrders={orders}
            allCoupons={coupons}
            allCategories={categories}
            storeConfig={storeConfig}
            onRefreshAllData={handleManualSync}
          />

          {/* 5. SUCCESS DIRECT CHECKOUT CELEBRATION MODAL */}
          <AnimatePresence>
            {successOrderId && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSuccessOrderId(null)}
                  className="absolute inset-0 bg-sleek-dark/50 backdrop-blur-xs"
                />

                <motion.div
                  initial={{ scale: 0.98, opacity: 0, y: 15 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.98, opacity: 0, y: 15 }}
                  className="relative max-w-sm w-full bg-white p-8 text-center space-y-6 shadow-xl z-10 border border-sleek-dark/10"
                  id="checkout-success-popup"
                >
                  <div className="inline-flex p-3 bg-[#F9F7F2] text-sleek-gold border border-sleek-gold/15">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-serif text-lg font-light uppercase tracking-wider text-sleek-dark">Pedido Solicitado com Éxito!</h3>
                    <p className="text-[10px] uppercase tracking-widest text-[#caa745] font-bold">ID: #{successOrderId.substring(0, 8).toUpperCase()}</p>
                    <p className="text-xs text-neutral-500 leading-relaxed font-light tracking-wide">
                      O seu pedido foi registrado em tempo real no estoque. Caso o WhatsApp não tenha carregado automaticamente, clique no botão para finalizar o seu Pix e agendar a retirada ou entrega.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    <a
                      href={`https://wa.me/${storeConfig.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-4 bg-sleek-dark hover:bg-sleek-gold text-sleek-cream text-[10px] uppercase font-semibold tracking-widest transition-all duration-300 flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      Concluir no WhatsApp
                    </a>
                    <button
                      onClick={() => setSuccessOrderId(null)}
                      className="w-full py-2.5 text-[10px] uppercase tracking-widest font-bold text-neutral-400 hover:text-sleek-dark transition"
                    >
                      Fechar Janela
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

        </motion.div>
      )}

    </div>
  );
}
